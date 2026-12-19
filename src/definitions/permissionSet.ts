import type { LexPermission } from "../types/lexicon.js";

/**
 * Permission set config interface.
 */
export interface PermissionSetConfig {
  /**
   * A description of the permission set for developers.
   */
  readonly description?: string;
  /**
   * A short name for the permission set, shown to the user when they authorize a client.
   */
  readonly title?: string;
  /**
   * Translations of the title, keyed by language tag.
   */
  readonly "title:lang"?: Readonly<Record<string, string>>;
  /**
   * A longer explanation of what the permission set grants, shown to the user when they authorize a client.
   */
  readonly detail?: string;
  /**
   * Translations of the detail, keyed by language tag.
   */
  readonly "detail:lang"?: Readonly<Record<string, string>>;
  /**
   * The permissions the set grants.
   */
  readonly permissions: readonly LexPermission[];
}

/**
 * Permission set definition interface.
 */
export interface PermissionSetDefinition extends PermissionSetConfig {
  /**
   * The definition kind.
   */
  readonly kind: "definition";
  /**
   * The definition type.
   */
  readonly type: "permission-set";
  /**
   * The NSID of the permission set.
   */
  readonly id: string;
}

/**
 * Creates a [permission set](https://atproto.com/specs/permission) definition.
 *
 * A permission set bundles OAuth permissions under an NSID such as `com.example.authManage`, which a client requests with an `include:com.example.authManage` scope instead of listing each permission. Each permission names a `resource` (`repo`, `rpc` or, in the Spaces alpha, `space`) and that resource's parameters, such as `collection`, `action`, `lxm` or `inheritAud`. It is always the `main` definition of its document.
 *
 * Hint: Definitions are plain descriptors, not Valibot schemas. They exist so that `toLexicon()` can emit a complete Lexicon document. Permissions are passed through as written: the authorization server decides which resources and parameters it accepts.
 *
 * @param id The NSID of the permission set.
 * @param config The permission set config.
 *
 * @returns A permission set definition.
 */
// @__NO_SIDE_EFFECTS__
export function permissionSet(
  id: string,
  config: PermissionSetConfig
): PermissionSetDefinition {
  return { kind: "definition", type: "permission-set", id, ...config };
}
