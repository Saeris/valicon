import {
  array,
  boolean,
  check,
  description,
  type GenericSchema,
  integer,
  lazy,
  literal,
  looseObject,
  maxLength,
  maxValue,
  minLength,
  minValue,
  nullable,
  nullish,
  number,
  object as strippedObject,
  optional,
  picklist,
  pipe,
  strictObject,
  string
} from "valibot";
import { atIdentifier } from "../actions/atIdentifier.js";
import { atUri } from "../actions/atUri.js";
import { cid } from "../actions/cid.js";
import { datetime } from "../actions/datetime.js";
import { defaultValue } from "../actions/defaultValue.js";
import { did } from "../actions/did.js";
import { handle } from "../actions/handle.js";
import { id } from "../actions/id.js";
import { knownValues } from "../actions/knownValues.js";
import { language } from "../actions/language.js";
import { nsid } from "../actions/nsid.js";
import { recordKey } from "../actions/recordKey.js";
import { spaceRef } from "../actions/spaceRef.js";
import { tid } from "../actions/tid.js";
import { uri } from "../actions/uri.js";
import {
  permissionSet,
  type PermissionSetDefinition
} from "../definitions/permissionSet.js";
import { space, type SpaceDefinition } from "../definitions/space.js";
import {
  procedure,
  query,
  subscription,
  type XrpcDefinition
} from "../definitions/xrpc.js";
import { blob } from "../schemas/blob.js";
import { bytes } from "../schemas/bytes.js";
import { cidLink } from "../schemas/cidLink.js";
import { object } from "../schemas/object.js";
import { record } from "../schemas/record.js";
import { token } from "../schemas/token.js";
import { union } from "../schemas/union.js";
import { unknown } from "../schemas/unknown.js";
import type { LexiconDoc, LexiconJsonDoc } from "../types/lexicon.js";
import { joinLexRef } from "../utils/lexRef.js";
import {
  assertLexiconDoc,
  type BuildConfig,
  buildLexicon,
  type Expr,
  type LexiconSet
} from "./expressions.js";
import {
  maxBytes,
  maxGraphemes,
  minBytes,
  minGraphemes
} from "./lengthActions.js";

/**
 * A compiled definition: a Valibot schema, an XRPC definition, a space definition or a permission set definition.
 */
export type CompiledDefinition =
  | GenericSchema
  | PermissionSetDefinition
  | SpaceDefinition
  | XrpcDefinition;

/**
 * Compile Lexicon config interface.
 */
export interface CompileLexiconConfig extends BuildConfig {
  /**
   * Resolves a reference to a definition of another document. Called lazily,
   * the first time the reference is validated.
   */
  readonly resolve?: (nsid: string, name: string) => CompiledDefinition;
}

/**
 * Any function callable by the evaluator.
 */
type AnyFunction = (...args: never[]) => unknown;

/**
 * The Valicon functions the evaluator can call.
 */
const LEX: Readonly<Record<string, AnyFunction>> = {
  atIdentifier,
  atUri,
  blob,
  bytes,
  cid,
  cidLink,
  datetime,
  defaultValue,
  did,
  handle,
  id,
  knownValues,
  language,
  nsid,
  object,
  permissionSet,
  procedure,
  query,
  record,
  recordKey,
  space,
  spaceRef,
  subscription,
  tid,
  token,
  union,
  unknown,
  uri
};

/**
 * Resolves a reference to a definition of another document, or returns `undefined` when nothing defines it.
 */
type Resolver = (nsid: string, name: string) => CompiledDefinition | undefined;

/**
 * The Valibot functions the evaluator can call: exactly the ones `buildLexicon()` emits, imported by name so that a bundler keeps only these and not all of Valibot. The length actions are Valicon's equivalents, which return the same results but skip counting a string's bytes or graphemes when its length already decides the limit.
 */
const VALIBOT: Readonly<Record<string, AnyFunction>> = {
  array,
  boolean,
  description,
  integer,
  literal,
  looseObject,
  maxBytes,
  maxGraphemes,
  maxLength,
  maxValue,
  minBytes,
  minGraphemes,
  minLength,
  minValue,
  nullable,
  nullish,
  number,
  object: strippedObject,
  optional,
  picklist,
  pipe,
  strictObject,
  string
};

/**
 * Evaluation environment interface.
 */
interface Environment {
  readonly id: string;
  readonly locals: Map<string, CompiledDefinition>;
  readonly resolve: Resolver;
}

/**
 * Looks up a callable function by its printed name.
 *
 * @param callee The printed name, such as `v.pipe` or `lex.did`.
 *
 * @returns The function.
 */
function lookup(callee: string): AnyFunction {
  const [namespace, name] = callee.split(".");
  const table = namespace === "v" ? VALIBOT : LEX;
  // Callees are produced by `buildLexicon`, which only names functions that
  // exist, so the guards below never fire.
  /* istanbul ignore next */
  const fn: unknown =
    name !== void 0 && Object.hasOwn(table, name)
      ? Reflect.get(table, name)
      : null;
  /* istanbul ignore next */
  if (typeof fn !== "function") {
    throw new TypeError(`Unknown function "${callee}"`);
  }
  // A function value is always callable.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return fn as AnyFunction;
}

/**
 * Checks whether a value is a compiled definition.
 *
 * @param value The value to check.
 *
 * @returns Whether it is a schema or XRPC definition.
 */
function isCompiledDefinition(value: unknown): value is CompiledDefinition {
  return (
    typeof value === "object" &&
    value !== null &&
    "kind" in value &&
    (value.kind === "schema" || value.kind === "definition")
  );
}

/**
 * Returns a local definition as a schema, for use inside other schemas.
 *
 * @param environment The environment.
 * @param name The definition name.
 *
 * @returns The schema.
 */
function localSchema(environment: Environment, name: string): GenericSchema {
  const definition = environment.locals.get(name);
  // `buildLexicon` rejects unknown local references and references to
  // definitions that are not schemas, and orders definitions so that
  // dependencies are evaluated first.
  /* istanbul ignore next */
  if (definition?.kind !== "schema") {
    throw new Error(`Unresolved reference "#${name}"`);
  }
  return definition;
}

/**
 * Creates the schema a reference stands for when it cannot be resolved: every input fails with an issue that says why, so `v.safeParse()` reports it instead of throwing. It is an object schema with the reference as its `$type`, so a union holding it still dispatches to its other members, and only data that claims the missing member fails.
 *
 * @param ref The reference.
 * @param message The issue message.
 *
 * @returns The schema.
 */
function unresolved(ref: string, message: string): GenericSchema {
  return pipe(
    looseObject({ $type: optional(literal(ref, message)) }, message),
    check(() => false, message)
  );
}

/**
 * Evaluates an expression into a schema or value.
 *
 * @param expr The expression.
 * @param environment The environment.
 *
 * @returns The evaluated value.
 */
function evaluate(expr: Expr, environment: Environment): unknown {
  switch (expr.kind) {
    case "value": {
      return expr.value;
    }
    case "array": {
      return expr.items.map((item) => evaluate(item, environment));
    }
    case "object": {
      return Object.fromEntries(
        expr.entries.map(([key, item]) => [key, evaluate(item, environment)])
      );
    }
    case "call": {
      return Reflect.apply(
        lookup(expr.callee),
        null,
        expr.args.map((arg) => evaluate(arg, environment))
      );
    }
    case "local": {
      return expr.lazy
        ? lazy(() => localSchema(environment, expr.name))
        : localSchema(environment, expr.name);
    }
    case "external": {
      const ref = joinLexRef(expr.nsid, expr.name);
      return lazy(() => {
        const definition = environment.resolve(expr.nsid, expr.name);
        if (definition === void 0) {
          return unresolved(
            ref,
            `Unresolved reference "${ref}" in Lexicon "${environment.id}"`
          );
        }
        if (definition.kind !== "schema") {
          return unresolved(
            ref,
            `Reference "${ref}" in Lexicon "${environment.id}" resolved to a ${definition.type}, which is not a schema`
          );
        }
        return definition;
      });
    }
    /* istanbul ignore next */
    default: {
      throw new Error("Unknown expression");
    }
  }
}

/**
 * Compiles a document whose envelope has been checked.
 *
 * @param doc The Lexicon document.
 * @param config The compile config.
 * @param resolve Resolves references to other documents.
 * @param set The documents compiled with this one, if any.
 *
 * @returns The compiled definitions, keyed by name.
 */
function compileDocument(
  doc: LexiconDoc,
  config: BuildConfig | undefined,
  resolve: Resolver,
  set?: LexiconSet
): Map<string, CompiledDefinition> {
  const environment: Environment = {
    id: doc.id,
    // A Map keeps the accumulator in one hidden class however many
    // definitions a document has.
    locals: new Map(),
    resolve
  };
  for (const { name, expr } of buildLexicon(doc, config, set).defs) {
    const definition = evaluate(expr, environment);
    // Every definition expression evaluates to a schema or an XRPC definition.
    /* istanbul ignore next */
    if (!isCompiledDefinition(definition)) {
      throw new Error(`Definition "${name}" did not compile to a schema`);
    }
    environment.locals.set(name, definition);
  }
  return environment.locals;
}

/**
 * Compiles a [Lexicon](https://atproto.com/specs/lexicon) document into
 * Valibot schemas at runtime.
 *
 * This produces exactly the schemas that `fromLexicon()` would generate
 * source code for, without a build step. The result maps definition names to
 * schemas, to XRPC definitions for queries, procedures and subscriptions,
 * to space definitions for space type declarations, and to permission set
 * definitions for permission sets. References to other
 * documents are resolved lazily through the `resolve` option the first time
 * they are validated.
 *
 * Hint: Use `compileLexicons()` to compile a set of documents that reference
 * each other.
 *
 * @param doc The Lexicon document.
 * @param config The compile config.
 *
 * @returns The compiled definitions.
 */
export function compileLexicon(
  doc: LexiconDoc | LexiconJsonDoc,
  config?: CompileLexiconConfig
): Record<string, CompiledDefinition> {
  assertLexiconDoc(doc);
  return Object.fromEntries(
    compileDocument(doc, config, config?.resolve ?? ((): undefined => void 0))
  );
}

/**
 * Compiles a set of [Lexicon](https://atproto.com/specs/lexicon) documents
 * that may reference each other.
 *
 * References between the documents are resolved automatically, and checked
 * when the set is compiled: a reference to a definition the set does not
 * have, or a union member that is not an object or a record, is an error, as
 * are two documents with the same id. References to documents outside the
 * set are passed to the `resolve` option when first validated, and fail
 * validation with an issue naming the reference when nothing resolves them.
 *
 * @param docs The Lexicon documents.
 * @param config The compile config.
 *
 * @returns The compiled definitions of every document, keyed by NSID.
 */
export function compileLexicons(
  docs: ReadonlyArray<LexiconDoc | LexiconJsonDoc>,
  config?: CompileLexiconConfig
): Record<string, Record<string, CompiledDefinition>> {
  // Document ids and definition names come from the documents, so they are only ever Map keys here.
  const set = new Map<string, LexiconDoc>();
  for (const doc of docs) {
    assertLexiconDoc(doc);
    if (set.has(doc.id)) {
      throw new Error(`Duplicate Lexicon "${doc.id}" in the set`);
    }
    set.set(doc.id, doc);
  }
  const compiled = new Map<string, Map<string, CompiledDefinition>>();
  // References are lazy, so this only runs once every document is compiled.
  const resolve: Resolver = (lexiconId, name) =>
    set.has(lexiconId)
      ? compiled.get(lexiconId)?.get(name)
      : config?.resolve?.(lexiconId, name);
  for (const doc of set.values()) {
    compiled.set(doc.id, compileDocument(doc, config, resolve, set));
  }
  return Object.fromEntries(
    [...compiled].map(([lexiconId, definitions]) => [
      lexiconId,
      Object.fromEntries(definitions)
    ])
  );
}
