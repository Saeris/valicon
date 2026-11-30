import type { RecordKeyType } from "../types/index.js";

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
  readonly key?: RecordKeyType;
  /**
   * A short name for the space type, 1 to 64 characters.
   */
  readonly title?: string;
  /**
   * Translations of the title, keyed by language tag.
   */
  readonly "title:lang"?: Readonly<Record<string, string>>;
  /**
   * The NSIDs of the record collections recommended for clients of this space type. They may come from any namespace.
   */
  readonly collections: readonly string[];
}

/**
 * Space definition interface.
 */
export interface SpaceDefinition extends SpaceConfig {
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
}

/**
 * Creates a space type definition, as introduced by the atproto Spaces alpha.
 *
 * A space is a container of permissioned data: records that only its members can read, addressed by `at:space/...` URIs rather than living in a public repository. A space type declaration names a kind of space with an NSID such as `com.example.forum` and lists the record collections clients should expect in it. It is always the `main` definition of its document.
 *
 * Hint: Definitions are plain descriptors, not Valibot schemas. They exist so that `toLexicon()` can emit a complete Lexicon document. The collections are a recommendation for clients and do not restrict what a space may hold.
 *
 * Hint: The alpha's `@atproto/lexicon` treats `key` as optional, which is followed here, while the Spaces field guide describes it as required.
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
