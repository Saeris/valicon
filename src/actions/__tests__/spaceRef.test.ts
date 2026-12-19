import { describe, expect, it } from "vite-plus/test";
import * as v from "valibot";
import { spaceRef } from "../spaceRef.js";

describe("spaceRef", () => {
  const schema = v.pipe(v.string(), spaceRef());
  const space = "at:space/did:example:bob/com.example.box/default";

  it("should return action object", () => {
    expect(spaceRef("message")).toMatchObject({
      kind: "validation",
      type: "space_ref",
      reference: spaceRef,
      expects: null,
      async: false,
      message: "message"
    });
  });

  it.each([
    space,
    "at:space/did:plc:ewvi7nxzyoun6zhxrhs64oiz/com.example.box/self",
    "at:space/did:web:example.com/com.example.box/3jzfcijpj2z2a",
    // `isSpaceRefString` in `@atproto/syntax` 0.8.0 allows a JSON Pointer fragment, as an `at-uri` does, and `@atproto/lexicon` and `@atproto/lex-schema` validate the format with it.
    `${space}#/members`
  ])("should accept the space ref %s", (value) => {
    expect(v.safeParse(schema, value).success).toBe(true);
  });

  it.each([
    // A URI naming a record within a space is a valid `at-uri`, but it does not name a space.
    `${space}/did:example:alice/com.example.item/3jzfcijpj2z2a`,
    // Space refs only exist in the `at:space/` form.
    "at://did:example:bob/com.example.box/default",
    "at://did:example:bob/space/com.example.box/default",
    "at:space/bob.test/com.example.box/default",
    "at:space/did:example:bob/box/default",
    "at:space/did:example:bob/com.example.box/..",
    "at:space/did:example:bob/com.example.box",
    `${space}/`,
    `${space}?x=1`,
    ""
  ])("should reject %s", (value) => {
    expect(v.safeParse(schema, value).success).toBe(false);
  });
});
