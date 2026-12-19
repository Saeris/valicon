import type { RecordKeyType } from "../types/metadata.js";

/**
 * Space config interface.
 */
export interface SpaceConfig {
  /**
   * A description of the space type.
   */
  readonly description?: string;
  /**
   * The recommended space key scheme, written like a record key scheme: `tid`, `nsid`, `any` or `literal:<value>`.
   */
  readonly key: RecordKeyType;
  /**
   * A short name for the space type, shown on OAuth consent screens. At most 64 bytes of UTF-8, as `@atproto/lex-document` counts it.
   */
  readonly title?: string;
  /**
   * Translations of the title, keyed by language tag.
   */
  readonly "title:lang"?: Readonly<Record<string, string>>;
  /**
   * The NSIDs of the record collections recommended for clients of this space type, which are also the default collections of a `space:` permission for it. They may come from any namespace, but may not be the `*` wildcard.
   */
  readonly collections: readonly string[];
}

/**
 * Space definition interface.
 */
export interface SpaceDefinition extends Omit<SpaceConfig, "key"> {
  /**
   * The definition kind.
   */
  readonly kind: "definition";
  /**
   * The definition type.
   */
  readonly type: "space";
  /**
   * The NSID of the space type.
   */
  readonly id: string;
  /**
   * The recommended space key scheme. Missing only when the definition was compiled from a document written before `key` was required.
   */
  readonly key?: RecordKeyType;
}

/**
 * Creates a space type definition, as introduced by the atproto Spaces beta.
 *
 * A space is a container of permissioned data: records that only its members can read, addressed by `at:space/...` URIs rather than living in a public repository. A space type declaration names a kind of space with an NSID such as `com.example.forum` and lists the record collections clients should expect in it. It is always the `main` definition of its document.
 *
 * Hint: Definitions are plain descriptors, not Valibot schemas. They exist so that `toLexicon()` can emit a complete Lexicon document. The collections are a recommendation for clients and do not restrict what a space may hold.
 *
 * Hint: `key` is required, as it is in `@atproto/lex-document` 0.2.2 and the Spaces proposal. The older `@atproto/lexicon` 0.7 still treats it as optional, so `compileLexicon()` and `fromLexicon()` still read a document without one, but `toLexicon()` refuses to emit a space definition that lacks it. `toLexicon()` likewise refuses a `title` over 64 bytes and a collection that is not an NSID, which `@atproto/lex-document` rejects.
 *
 * @param id The NSID of the space type.
 * @param config The space config.
 *
 * @returns A space definition.
 */
// @__NO_SIDE_EFFECTS__
export function space(id: string, config: SpaceConfig): SpaceDefinition {
  return { kind: "definition", type: "space", id, ...config };
}
