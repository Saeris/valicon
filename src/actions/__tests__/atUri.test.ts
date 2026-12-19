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
    // The atproto Spaces alpha addresses permissioned data as `at:space/{authority}/{type}/{key}[/{author}/{collection}/{rkey}]`, and its `at-uri` format accepts these alongside `at://` URIs. Lexicons already rely on that, so rejecting them fails records the reference implementation accepts.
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
      // The spaces alpha form, which the alpha itself only accepts outside strict validation.
      "at://did:example:bob/space/com.example.box/default"
    ])("should reject %s", (value) => {
      expect(v.safeParse(schema, value).success).toBe(false);
    });
  });
});
