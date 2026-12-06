import { describe, expect, expectTypeOf, it, vi } from "vite-plus/test";
import * as v from "valibot";
import postJson from "../../__tests__/fixtures/lexicons/app.bsky.feed.post.json" with { type: "json" };
import facetJson from "../../__tests__/fixtures/lexicons/app.bsky.richtext.facet.json" with { type: "json" };
import strongRefJson from "../../__tests__/fixtures/lexicons/com.atproto.repo.strongRef.json" with { type: "json" };
import {
  readLexiconFixture,
  readLexiconFixtures,
  readPermissionSetFixtures
} from "../../__tests__/fixtures/lexicons.js";
import {
  resolvePlaceholder,
  sampleCid,
  samplePost
} from "../../__tests__/fixtures/samples.js";
import {
  authManageBoxes,
  box,
  pointer,
  syntheticLexicons
} from "../../__tests__/fixtures/synthetic.js";
import type { LexiconDoc, LexPermission } from "../../types/lexicon.js";
import { compileLexicon, compileLexicons } from "../compileLexicon.js";
import { buildLexicon, type Expr } from "../expressions.js";

const endpoint: LexiconDoc = {
  lexicon: 1,
  id: "com.example.endpoint",
  defs: { main: { type: "query" } }
};

function mainSchema(
  compiled: Record<string, Record<string, unknown>>,
  nsid: string
): v.GenericSchema {
  const main = compiled[nsid]?.main;
  if (typeof main !== "object" || main === null || !("kind" in main)) {
    throw new Error(`${nsid} did not compile`);
  }
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return main as v.GenericSchema;
}

describe("compileLexicon", () => {
  const compiled = compileLexicons(readLexiconFixtures(), {
    resolve: resolvePlaceholder
  });

  function schema(nsid: string, name = "main"): v.GenericSchema {
    const definition = compiled[nsid]?.[name];
    if (definition?.kind !== "schema") {
      throw new Error(`${nsid}#${name} is not a schema`);
    }
    return definition;
  }

  it("should validate a realistic post record", () => {
    expect(v.parse(schema("app.bsky.feed.post"), samplePost)).toStrictEqual(
      samplePost
    );
  });

  it("should enforce the Lexicon constraints of a post", () => {
    const post = schema("app.bsky.feed.post");
    const failures = [
      // maxGraphemes: 300
      { ...samplePost, text: "a".repeat(301) },
      // maxLength: 3000 bytes, 4 bytes per emoji
      { ...samplePost, text: "😀".repeat(751) },
      // datetime format
      { ...samplePost, createdAt: "2024-01-15 12:30:00" },
      // langs maxLength: 3
      { ...samplePost, langs: ["en", "de", "fr", "es"] },
      // language format
      { ...samplePost, langs: ["en_US"] },
      // required
      { ...samplePost, text: void 0 },
      // $type
      { ...samplePost, $type: "app.bsky.feed.like" },
      // known union variant with invalid body
      { ...samplePost, embed: { $type: "app.bsky.embed.images", images: "x" } },
      // strongRef cid format
      {
        ...samplePost,
        reply: {
          ...samplePost.reply,
          root: { ...samplePost.reply.root, cid: "x" }
        }
      }
    ];
    for (const failure of failures) {
      expect(v.safeParse(post, failure).success).toBe(false);
    }
    // Unknown embed variants are accepted because the union is open.
    expect(
      v.safeParse(post, {
        ...samplePost,
        embed: { $type: "app.bsky.embed.future", data: 1 }
      }).success
    ).toBe(true);
  });

  it("should validate query parameters with defaults", () => {
    const doc = readLexiconFixture("app.bsky.feed.getPosts");
    const { main } = compileLexicon(doc);
    if (main?.kind !== "definition" || main.type !== "query") {
      throw new Error("expected a query");
    }
    expect(main.id).toBe("app.bsky.feed.getPosts");
    expect(
      v.safeParse(main.parameters!, {
        uris: [
          "at://did:plc:ewvi7nxzyoun6zhxrhs64oiz/app.bsky.feed.post/3jzfcijpj2z2a"
        ]
      }).success
    ).toBe(true);
    expect(v.safeParse(main.parameters!, { uris: ["nope"] }).success).toBe(
      false
    );
    expect(v.safeParse(main.parameters!, {}).success).toBe(false);
  });

  it("should validate firehose messages against the subscription union", () => {
    const { main } = compiled["com.atproto.sync.subscribeRepos"]!;
    if (main?.kind !== "definition" || main.type !== "subscription") {
      throw new Error("expected a subscription");
    }
    const message = main.message!.schema;
    expect(
      v.safeParse(message, {
        $type: "com.atproto.sync.subscribeRepos#identity",
        seq: 1,
        did: "did:plc:ewvi7nxzyoun6zhxrhs64oiz",
        time: "2024-01-15T12:30:00.000Z",
        handle: "alice.test"
      }).success
    ).toBe(true);
    // A known message type with a missing required field must fail, even
    // though the message union is open.
    expect(
      v.safeParse(message, {
        $type: "com.atproto.sync.subscribeRepos#identity",
        seq: 1,
        did: "did:plc:ewvi7nxzyoun6zhxrhs64oiz"
      }).success
    ).toBe(false);
    expect(
      v.safeParse(schema("com.atproto.sync.subscribeRepos", "repoOp"), {
        action: "delete",
        path: "app.bsky.feed.post/3jzfcijpj2z2a",
        cid: null,
        prev: { $link: sampleCid("dag-cbor") }
      }).success
    ).toBe(true);
  });

  it("should compile space type declarations into descriptors", () => {
    // A space type declaration names a kind of permissioned space and the collections recommended for it. It describes no data, so like an XRPC endpoint it compiles to a descriptor, and a set of documents that includes one must still compile.
    const item: LexiconDoc = {
      lexicon: 1,
      id: "com.example.item",
      defs: {
        main: {
          type: "record",
          key: "tid",
          record: { type: "object", properties: {} }
        }
      }
    };
    const spaces = compileLexicons([box, item]);
    expect(spaces["com.example.box"]!.main).toStrictEqual({
      kind: "definition",
      type: "space",
      id: "com.example.box",
      description: "A shared box of items.",
      key: "any",
      title: "Box",
      "title:lang": { de: "Kiste", "pt-BR": "Caixa" },
      collections: ["com.example.item", "org.example.note"]
    });
    expect(spaces["com.example.item"]!.main!.kind).toBe("schema");
    // `space()` requires a `key`, as `@atproto/lex-document` 0.2.0 does, but `@atproto/lexicon` 0.7 only requires `collections` and documents were published against it, so a declaration without a key still compiles.
    expect(
      compileLexicon({
        lexicon: 1,
        id: "com.example.bare",
        defs: { main: { type: "space", collections: [] } }
      }).main
    ).toStrictEqual({
      kind: "definition",
      type: "space",
      id: "com.example.bare",
      collections: []
    });
  });

  it("should compile a permission set into a descriptor", () => {
    // A permission set bundles OAuth permissions under an NSID that apps request with `include:`. It describes no data, so like a space type it compiles to a descriptor holding its title and permissions, which an app or an authorization server reads to know what the set grants.
    const { main } = compileLexicon({
      lexicon: 1,
      id: "com.example.authX",
      defs: {
        main: {
          type: "permission-set",
          title: "X",
          permissions: [
            {
              type: "permission",
              resource: "repo",
              collection: ["com.example.thing"]
            }
          ]
        }
      }
    });
    expect(main).toStrictEqual({
      kind: "definition",
      type: "permission-set",
      id: "com.example.authX",
      title: "X",
      permissions: [
        {
          type: "permission",
          resource: "repo",
          collection: ["com.example.thing"]
        }
      ]
    });
    if (main?.kind !== "definition" || main.type !== "permission-set") {
      throw new Error("expected a permission set");
    }
    // The descriptor is typed, so a caller can read the permissions without casting.
    expectTypeOf(main.permissions).toEqualTypeOf<readonly LexPermission[]>();
    expectTypeOf(main.title).toEqualTypeOf<string | undefined>();
  });

  it("should compile a folder of lexicons that includes a permission set", () => {
    // Projects keep their records and the permission sets that grant access to them side by side and compile the whole folder at once. One permission set must not stop the records next to it from compiling.
    const thing: LexiconDoc = {
      lexicon: 1,
      id: "com.example.thing",
      defs: {
        main: {
          type: "record",
          key: "tid",
          record: {
            type: "object",
            required: ["name"],
            properties: { name: { type: "string" } }
          }
        }
      }
    };
    const folder = compileLexicons([thing, authManageBoxes]);
    const record = mainSchema(folder, "com.example.thing");
    expect(
      v.safeParse(record, { $type: "com.example.thing", name: "a" }).success
    ).toBe(true);
    expect(v.safeParse(record, { $type: "com.example.thing" }).success).toBe(
      false
    );
    expect(folder["com.example.authManageBoxes"]!.main).toStrictEqual({
      kind: "definition",
      type: "permission-set",
      id: "com.example.authManageBoxes",
      ...authManageBoxes.defs.main
    });
  });

  it.each(
    readPermissionSetFixtures().map((doc): [string, LexiconDoc] => [
      doc.id,
      doc
    ])
  )("should compile the published permission set %s", (nsid, doc) => {
    // Permission sets in the wild use `rpc`, `repo` and Spaces alpha `space` permissions with resource-specific fields. Every field has to survive compilation, or an app reading the descriptor would request less, or more, than the set declares.
    const { main } = compileLexicon(doc);
    const { type, ...declared } = doc.defs.main!;
    expect(type).toBe("permission-set");
    expect(main).toStrictEqual({
      kind: "definition",
      type: "permission-set",
      id: nsid,
      ...declared
    });
  });

  it("should validate space references", () => {
    // `space-ref` names a space, `at:space/{authority}/{type}/{key}`, never a record within one. A record URI belongs in an `at-uri` field, which accepts both.
    const { main } = compileLexicon(pointer);
    if (main?.kind !== "schema") {
      throw new Error("expected a schema");
    }
    const space = "at:space/did:example:bob/com.example.box/default";
    const record = `${space}/did:example:alice/com.example.item/3jzfcijpj2z2a`;
    expect(v.safeParse(main, { space, item: record }).success).toBe(true);
    expect(v.safeParse(main, { space, item: space }).success).toBe(true);
    expect(v.safeParse(main, { space: record }).success).toBe(false);
    expect(
      v.safeParse(main, {
        space: "at://did:example:bob/com.example.box/default"
      }).success
    ).toBe(false);
  });

  it("should fail lazily for unresolved references", () => {
    // A reference to a document outside the set is resolved when it is first validated, as documented. When nothing resolves it, validation fails with an issue naming the reference, and `v.safeParse()` returns that issue instead of throwing, because a validator that throws only on the inputs that reach one field passes every test that does not.
    const { main } = compileLexicon(readLexiconFixture("app.bsky.feed.post"));
    if (main?.kind !== "schema") {
      throw new Error("expected a schema");
    }
    expect(() => v.parse(main, samplePost)).toThrow(
      'Unresolved reference "app.bsky.richtext.facet" in Lexicon "app.bsky.feed.post"'
    );
    const result = v.safeParse(main, samplePost);
    expect(result.success).toBe(false);
    expect(result.issues?.map((issue) => issue.message)).toContain(
      'Unresolved reference "app.bsky.richtext.facet" in Lexicon "app.bsky.feed.post"'
    );
    // A record that does not reach the reference is unaffected.
    const { $type, text, createdAt } = samplePost;
    expect(v.safeParse(main, { $type, text, createdAt }).success).toBe(true);
  });

  it("should reject references to XRPC definitions", () => {
    // Queries, procedures and subscriptions describe endpoints, not data, so
    // nothing can reference them, whether locally or from another document.
    const local: LexiconDoc = {
      lexicon: 1,
      id: "com.example.local",
      defs: {
        main: { type: "query" },
        thing: {
          type: "object",
          properties: { ref: { type: "ref", ref: "#main" } }
        }
      }
    };
    expect(() => compileLexicon(local)).toThrow(
      'Reference "#main" in Lexicon "com.example.local", definition "thing", property "ref" names a query, which is not a schema'
    );
    const remote: LexiconDoc = {
      lexicon: 1,
      id: "com.example.remote",
      defs: {
        main: {
          type: "object",
          properties: { ref: { type: "ref", ref: "com.example.endpoint" } }
        }
      }
    };
    // Within the set this is known when the set is compiled.
    expect(() => compileLexicons([endpoint, remote])).toThrow(
      'Reference "com.example.endpoint" in Lexicon "com.example.remote", definition "main", property "ref" names a query, which is not a schema'
    );
    // Outside it, only when the reference is first validated: `resolve` can return any definition, and one that is not a schema fails validation with an issue.
    const { main } = compileLexicon(remote, {
      resolve: () => compileLexicon(endpoint).main!
    });
    if (main?.kind !== "schema") {
      throw new Error("expected a schema");
    }
    expect(v.safeParse(main, {}).success).toBe(true);
    expect(v.safeParse(main, { ref: {} }).issues?.[0]?.message).toBe(
      'Reference "com.example.endpoint" in Lexicon "com.example.remote" resolved to a query, which is not a schema'
    );
  });

  it("should refuse references into the set that cannot be resolved", () => {
    // A reference to a document of the set is checked when the set is compiled. It used to compile and then throw from `v.safeParse()`, on every call, for each input that reached the field.
    const doc: LexiconDoc = {
      lexicon: 1,
      id: "com.example.dangling",
      defs: {
        main: {
          type: "object",
          properties: {
            missingDef: { type: "ref", ref: "com.example.endpoint#missing" }
          }
        }
      }
    };
    expect(() => compileLexicons([endpoint, doc])).toThrow(
      'Unknown reference "com.example.endpoint#missing" in Lexicon "com.example.dangling", definition "main", property "missingDef"'
    );
    // A name every plain object inherits is not a definition either.
    expect(() =>
      compileLexicons([
        endpoint,
        {
          ...doc,
          defs: {
            main: {
              type: "object",
              properties: {
                inherited: { type: "ref", ref: "com.example.endpoint#toString" }
              }
            }
          }
        }
      ])
    ).toThrow(
      'Unknown reference "com.example.endpoint#toString" in Lexicon "com.example.dangling", definition "main", property "inherited"'
    );
  });

  it("should refuse a union member in the set that a union cannot hold", () => {
    // A union dispatches on `$type`, which only objects and records carry. A member in another document of the set that is a string used to compile and then throw from `v.safeParse()`.
    const text: LexiconDoc = {
      lexicon: 1,
      id: "com.example.text",
      defs: { main: { type: "string" } }
    };
    const holder: LexiconDoc = {
      lexicon: 1,
      id: "com.example.holder",
      defs: {
        main: {
          type: "object",
          properties: { u: { type: "union", refs: ["com.example.text"] } }
        }
      }
    };
    expect(() => compileLexicons([text, holder])).toThrow(
      'Union member "com.example.text" in Lexicon "com.example.holder", definition "main", property "u" names a string, but a union holds only objects and records'
    );
  });

  it("should fail validation, not throw, for a union member outside the set", () => {
    // A union whose member is outside the set and unresolved used to throw from `v.safeParse()` for every input that reached the union, whatever its `$type`. Now only data that claims the missing member fails, with an issue naming it, and the members that resolve keep working.
    const holder: LexiconDoc = {
      lexicon: 1,
      id: "com.example.holder",
      defs: {
        main: {
          type: "object",
          properties: {
            u: { type: "union", refs: ["#known", "com.example.gone"] }
          }
        },
        known: { type: "object", properties: {} }
      }
    };
    const main = mainSchema(compileLexicons([holder]), "com.example.holder");
    const missing = v.safeParse(main, { u: { $type: "com.example.gone" } });
    expect(missing.success).toBe(false);
    expect(missing.issues?.[0]?.message).toBe(
      'Unresolved reference "com.example.gone" in Lexicon "com.example.holder"'
    );
    expect(
      v.safeParse(main, { u: { $type: "com.example.holder#known" } }).success
    ).toBe(true);
    // The union is open, so a type it does not declare is still accepted.
    expect(
      v.safeParse(main, { u: { $type: "com.example.future" } }).success
    ).toBe(true);
    // A non-object where the reference is a plain `ref` fails with the same message, not a type error that hides it.
    const { main: plain } = compileLexicon({
      lexicon: 1,
      id: "com.example.plain",
      defs: {
        main: {
          type: "object",
          properties: { r: { type: "ref", ref: "com.example.gone#thing" } }
        }
      }
    });
    if (plain?.kind !== "schema") {
      throw new Error("expected a schema");
    }
    for (const r of [{}, "text", 1, { $type: "com.example.other" }]) {
      expect(v.safeParse(plain, { r }).issues?.[0]?.message).toBe(
        'Unresolved reference "com.example.gone#thing" in Lexicon "com.example.plain"'
      );
    }
  });

  it("should refuse two documents with the same id", () => {
    // The second document was dropped without a word, so whichever file happened to be read first decided what every record of that type had to satisfy.
    const first: LexiconDoc = {
      lexicon: 1,
      id: "com.example.twice",
      defs: { main: { type: "token" } }
    };
    expect(() => compileLexicons([first, endpoint, { ...first }])).toThrow(
      'Duplicate Lexicon "com.example.twice" in the set'
    );
  });

  it("should compile Lexicons imported from JSON without a cast", () => {
    // TypeScript widens every literal in a JSON module, so an imported document's `lexicon` is a `number` and every `type` a `string`. `LexiconDoc` stays strict for documents written by hand, so the compilers have to accept the widened shape, or every project that imports its Lexicon files has to cast them, which hides real mistakes too.
    expectTypeOf(postJson).not.toExtend<LexiconDoc>();
    const { main } = compileLexicon(postJson, { resolve: resolvePlaceholder });
    if (main?.kind !== "schema") {
      throw new Error("expected a schema");
    }
    expect(v.parse(main, samplePost)).toStrictEqual(samplePost);
    // References between imported documents resolve as they do for any other set.
    const set = compileLexicons([postJson, strongRefJson, facetJson], {
      resolve: resolvePlaceholder
    });
    const post = mainSchema(set, "app.bsky.feed.post");
    expect(v.parse(post, samplePost)).toStrictEqual(samplePost);
    expect(
      v.safeParse(post, {
        ...samplePost,
        reply: { ...samplePost.reply, root: { uri: "x", cid: "x" } }
      }).success
    ).toBe(false);
  });

  it("should name the malformed document in a set", () => {
    // A project compiles all of its Lexicons in one call, so an error that does not name the document leaves the reader to search every file.
    expect(() =>
      compileLexicons([
        endpoint,
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a document from `JSON.parse()` is typed `any`
        { lexicon: 1, id: "com.example.broken" } as LexiconDoc
      ])
    ).toThrow('Missing the "defs" object of Lexicon "com.example.broken"');
  });

  it("should check string lengths without encoding or segmenting short strings", () => {
    // Counting UTF-8 bytes and graphemes was most of the time spent validating real records, and most strings are far inside their limits. The compiled schema still enforces both limits exactly, which the post tests above check.
    const encode = vi.spyOn(TextEncoder.prototype, "encode");
    const segment = vi.spyOn(Intl.Segmenter.prototype, "segment");
    try {
      const post = schema("app.bsky.feed.post");
      expect(v.safeParse(post, samplePost).success).toBe(true);
      expect(encode).not.toHaveBeenCalled();
      expect(segment).not.toHaveBeenCalled();
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("should compile every Valibot function a Lexicon can need, in every object mode", () => {
    // The compiler calls Valibot through a table of the functions it can emit, so that a bundler keeps only those. A function missing from the table would fail only for the documents that need it, so the fixtures must reach every one, in each object mode, and compile.
    const docs = [...readLexiconFixtures(), ...syntheticLexicons];
    const callees = new Set<string>();
    const collect = (expr: Expr): void => {
      if (expr.kind === "call") {
        callees.add(expr.callee);
        expr.args.forEach(collect);
      } else if (expr.kind === "array") {
        expr.items.forEach(collect);
      } else if (expr.kind === "object") {
        for (const [, item] of expr.entries) {
          collect(item);
        }
      }
    };
    for (const objectMode of ["loose", "strip", "strict"] as const) {
      for (const doc of docs) {
        for (const { expr } of buildLexicon(doc, { objectMode }).defs) {
          collect(expr);
        }
      }
      expect(() =>
        compileLexicons(docs, { objectMode, resolve: resolvePlaceholder })
      ).not.toThrow();
    }
    expect(
      [...callees].filter((callee) => callee.startsWith("v.")).toSorted()
    ).toStrictEqual([
      "v.array",
      "v.boolean",
      "v.description",
      "v.integer",
      "v.literal",
      "v.looseObject",
      "v.maxBytes",
      "v.maxGraphemes",
      "v.maxLength",
      "v.maxValue",
      "v.minBytes",
      "v.minGraphemes",
      "v.minLength",
      "v.minValue",
      "v.nullable",
      "v.nullish",
      "v.number",
      "v.object",
      "v.optional",
      "v.picklist",
      "v.pipe",
      "v.strictObject",
      "v.string"
    ]);
  });

  it("should respect the object mode", () => {
    const { main } = compileLexicon(
      readLexiconFixture("app.bsky.graph.follow"),
      {
        objectMode: "strict"
      }
    );
    if (main?.kind !== "schema") {
      throw new Error("expected a schema");
    }
    expect(
      v.safeParse(main, {
        $type: "app.bsky.graph.follow",
        subject: "did:plc:ewvi7nxzyoun6zhxrhs64oiz",
        createdAt: "2024-01-15T12:30:00.000Z",
        extra: true
      }).success
    ).toBe(false);
  });
});
