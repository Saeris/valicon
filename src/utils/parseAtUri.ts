import {
  AT_URI_FRAGMENT_REGEX,
  AT_URI_INVALID_CHAR_REGEX,
  AT_URI_REGEX,
  DID_REGEX,
  HANDLE_REGEX,
  NSID_REGEX,
  RECORD_KEY_REGEX,
  SPACE_URI_REGEX
} from "../regex.js";

/**
 * AT URI parts interface.
 */
export interface AtUriParts {
  /**
   * The repository identity: a handle or a DID. On a space URI, the DID of the space's authority.
   */
  readonly authority: string;
  /**
   * The NSID of the space type, on a space URI only.
   */
  readonly spaceType?: string;
  /**
   * The space key, on a space URI only.
   */
  readonly skey?: string;
  /**
   * The DID of the record's author, on a space URI that names a record.
   */
  readonly authorDid?: string;
  /**
   * The record collection NSID, if present.
   */
  readonly collection?: string;
  /**
   * The record key, if present.
   */
  readonly rkey?: string;
  /**
   * The decoded JSON Pointer fragment (without the `#`), if present.
   */
  readonly fragment?: string;
}

/**
 * Mutable AT URI parts, for building the result.
 */
type MutableAtUriParts = {
  -readonly [TKey in keyof AtUriParts]: AtUriParts[TKey];
};

/**
 * Checks whether a string is a syntactically valid DID.
 *
 * @param input The string to check.
 *
 * @returns Whether it is a DID.
 */
function isDid(input: string): boolean {
  return input.length <= 2048 && DID_REGEX.test(input);
}

/**
 * Checks whether a string is a syntactically valid NSID.
 *
 * @param input The string to check.
 *
 * @returns Whether it is an NSID.
 */
function isNsid(input: string): boolean {
  return input.length <= 317 && NSID_REGEX.test(input);
}

/**
 * Checks whether a string is a syntactically valid record key, which is also the syntax of a space key.
 *
 * @param input The string to check.
 *
 * @returns Whether it is a record key.
 */
function isRecordKey(input: string): boolean {
  return RECORD_KEY_REGEX.test(input) && input !== "." && input !== "..";
}

/**
 * Checks whether a string is a syntactically valid DID or handle.
 *
 * @param input The string to check.
 *
 * @returns Whether it is an AT identifier.
 */
export function isAtIdentifier(input: string): boolean {
  return input.startsWith("did:")
    ? isDid(input)
    : input.length <= 253 && HANDLE_REGEX.test(input);
}

/**
 * Adds the decoded fragment, if any, to the URI parts.
 *
 * @param parts The URI parts.
 * @param fragment The raw fragment, without the `#`.
 *
 * @returns The URI parts, or `null` if the fragment is not a valid JSON Pointer.
 */
function withFragment(
  parts: MutableAtUriParts,
  fragment: string | undefined
): AtUriParts | null {
  if (typeof fragment === "string") {
    if (!AT_URI_FRAGMENT_REGEX.test(fragment)) {
      return null;
    }
    try {
      parts.fragment = decodeURIComponent(fragment);
    } catch {
      return null;
    }
  }
  return parts;
}

/**
 * Parses a space URI (`at:space/...`) in the restricted Lexicon form.
 *
 * @param input The string to parse.
 *
 * @returns The URI parts, or `null` if the input is not a valid space URI.
 */
function parseSpaceUri(input: string): AtUriParts | null {
  const groups = SPACE_URI_REGEX.exec(input)?.groups;
  if (
    !groups ||
    typeof groups.trailingSlash === "string" ||
    typeof groups.query === "string" ||
    !isDid(groups.authority!) ||
    !isNsid(groups.spaceType!) ||
    !isRecordKey(groups.skey!)
  ) {
    return null;
  }
  const parts: MutableAtUriParts = {
    authority: groups.authority!,
    spaceType: groups.spaceType!,
    skey: groups.skey!
  };
  // The regex captures the author, collection and record key together or not at all.
  if (typeof groups.authorDid === "string") {
    if (
      !isDid(groups.authorDid) ||
      !isNsid(groups.collection!) ||
      !isRecordKey(groups.rkey!)
    ) {
      return null;
    }
    parts.authorDid = groups.authorDid;
    parts.collection = groups.collection!;
    parts.rkey = groups.rkey!;
  }
  return withFragment(parts, groups.fragment);
}

/**
 * Parses an AT URI in the restricted form used by Lexicon `at-uri` fields.
 *
 * The restricted form is `at://AUTHORITY[/COLLECTION[/RKEY]][#FRAGMENT]`. The
 * authority must be a valid DID or handle, the collection a valid NSID, the
 * record key a valid record key, and the fragment a JSON Pointer. Query
 * strings and trailing slashes are not allowed.
 *
 * The atproto Spaces alpha adds space URIs, `at:space/AUTHORITY/SPACE-TYPE/SKEY[/AUTHOR/COLLECTION/RKEY][#FRAGMENT]`, which are parsed with the same restrictions. The authority and the author must be DIDs, the space type an NSID and the space key a valid record key. Their parts include `spaceType` and `skey`, and `authorDid` when the URI names a record.
 *
 * @param input The string to parse.
 *
 * @returns The URI parts, or `null` if the input is not a valid AT URI.
 */
export function parseAtUri(input: string): AtUriParts | null {
  if (input.length > 8192 || AT_URI_INVALID_CHAR_REGEX.test(input)) {
    return null;
  }
  if (input.startsWith("at:space/")) {
    return parseSpaceUri(input);
  }
  const groups = AT_URI_REGEX.exec(input)?.groups;
  if (
    !groups ||
    typeof groups.trailingSlash === "string" ||
    typeof groups.query === "string" ||
    !isAtIdentifier(groups.authority!)
  ) {
    return null;
  }
  const parts: MutableAtUriParts = { authority: groups.authority! };
  if (typeof groups.collection === "string") {
    if (!isNsid(groups.collection)) {
      return null;
    }
    parts.collection = groups.collection;
  }
  if (typeof groups.rkey === "string") {
    if (!isRecordKey(groups.rkey)) {
      return null;
    }
    parts.rkey = groups.rkey;
  }
  return withFragment(parts, groups.fragment);
}
