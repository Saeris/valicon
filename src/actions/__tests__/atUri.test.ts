import { describe, expect, it } from "vite-plus/test";
import * as v from "valibot";
import { readInteropFixture } from "../../__tests__/fixtures/interop.js";
import { parseAtUri } from "../../utils/parseAtUri.js";
import { atUri } from "../atUri.js";

describe("atUri", () => {
  const schema = v.pipe(v.string(), atUri());

  it("should return action object", () => {
    expect(atUri("message")).toMatchObject({
      kind: "validation",
      type: "at_uri",
      reference: atUri,
      expects: null,
      async: false,
      message: "message"
    });
  });

  describe("should accept valid interop AT URIs", () => {
    it.each(readInteropFixture("aturi_syntax_valid"))("%s", (value) => {
      expect(v.safeParse(schema, value).success).toBe(true);
    });
  });

  describe("should reject invalid interop AT URIs", () => {
    it.each(readInteropFixture("aturi_syntax_invalid"))("%s", (value) => {
      expect(v.safeParse(schema, value).success).toBe(false);
    });
  });

  it("should parse the parts of a record URI", () => {
    expect(
      parseAtUri(
        "at://did:plc:ewvi7nxzyoun6zhxrhs64oiz/app.bsky.feed.post/3jzfcijpj2z2a#/text"
      )
    ).toStrictEqual({
      authority: "did:plc:ewvi7nxzyoun6zhxrhs64oiz",
      collection: "app.bsky.feed.post",
      rkey: "3jzfcijpj2z2a",
      fragment: "/text"
    });
    expect(parseAtUri("at://alice.test")).toStrictEqual({
      authority: "alice.test"
    });
  });

  it("should reject query strings in the Lexicon form", () => {
    // Query strings are reserved for future use and not allowed in records.
    expect(parseAtUri("at://alice.test/app.bsky.feed.post?x=1")).toBeNull();
  });

  it.each([
    "at://alice.test/app.bsky.feed.post/3jzf cijpj2z2a",
    "at://alice.tést",
    "at://alice.test/app.bsky.feed.post/3jzfcijpj2z2a#/a b",
    "at://alice.test/app.bsky.feed.post/3jzfcijpj2z2a#/a\b",
    "at://alice.test?x=1",
    "at://alice.test/app.bsky.feed.post/3jzfcijpj2z2a?x=1#/text",
    "at://alice.test//app.bsky.feed.post",
    "at://alice.test/app.bsky.feed.post/",
    "at://alice.test/app.bsky.feed.post/3jzfcijpj2z2a/extra",
    "at://",
    "at://#/text"
  ])(
    "should reject a character, separator or part out of place: %s",
    (value) => {
      // The URI is split at its separators and each part is checked against its own character set, without a regex for the whole URI or a scan for characters AT URIs do not allow. Those caught every one of these, so they must still be rejected.
      expect(v.safeParse(schema, value).success).toBe(false);
    }
  );

  describe("space URIs", () => {
    // The atproto Spaces beta addresses permissioned data as `at:space/{authority}/{type}/{key}[/{author}/{collection}/{rkey}]`, and its `at-uri` format accepts these alongside `at://` URIs. Lexicons already rely on that, so rejecting them fails records the reference implementation accepts.
    const space = "at:space/did:example:bob/com.example.box/default";
    const record = `${space}/did:example:alice/com.example.item/3jzfcijpj2z2a`;

    it.each([
      space,
      record,
      `${record}#/text`,
      "at:space/did:plc:ewvi7nxzyoun6zhxrhs64oiz/com.example.box/a.b_c:d~e-f",
      `at:space/did:example:bob/com.example.box/${"k".repeat(512)}`
    ])("should accept %s", (value) => {
      expect(v.safeParse(schema, value).success).toBe(true);
    });

    it.each([
      // Space membership is keyed on DIDs, so neither the authority nor the author may be a handle.
      "at:space/bob.test/com.example.box/default",
      `${space}/alice.test/com.example.item/3jzfcijpj2z2a`,
      // The space type and the collection are NSIDs.
      "at:space/did:example:bob/box/default",
      `${space}/did:example:alice/item/3jzfcijpj2z2a`,
      // A space key follows the record key rules.
      "at:space/did:example:bob/com.example.box/.",
      "at:space/did:example:bob/com.example.box/..",
      "at:space/did:example:bob/com.example.box/a*b",
      `at:space/did:example:bob/com.example.box/${"k".repeat(513)}`,
      `${space}/did:example:alice/com.example.item/..`,
      // A record path is all three of author, collection and record key, or nothing.
      "at:space/did:example:bob/com.example.box",
      `${space}/did:example:alice`,
      `${space}/did:example:alice/com.example.item`,
      `${record}/extra`,
      // The restrictions of the Lexicon form apply here too.
      `${space}/`,
      `${space}?x=1`,
      `${space}#text`,
      `${space}#/%E0`,
      // The form the Spaces alpha used, which the alpha only accepted outside strict validation and the beta does not accept at all.
      "at://did:example:bob/space/com.example.box/default"
    ])("should reject %s", (value) => {
      expect(v.safeParse(schema, value).success).toBe(false);
    });

    // The space URI cases of `packages/syntax/tests/aturi-string.test.ts` in bluesky-social/atproto at c359beb, the tests of `@atproto/syntax` 0.8.0, with its verdicts in strict mode, the mode Lexicon validation uses. They pin Valicon to the beta's reference implementation, so a change to either shows up here.
    const reference = "at:space/did:plc:asdf123/com.example.group/default";
    it.each([
      [reference, true],
      [`${reference}/did:plc:user1/com.atproto.feed.post/abc123`, true],
      [`${reference}#/frag`, true],
      ["at:space", false],
      ["at:space/did:plc:asdf123", false],
      ["at:space/did:plc:asdf123/com.example.group", false],
      ["at:space/did:plc:asdf123/short/default", false],
      ["at:space/user.bsky.social/com.example.group/default", false],
      ["at:space//did:plc:asdf123/com.example.group/default", false],
      [`${reference}/user.bsky.social/com.atproto.feed.post/abc123`, false],
      [`${reference}/did:plc:user1`, false],
      [`${reference}/did:plc:user1/com.atproto.feed.post`, false],
      [`${reference}/did:plc:user1/com.atproto.feed.post/abc123/extra`, false],
      [`${reference}/did:plc:user1/short/abc123`, false],
      [`${reference}#`, false],
      ["at://did:plc:asdf123/space/com.example.group/default", false],
      ["at:space/did:plc:asdf123/com.example.group/..", false],
      [`${reference}/did:plc:user1/com.atproto.feed.post/%%%`, false],
      [`${reference}?foo=bar`, false],
      [`${reference}/`, false]
    ])("should give %s the reference verdict %s", (value, valid) => {
      expect(v.safeParse(schema, value).success).toBe(valid);
    });
  });
});
