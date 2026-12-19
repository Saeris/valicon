import { fileURLToPath } from "node:url";
import ts from "typescript";
import { rolldown } from "vite/rolldown";
import { describe, expect, it } from "vite-plus/test";
import postJson from "../../__tests__/fixtures/lexicons/app.bsky.feed.post.json" with { type: "json" };
import {
  readLexiconFixture,
  readLexiconFixtures
} from "../../__tests__/fixtures/lexicons.js";
import {
  authManageBoxes,
  box,
  count,
  invite,
  kitchenSink,
  note,
  pointer,
  syntheticLexicons
} from "../../__tests__/fixtures/synthetic.js";
import type { LexiconDoc, LexRef } from "../../types/lexicon.js";
import { fromLexicon, toIdentifier, toImportAlias } from "../fromLexicon.js";

const invalidDoc = (main: unknown): LexiconDoc =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  ({ lexicon: 1, id: "com.example.bad", defs: { main } }) as LexiconDoc;
const withProperty = (property: unknown): LexiconDoc =>
  invalidDoc({ type: "object", properties: { x: property } });
// A document from `JSON.parse()` is typed `any`, so nothing stops it reaching `fromLexicon()` malformed.
const parsedDoc = (doc: object): LexiconDoc =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  doc as LexiconDoc;

/**
 * Type-checks generated modules under the repository's TypeScript config, as if they sat next to this test, and returns the errors found in them.
 */
function typeCheck(modules: Readonly<Record<string, string>>): string[] {
  const directory = import.meta.dirname.replaceAll("\\", "/");
  const files = new Map(
    Object.entries(modules).map(([name, code]) => [
      `${directory}/${name}`,
      code
    ])
  );
  const config = ts.getParsedCommandLineOfConfigFile(
    fileURLToPath(new URL("../../../tsconfig.json", import.meta.url)),
    {},
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => void 0 }
  );
  const options = { ...config?.options, noEmit: true };
  const base = ts.createCompilerHost(options);
  const host: ts.CompilerHost = {
    ...base,
    fileExists: (file) => files.has(file) || base.fileExists(file),
    getSourceFile: (file, language, ...rest) => {
      const code = files.get(file);
      return code === void 0
        ? base.getSourceFile(file, language, ...rest)
        : ts.createSourceFile(file, code, language);
    }
  };
  const program = ts.createProgram([...files.keys()], options, host);
  return ts
    .getPreEmitDiagnostics(program)
    .filter((diagnostic) => files.has(diagnostic.file?.fileName ?? ""))
    .map(
      (diagnostic) =>
        `${diagnostic.file?.fileName}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")}`
    );
}

describe("fromLexicon", () => {
  it("should generate a record module", () => {
    expect(
      fromLexicon(readLexiconFixture("app.bsky.feed.post"))
    ).toMatchSnapshot();
  });

  it("should generate a query module", () => {
    expect(
      fromLexicon(readLexiconFixture("app.bsky.feed.getPosts"))
    ).toMatchSnapshot();
  });

  it("should generate a subscription module with nullable fields", () => {
    expect(
      fromLexicon(readLexiconFixture("com.atproto.sync.subscribeRepos"))
    ).toMatchSnapshot();
  });

  it("should generate a definitions module with tokens and known values", () => {
    expect(
      fromLexicon(readLexiconFixture("com.atproto.label.defs"))
    ).toMatchSnapshot();
  });

  it("should break reference cycles with v.lazy", () => {
    const code = fromLexicon(readLexiconFixture("app.bsky.feed.defs"));
    // threadViewPost lists itself as a reply variant.
    expect(code).toContain("v.lazy(() => threadViewPost)");
    // Every external document is imported once and referenced lazily, so
    // the generated modules can import each other without TDZ errors.
    expect(code).toContain(
      'import * as AppBskyActorDefs from "./app.bsky.actor.defs.js";'
    );
    expect(code).toContain("v.lazy(() => AppBskyActorDefs.profileViewBasic)");
    expect(code.match(/^import \* as AppBskyActorDefs/gmu)).toHaveLength(1);
  });

  it("should support import resolution and object mode options", () => {
    const code = fromLexicon(readLexiconFixture("app.bsky.graph.follow"), {
      objectMode: "strict",
      resolveImport: (nsid) => `@lexicons/${nsid.replaceAll(".", "/")}`,
      valiconImport: "../valicon.js"
    });
    expect(code).toContain('import * as lex from "../valicon.js";');
    expect(code).toContain(
      'import * as ComAtprotoRepoStrongRef from "@lexicons/com/atproto/repo/strongRef";'
    );
    expect(code).toContain('{ key: "tid", mode: "strict" }');
  });

  it.each(syntheticLexicons.map((doc): [string, LexiconDoc] => [doc.id, doc]))(
    "should generate a module for %s",
    (_nsid, doc) => {
      expect(fromLexicon(doc)).toContain("export const main");
    }
  );

  it("should generate space type declarations and space references", () => {
    // Spaces alpha documents have to generate like any other, so a protocol built on them can commit its schemas.
    expect(fromLexicon(box)).toMatchSnapshot();
    expect(fromLexicon(pointer)).toContain(
      "space: /* @__PURE__ */ v.pipe(\n    /* @__PURE__ */ v.string(),\n    /* @__PURE__ */ lex.spaceRef()\n  )"
    );
    // A document written for `@atproto/lexicon` 0.7 may leave out the `key` that `space()` now requires. Generating it must not fail the whole folder: the missing key shows up as a type error in the generated module instead.
    expect(
      fromLexicon({
        lexicon: 1,
        id: "com.example.bare",
        defs: { main: { type: "space", collections: [] } }
      })
    ).toContain(
      'export const main = /* @__PURE__ */ lex.space("com.example.bare", { collections: [] });'
    );
  });

  it("should generate defaults without an optional wrapper and the description of a record's object", () => {
    // A required property and a named definition have no `v.optional()` to hold their default, and a record's object can have a description apart from the record's. The generated module has to keep all of them, so that it converts back to the same Lexicon.
    expect(fromLexicon(invite)).toMatchSnapshot();
    expect(fromLexicon(note)).toContain(
      '{ key: "tid", objectDescription: "A short note." }'
    );
  });

  it("should generate permission sets", () => {
    // A folder of lexicons that includes a permission set has to generate in one pass, so the permission set becomes a module like any other instead of an error.
    expect(fromLexicon(authManageBoxes)).toMatchSnapshot();
    expect(
      fromLexicon({
        lexicon: 1,
        id: "com.example.authX",
        defs: {
          main: {
            type: "permission-set",
            title: "X",
            permissions: [
              {
                type: "permission",
                resource: "repo",
                collection: ["com.example.thing"]
              }
            ]
          }
        }
      })
    ).toContain(
      'export const main = /* @__PURE__ */ lex.permissionSet("com.example.authX", {'
    );
  });

  it("should quote property names that are not identifiers", () => {
    expect(fromLexicon(kitchenSink)).toContain('"content-type": ');
  });

  it("should mark every call as pure, directly before the call", () => {
    // A bundler only drops an unused schema when every call that builds it is marked pure, and only reads an annotation that sits directly before the call it marks, so every call in every module is checked rather than that the text appears somewhere. The modules must still parse with the annotations in place.
    for (const doc of readLexiconFixtures()) {
      const code = fromLexicon(doc);
      const source = ts.createSourceFile(
        `${doc.id}.ts`,
        code,
        ts.ScriptTarget.Latest,
        true
      );
      const unmarked: string[] = [];
      const visit = (node: ts.Node): void => {
        if (ts.isCallExpression(node)) {
          const trivia = code.slice(node.getFullStart(), node.getStart(source));
          if (!trivia.trimEnd().endsWith("/* @__PURE__ */")) {
            unmarked.push(node.getText(source));
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
      expect(unmarked).toStrictEqual([]);
      expect(
        ts.transpileModule(code, { reportDiagnostics: true }).diagnostics
      ).toStrictEqual([]);
    }
  });

  it("should let a bundler drop the definitions a consumer does not import", async () => {
    // Without the annotations a bundler kept every definition of a generated module that was imported at all. Valibot's and Valicon's own `@__NO_SIDE_EFFECTS__` markers are out of its sight when they are external, as here, and esbuild does not act on them even when they are not.
    const modules: Record<string, string> = {
      "entry.js": 'export { main } from "./com.example.shaken.js";',
      "com.example.shaken.js": fromLexicon({
        lexicon: 1,
        id: "com.example.shaken",
        defs: {
          main: {
            type: "object",
            properties: { text: { type: "string", maxLength: 64 } }
          },
          unused: {
            type: "object",
            properties: { at: { type: "string", format: "datetime" } }
          }
        }
      })
    };
    const bundle = await rolldown({
      input: "entry.js",
      external: ["valibot", "@saeris/valicon"],
      plugins: [
        {
          name: "generated-modules",
          resolveId: (id) => {
            const name = id.replace(/^\.\//u, "");
            return name in modules ? name : null;
          },
          load: (id) => modules[id] ?? null
        }
      ]
    });
    const { output } = await bundle.generate({ format: "esm" });
    const code = output[0].code;
    expect(code).toContain('"com.example.shaken"');
    expect(code).not.toContain('"com.example.shaken#unused"');
    expect(code).not.toContain("datetime");
  });

  it("should use strict objects for anonymous objects when asked", () => {
    // Params and body objects have no `$type`, so they are plain Valibot
    // objects whose flavor follows the object mode.
    expect(fromLexicon(count, { objectMode: "strict" })).toContain(
      "v.strictObject("
    );
    expect(fromLexicon(count, { objectMode: "strip" })).toContain("v.object(");
    expect(fromLexicon(count)).toContain("v.looseObject(");
  });

  it("should reject documents Valicon cannot express", () => {
    expect(() =>
      fromLexicon(withProperty({ type: "ref", ref: "#nope" }))
    ).toThrow(
      'Unknown reference "#nope" in Lexicon "com.example.bad", definition "main", property "x"'
    );
    expect(() =>
      fromLexicon(withProperty({ type: "string", format: "ipv4" }))
    ).toThrow('Unknown string format "ipv4"');
    expect(() => fromLexicon(withProperty({ type: "float" }))).toThrow(
      'Unsupported Lexicon type "float"'
    );
    expect(() => fromLexicon(invalidDoc({ type: "float" }))).toThrow(
      'Unsupported Lexicon definition type "float"'
    );
  });

  it("should generate the same module from a Lexicon imported from JSON", () => {
    // A JSON import types `lexicon` as `number` and every `type` as `string`, which `LexiconDoc` rejects, so this call compiling at all is half the test.
    expect(fromLexicon(postJson)).toBe(
      fromLexicon(readLexiconFixture("app.bsky.feed.post"))
    );
  });

  it("should name the document and the problem when a document is malformed", () => {
    // Without these checks a version 2 document, or one without an `id`, generated a module silently, and a document without `defs` or with a reference that is not a string failed deep inside with a TypeError naming neither the document nor the field.
    expect(() =>
      fromLexicon(parsedDoc({ lexicon: 2, id: "com.example.v2", defs: {} }))
    ).toThrow('Unsupported Lexicon version 2 in Lexicon "com.example.v2"');
    expect(() =>
      fromLexicon(parsedDoc({ lexicon: "1", id: "com.example.v1", defs: {} }))
    ).toThrow('Unsupported Lexicon version "1" in Lexicon "com.example.v1"');
    expect(() => fromLexicon(parsedDoc({ lexicon: 1, defs: {} }))).toThrow(
      'Missing the "id" of a Lexicon document'
    );
    for (const defs of [void 0, null, []]) {
      expect(() =>
        fromLexicon(parsedDoc({ lexicon: 1, id: "com.example.bad", defs }))
      ).toThrow('Missing the "defs" object of Lexicon "com.example.bad"');
    }
    expect(() =>
      fromLexicon(
        parsedDoc({
          lexicon: 1,
          id: "com.example.bad",
          defs: { main: { type: "token" }, thing: { type: "recrod" } }
        })
      )
    ).toThrow(
      'Unsupported Lexicon definition type "recrod" for "thing" in Lexicon "com.example.bad"'
    );
    expect(() =>
      fromLexicon(withProperty({ type: "string", format: "ipv4" }))
    ).toThrow('Unknown string format "ipv4" in Lexicon "com.example.bad"');
    expect(() => fromLexicon(withProperty({ type: "float" }))).toThrow(
      'Unsupported Lexicon type "float" in Lexicon "com.example.bad"'
    );
    expect(() => fromLexicon(withProperty({ type: "ref", ref: 42 }))).toThrow(
      'Invalid reference 42 in Lexicon "com.example.bad", expected a string'
    );
    expect(() =>
      fromLexicon(withProperty({ type: "union", refs: ["#main", null] }))
    ).toThrow(
      'Invalid reference null in Lexicon "com.example.bad", expected a string'
    );
  });

  it("should produce safe identifiers", () => {
    expect(toIdentifier("main")).toBe("main");
    expect(toIdentifier("default")).toBe("_default");
    expect(toIdentifier("1st")).toBe("_1st");
    expect(toImportAlias("com.atproto.repo.strongRef")).toBe(
      "ComAtprotoRepoStrongRef"
    );
  });

  it("should escape every name a module cannot declare", () => {
    // A generated module is strict mode code, so besides the reserved words a definition named `public` or `eval` generated `export const public = ...`, a syntax error that broke the build of every module importing it. The list is ECMA-262's, not the implementation's: the `ReservedWord` list of §12.7.2, and the names §13.1.1 forbids in strict mode code and in a module.
    const words = [
      "await",
      "break",
      "case",
      "catch",
      "class",
      "const",
      "continue",
      "debugger",
      "default",
      "delete",
      "do",
      "else",
      "enum",
      "export",
      "extends",
      "false",
      "finally",
      "for",
      "function",
      "if",
      "import",
      "in",
      "instanceof",
      "new",
      "null",
      "return",
      "super",
      "switch",
      "this",
      "throw",
      "true",
      "try",
      "typeof",
      "var",
      "void",
      "while",
      "with",
      "yield",
      "implements",
      "interface",
      "let",
      "package",
      "private",
      "protected",
      "public",
      "static",
      "arguments",
      "eval"
    ];
    const refs = (prefix: string): Record<string, LexRef> =>
      Object.fromEntries(
        words.map((word): [string, LexRef] => [
          word,
          { type: "ref", ref: `${prefix}#${word}` }
        ])
      );
    const reserved: LexiconDoc = {
      lexicon: 1,
      id: "com.example.reserved",
      defs: {
        // References from another definition of the same document.
        main: { type: "object", properties: refs("") },
        ...Object.fromEntries(
          words.map((word) => [word, { type: "string", maxLength: 8 }] as const)
        )
      }
    };
    // References from another document.
    const user: LexiconDoc = {
      lexicon: 1,
      id: "com.example.reservedUser",
      defs: {
        main: { type: "object", properties: refs("com.example.reserved") }
      }
    };
    const config = { valiconImport: "../../index.js" };
    const generated = fromLexicon(reserved, config);
    expect(generated).toContain("export const _public = ");
    expect(generated).toContain("public: /* @__PURE__ */ v.optional(_public)");
    expect(fromLexicon(user, config)).toContain(
      "v.lazy(() => ComExampleReserved._public)"
    );
    expect(
      typeCheck({
        "com.example.reserved.ts": generated,
        "com.example.reservedUser.ts": fromLexicon(user, config)
      })
    ).toStrictEqual([]);
  }, 30_000);
});
