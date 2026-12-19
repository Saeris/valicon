import {
  _addIssue,
  type BaseIssue,
  type BaseValidation,
  type ErrorMessage
} from "valibot";
import { parseAtUri } from "../utils/parseAtUri.js";

/**
 * Space ref issue interface.
 */
export interface SpaceRefIssue<
  TInput extends string
> extends BaseIssue<TInput> {
  /**
   * The issue kind.
   */
  readonly kind: "validation";
  /**
   * The issue type.
   */
  readonly type: "space_ref";
  /**
   * The expected property.
   */
  readonly expected: null;
  /**
   * The received property.
   */
  readonly received: `"${string}"`;
  /**
   * The validation function.
   */
  readonly requirement: (input: string) => boolean;
}

/**
 * Space ref action interface.
 */
export interface SpaceRefAction<
  TInput extends string,
  TMessage extends ErrorMessage<SpaceRefIssue<TInput>> | undefined
> extends BaseValidation<TInput, TInput, SpaceRefIssue<TInput>> {
  /**
   * The action type.
   */
  readonly type: "space_ref";
  /**
   * The action reference.
   */
  readonly reference: typeof spaceRef;
  /**
   * The expected property.
   */
  readonly expects: null;
  /**
   * The validation function.
   */
  readonly requirement: (input: string) => boolean;
  /**
   * The error message.
   */
  readonly message: TMessage;
}

/**
 * Checks whether a string is a valid space ref.
 *
 * @param input The string to check.
 *
 * @returns Whether it is a space ref.
 */
function isSpaceRef(input: string): boolean {
  const parts = parseAtUri(input);
  return parts?.spaceType !== void 0 && parts.authorDid === void 0;
}

/**
 * Creates a space ref validation action.
 *
 * A space ref names a permissioned space from the atproto Spaces beta, in the form `at:space/AUTHORITY/SPACE-TYPE/SKEY`, for example `at:space/did:plc:ewvi7nxzyoun6zhxrhs64oiz/com.example.forum/default`. The authority is the DID that owns the space, the space type the NSID of a `space` definition, and the space key follows the record key rules. This is the Lexicon `space-ref` string format.
 *
 * Hint: A URI naming a record within a space is not a space ref. Use `atUri()` for those, which accepts both. A `#/...` JSON Pointer fragment is allowed and query strings and trailing slashes are not, as in `isSpaceRefString` of `@atproto/syntax` 0.8.0, which `@atproto/lexicon` and `@atproto/lex-schema` validate the format with. The Spaces proposal only says a space ref ends at the space key, so other libraries may reject the fragment. Use `parseAtUri()` to extract the parts.
 *
 * @returns A space ref action.
 */
export function spaceRef<TInput extends string>(): SpaceRefAction<
  TInput,
  undefined
>;

/**
 * Creates a space ref validation action.
 *
 * A space ref names a permissioned space from the atproto Spaces beta, in the form `at:space/AUTHORITY/SPACE-TYPE/SKEY`, for example `at:space/did:plc:ewvi7nxzyoun6zhxrhs64oiz/com.example.forum/default`. The authority is the DID that owns the space, the space type the NSID of a `space` definition, and the space key follows the record key rules. This is the Lexicon `space-ref` string format.
 *
 * Hint: A URI naming a record within a space is not a space ref. Use `atUri()` for those, which accepts both. A `#/...` JSON Pointer fragment is allowed and query strings and trailing slashes are not, as in `isSpaceRefString` of `@atproto/syntax` 0.8.0, which `@atproto/lexicon` and `@atproto/lex-schema` validate the format with. The Spaces proposal only says a space ref ends at the space key, so other libraries may reject the fragment. Use `parseAtUri()` to extract the parts.
 *
 * @param message The error message.
 *
 * @returns A space ref action.
 */
export function spaceRef<
  TInput extends string,
  const TMessage extends ErrorMessage<SpaceRefIssue<TInput>> | undefined
>(message: TMessage): SpaceRefAction<TInput, TMessage>;

// @__NO_SIDE_EFFECTS__
export function spaceRef(
  message?: ErrorMessage<SpaceRefIssue<string>>
): SpaceRefAction<string, ErrorMessage<SpaceRefIssue<string>> | undefined> {
  return {
    kind: "validation",
    type: "space_ref",
    reference: spaceRef,
    async: false,
    expects: null,
    requirement: isSpaceRef,
    message,
    "~run"(dataset, config) {
      if (dataset.typed && !this.requirement(dataset.value)) {
        _addIssue(this, "space ref", dataset, config);
      }
      return dataset;
    }
  };
}
