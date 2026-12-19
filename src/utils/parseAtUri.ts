import {
  AT_URI_FRAGMENT_REGEX,
  DID_REGEX,
  HANDLE_REGEX,
  NSID_REGEX,
  RECORD_KEY_REGEX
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
 * Splits the path of an AT URI, the part between the scheme and the fragment, into its parts.
 *
 * Hint: A query string is left in the part it follows, whose check then fails, because `?` is in none of their character sets.
 *
 * @param input The URI.
 * @param start The index the path starts at.
 * @param end The index the path ends at: the `#` of the fragment, or the end of the URI.
 *
 * @returns The parts, or `null` if the path has an empty part or a trailing slash.
 */
function splitPath(input: string, start: number, end: number): string[] | null {
  const segments: string[] = [];
  for (let from = start; ;) {
    const slash = input.indexOf("/", from);
    const stop = slash === -1 || slash > end ? end : slash;
    if (stop === from) {
      return null;
    }
    segments.push(input.slice(from, stop));
    if (stop === end) {
      return segments;
    }
    from = stop + 1;
  }
}

/**
 * Parses a space URI (`at:space/...`) in the restricted Lexicon form.
 *
 * @param input The string to parse.
 * @param hash The index of the `#` that starts the fragment, or `-1`.
 *
 * @returns The URI parts, or `null` if the input is not a valid space URI.
 */
function parseSpaceUri(input: string, hash: number): AtUriParts | null {
  const segments = splitPath(input, 9, hash === -1 ? input.length : hash);
  if (
    segments === null ||
    (segments.length !== 3 && segments.length !== 6) ||
    !isDid(segments[0]!) ||
    !isNsid(segments[1]!) ||
    !isRecordKey(segments[2]!)
  ) {
    return null;
  }
  const parts: MutableAtUriParts = {
    authority: segments[0]!,
    spaceType: segments[1]!,
    skey: segments[2]!
  };
  if (segments.length === 6) {
    if (
      !isDid(segments[3]!) ||
      !isNsid(segments[4]!) ||
      !isRecordKey(segments[5]!)
    ) {
      return null;
    }
    parts.authorDid = segments[3]!;
    parts.collection = segments[4]!;
    parts.rkey = segments[5]!;
  }
  return withFragment(parts, hash === -1 ? void 0 : input.slice(hash + 1));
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
  // Every part is checked against a character set narrower than the one AT URIs allow, so the URI needs no separate check for invalid characters. Splitting at the separators is faster than matching a regex with named groups, which builds an object for the groups on every call.
  if (input.length > 8192) {
    return null;
  }
  const hash = input.indexOf("#");
  if (input.startsWith("at:space/")) {
    return parseSpaceUri(input, hash);
  }
  if (!input.startsWith("at://")) {
    return null;
  }
  const segments = splitPath(input, 5, hash === -1 ? input.length : hash);
  if (
    segments === null ||
    segments.length > 3 ||
    !isAtIdentifier(segments[0]!)
  ) {
    return null;
  }
  const parts: MutableAtUriParts = { authority: segments[0]! };
  if (segments.length > 1) {
    if (!isNsid(segments[1]!)) {
      return null;
    }
    parts.collection = segments[1]!;
  }
  if (segments.length > 2) {
    if (!isRecordKey(segments[2]!)) {
      return null;
    }
    parts.rkey = segments[2]!;
  }
  return withFragment(parts, hash === -1 ? void 0 : input.slice(hash + 1));
}
