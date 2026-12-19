import { describe, expect, it } from "vite-plus/test";
import * as v from "valibot";
import { uri } from "../uri.js";

describe("uri", () => {
  const schema = v.pipe(v.string(), uri());

  it("should return action object", () => {
    expect(uri("message")).toMatchObject({
      kind: "validation",
      type: "uri",
      reference: uri,
      expects: null,
      async: false,
      message: "message"
    });
  });

  it.each([
    "https://example.com/path?query=1#frag",
    "at://did:plc:ewvi7nxzyoun6zhxrhs64oiz/app.bsky.feed.post/3jzfcijpj2z2a",
    "did:plc:ewvi7nxzyoun6zhxrhs64oiz",
    "mailto:alice@example.com",
    "wss://bsky.network/xrpc/com.atproto.sync.subscribeRepos"
  ])("should accept any scheme: %s", (value) => {
    expect(v.safeParse(schema, value).success).toBe(true);
  });

  // The cases from the `isValidUri()` tests of `@atproto/syntax` (added in atproto commit `33d620b2ff`), with its verdicts, which `@atproto/lexicon` 0.7.25 shares. A scheme is a letter followed by letters, digits, `+`, `-` and `.` (RFC 3986 §3.1). Valicon used `\w+`, which rejected real schemes such as `web+ap:` and `microsoft.windows.camera:`, and accepted `_` and a leading digit, which no scheme can have.
  it.each([
    "https://example.com/path",
    "at://did:plc:xyz/app.bsky.feed.post/abc",
    "web+ap://example.com/u/alice",
    "git+https://github.com/a/b.git",
    "content-type:text/plan",
    "microsoft.windows.camera:thing",
    "did:plc:xyz"
  ])("should accept the schemes @atproto/syntax accepts: %s", (value) => {
    expect(v.safeParse(schema, value).success).toBe(true);
  });

  it.each([
    "a_b:c",
    "1abc:x",
    "-abc:x",
    ".abc:x",
    "+abc:x",
    "not a uri",
    "",
    "http://",
    "foo bar:baz"
  ])("should reject the schemes @atproto/syntax rejects: %s", (value) => {
    expect(v.safeParse(schema, value).success).toBe(false);
  });

  it.each(["", "example.com", "https://", "http://exa mple.com", "/path"])(
    "should reject values without a scheme or with whitespace: %s",
    (value) => {
      expect(v.safeParse(schema, value).success).toBe(false);
    }
  );

  it("should enforce the 8 kilobyte limit", () => {
    expect(v.safeParse(schema, `https://x/${"a".repeat(8182)}`).success).toBe(
      true
    );
    expect(v.safeParse(schema, `https://x/${"a".repeat(8183)}`).success).toBe(
      false
    );
  });
});
