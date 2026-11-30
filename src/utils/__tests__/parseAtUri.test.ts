import { describe, expect, it } from "vite-plus/test";
import { parseAtUri } from "../parseAtUri.js";

describe("parseAtUri", () => {
  it("should split a record URI into its parts", () => {
    expect(
      parseAtUri(
        "at://did:plc:ewvi7nxzyoun6zhxrhs64oiz/app.bsky.feed.post/3jzfcijpj2z2a"
      )
    ).toStrictEqual({
      authority: "did:plc:ewvi7nxzyoun6zhxrhs64oiz",
      collection: "app.bsky.feed.post",
      rkey: "3jzfcijpj2z2a"
    });
    expect(parseAtUri("at://alice.bsky.social")).toStrictEqual({
      authority: "alice.bsky.social"
    });
  });

  it("should split a space URI into its parts", () => {
    // `authority` is the space's authority, as in the alpha's `@atproto/syntax`. The record parts keep the names they have in an `at://` URI, so code reading `collection` and `rkey` works for both forms.
    expect(
      parseAtUri("at:space/did:example:bob/com.example.box/default")
    ).toStrictEqual({
      authority: "did:example:bob",
      spaceType: "com.example.box",
      skey: "default"
    });
    expect(
      parseAtUri(
        "at:space/did:example:bob/com.example.box/default/did:example:alice/com.example.item/3jzfcijpj2z2a#/a%20b"
      )
    ).toStrictEqual({
      authority: "did:example:bob",
      spaceType: "com.example.box",
      skey: "default",
      authorDid: "did:example:alice",
      collection: "com.example.item",
      rkey: "3jzfcijpj2z2a",
      fragment: "/a b"
    });
  });

  it("should decode fragments and reject malformed escapes", () => {
    const base = "at://alice.bsky.social/app.bsky.feed.post/3jzfcijpj2z2a";
    expect(parseAtUri(`${base}#/a%20b`)?.fragment).toBe("/a b");
    // "%E0" starts a multi-byte sequence that never completes, which the
    // spec's JSON pointer rules do not allow.
    expect(parseAtUri(`${base}#/%E0`)).toBeNull();
  });
});
