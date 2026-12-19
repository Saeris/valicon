import { describe, expect, it } from "vite-plus/test";
import * as v from "valibot";
import type { LexiconDoc } from "../../types/lexicon.js";
import { compileLexicon, compileLexicons } from "../compileLexicon.js";
import { fromLexicon } from "../fromLexicon.js";

// A document from `JSON.parse()` is typed `any`, so nothing stops a contradictory or misspelled one reaching the compilers.
const parsedDoc = (defs: object, id = "com.example.bad"): LexiconDoc =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  ({ lexicon: 1, id, defs }) as LexiconDoc;
const withObject = (object: object): LexiconDoc =>
  parsedDoc({ main: { type: "object", ...object } });
const withProperty = (property: object): LexiconDoc =>
  withObject({ properties: { x: property } });

/**
 * Asserts that every way of building a document refuses it with the given message, so that `fromLexicon()` and `compileLexicon()` keep agreeing on what compiles.
 */
function expectRefused(doc: LexiconDoc, message: string): void {
  expect(() => compileLexicon(doc)).toThrow(message);
  expect(() => compileLexicons([doc])).toThrow(message);
  expect(() => fromLexicon(doc)).toThrow(message);
}

describe("buildLexicon", () => {
  // A document that cannot work used to compile, and then failed or misbehaved only on the inputs that reached the broken field, which is exactly the input a test suite does not have. Each of these is refused when the document is built instead, naming the document, the definition and what is wrong.

  it("should refuse a document whose id is not an NSID", () => {
    // The id becomes the `$type` of a record and the key of the compiled set. An id such as `constructor` is also a name every plain object inherits, so a set holding it compiled to `Object` instead of the document.
    for (const id of ["constructor", "__proto__", "post", "com.example.", ""]) {
      expectRefused(
        parsedDoc({}, id),
        `Invalid Lexicon id ${JSON.stringify(id)}, expected an NSID`
      );
    }
  });

  it("should refuse references to names a plain object inherits", () => {
    // `#toString` names no definition, but the lookup used `in`, which also sees `Object.prototype`, so the reference got past it and failed later as a definition of type "undefined".
    expectRefused(
      withProperty({ type: "ref", ref: "#toString" }),
      'Unknown reference "#toString" in Lexicon "com.example.bad", definition "main", property "x"'
    );
    expectRefused(
      withProperty({ type: "union", refs: ["#constructor"] }),
      'Unknown reference "#constructor" in Lexicon "com.example.bad", definition "main", property "x"'
    );
    expectRefused(
      withProperty({ type: "string", format: "toString" }),
      'Unknown string format "toString" in Lexicon "com.example.bad"'
    );
  });

  it("should refuse a union member a union cannot hold", () => {
    // A union picks its member by `$type`, which only objects and records have. A string member used to compile, and then `v.safeParse()` threw on every input that reached the union.
    const doc = parsedDoc({
      main: {
        type: "object",
        properties: { u: { type: "union", refs: ["#text"] } }
      },
      text: { type: "string" }
    });
    expectRefused(
      doc,
      'Union member "#text" in Lexicon "com.example.bad", definition "main", property "u" names a string, but a union holds only objects and records'
    );
    // Records and objects are what unions hold, and still compile.
    const { main } = compileLexicon(
      parsedDoc({
        main: {
          type: "object",
          properties: { u: { type: "union", refs: ["#thing", "#post"] } }
        },
        thing: { type: "object", properties: {} },
        post: { type: "record", record: { type: "object", properties: {} } }
      })
    );
    expect(
      v.safeParse(main as v.GenericSchema, {
        u: { $type: "com.example.bad#thing" }
      }).success
    ).toBe(true);
  });

  it("should refuse references to definitions that are not schemas", () => {
    // Queries, procedures, subscriptions, spaces and permission sets describe endpoints and grants, not data, so a field cannot hold one. A reference to one from a definition that refers to itself was lazy, and threw from `v.safeParse()` instead of failing to compile.
    for (const type of ["query", "procedure", "subscription"]) {
      expectRefused(
        parsedDoc({
          main: {
            type,
            parameters: {
              type: "params",
              properties: { self: { type: "ref", ref: "#main" } }
            }
          }
        }),
        `Reference "#main" in Lexicon "com.example.bad", definition "main", property "self" names a ${type}, which is not a schema`
      );
    }
    expectRefused(
      parsedDoc({
        main: { type: "space", key: "any", collections: [] },
        thing: {
          type: "object",
          properties: { space: { type: "ref", ref: "#main" } }
        }
      }),
      'Reference "#main" in Lexicon "com.example.bad", definition "thing", property "space" names a space, which is not a schema'
    );
  });

  it("should refuse required and nullable names that are not properties", () => {
    // A misspelled name in `required` made the property it meant optional, and the misspelling was required of nobody, so the document accepted records that leave the field out.
    expectRefused(
      withObject({
        required: ["nmae"],
        properties: { name: { type: "string" } }
      }),
      'Required property "nmae" is not defined in Lexicon "com.example.bad", definition "main"'
    );
    expectRefused(
      withObject({
        nullable: ["nmae"],
        properties: { name: { type: "string" } }
      }),
      'Nullable property "nmae" is not defined in Lexicon "com.example.bad", definition "main"'
    );
    expectRefused(
      parsedDoc({
        main: {
          type: "query",
          parameters: {
            type: "params",
            required: ["limt"],
            properties: { limit: { type: "integer" } }
          }
        }
      }),
      'Required property "limt" is not defined in Lexicon "com.example.bad", definition "main"'
    );
  });

  it("should refuse a field that declares both enum and const", () => {
    // Only one of the two can be enforced. The build used the `enum` and dropped the `const`, so a value the `const` forbids was accepted.
    for (const property of [
      { type: "string", enum: ["a", "b"], const: "a" },
      { type: "integer", enum: [1, 2], const: 1 }
    ]) {
      expectRefused(
        withProperty(property),
        '"enum" and "const" cannot both be declared in Lexicon "com.example.bad", definition "main", property "x"'
      );
    }
  });

  it("should refuse a default the field itself does not allow", () => {
    // An optional field's default is filled in when the field is missing, so a default outside its own `enum` or `const` made every record that left the field out invalid.
    expectRefused(
      withProperty({ type: "string", enum: ["a"], default: "z" }),
      'Default "z" is not one of the "enum" values in Lexicon "com.example.bad", definition "main", property "x"'
    );
    expectRefused(
      withProperty({ type: "integer", enum: [1, 2], default: 3 }),
      'Default 3 is not one of the "enum" values in Lexicon "com.example.bad", definition "main", property "x"'
    );
    expectRefused(
      withProperty({ type: "boolean", const: true, default: false }),
      'Default false is not the "const" value in Lexicon "com.example.bad", definition "main", property "x"'
    );
    // A named definition is checked the same way.
    expectRefused(
      parsedDoc({
        main: { type: "string", enum: ["open"], default: "closed" }
      }),
      'Default "closed" is not one of the "enum" values in Lexicon "com.example.bad", definition "main"'
    );
    // A default the field allows still compiles, and is still filled in.
    const { main } = compileLexicon(
      withProperty({ type: "string", enum: ["a", "b"], default: "b" })
    );
    expect(v.parse(main as v.GenericSchema, {})).toStrictEqual({ x: "b" });
  });
});
