import type { LexiconDoc } from "../../types/lexicon.js";

/**
 * Hand-written documents that use the Lexicon features the published
 * fixtures happen not to: string and integer enums and constants, byte and
 * grapheme minimums, nullable required fields, open unions without variants,
 * top-level primitive definitions, and XRPC endpoints with every optional
 * part left out or filled in.
 */
export const kitchenSink: LexiconDoc = {
  lexicon: 1,
  id: "com.example.kitchenSink",
  description: "Every Lexicon feature the published fixtures do not use.",
  defs: {
    main: {
      type: "record",
      key: "any",
      record: {
        type: "object",
        required: ["status", "when"],
        nullable: ["note", "when"],
        properties: {
          status: { type: "string", enum: ["draft", "published"] },
          note: { type: "string" },
          kind: { type: "string", const: "note" },
          title: {
            type: "string",
            minLength: 1,
            maxLength: 100,
            minGraphemes: 1,
            maxGraphemes: 50
          },
          "content-type": { type: "string" },
          priority: { type: "integer", enum: [1, 2, 3] },
          version: { type: "integer", const: 1 },
          when: { type: "string", format: "datetime" },
          cover: { type: "blob" },
          payload: { type: "bytes" },
          embed: { type: "union", refs: [] },
          tags: { type: "array", items: { type: "string" }, minLength: 1 }
        }
      }
    },
    history: {
      type: "array",
      items: { type: "ref", ref: "#entry" },
      maxLength: 10
    },
    entry: {
      type: "object",
      properties: { at: { type: "string", format: "datetime" } }
    },
    photo: { type: "blob", accept: ["image/*"], maxSize: 1000 },
    enabled: { type: "boolean" },
    signature: { type: "bytes", minLength: 1, maxLength: 64 },
    link: { type: "cid-link" },
    count: { type: "integer", minimum: 0, maximum: 10 },
    label: { type: "string", description: "A free-form label." },
    anything: { type: "unknown" }
  }
};

export const ping: LexiconDoc = {
  lexicon: 1,
  id: "com.example.ping",
  defs: {
    main: { type: "procedure", description: "Checks that the service is up." }
  }
};

export const count: LexiconDoc = {
  lexicon: 1,
  id: "com.example.count",
  defs: {
    main: {
      type: "query",
      parameters: {
        type: "params",
        required: ["q"],
        properties: {
          q: { type: "string" },
          limit: { type: "integer", default: 10 },
          tags: { type: "array", items: { type: "string" } },
          verbose: { type: "boolean", default: false }
        }
      },
      errors: [{ name: "TooMany" }]
    }
  }
};

export const upload: LexiconDoc = {
  lexicon: 1,
  id: "com.example.upload",
  defs: {
    main: {
      type: "procedure",
      input: { encoding: "*/*", description: "The raw file." },
      output: {
        encoding: "application/json",
        description: "The stored file.",
        schema: { type: "ref", ref: "#result" }
      }
    },
    result: {
      type: "object",
      required: ["cid"],
      properties: { cid: { type: "string", format: "cid" } }
    }
  }
};

export const events: LexiconDoc = {
  lexicon: 1,
  id: "com.example.events",
  defs: {
    main: {
      type: "subscription",
      parameters: {
        type: "params",
        properties: { cursor: { type: "integer" } }
      },
      errors: [{ name: "FutureCursor", description: "The cursor is ahead." }]
    }
  }
};

export const feed: LexiconDoc = {
  lexicon: 1,
  id: "com.example.feed",
  defs: {
    main: {
      type: "subscription",
      message: {
        description: "A feed event.",
        schema: { type: "union", refs: ["#post"] }
      }
    },
    post: {
      type: "object",
      properties: { text: { type: "string" } }
    }
  }
};

/**
 * A space type declaration from the atproto Spaces alpha, with every optional field filled in. Its collections may come from any namespace.
 */
export const box: LexiconDoc = {
  lexicon: 1,
  id: "com.example.box",
  defs: {
    main: {
      type: "space",
      description: "A shared box of items.",
      key: "any",
      title: "Box",
      "title:lang": { de: "Kiste", "pt-BR": "Caixa" },
      collections: ["com.example.item", "org.example.note"]
    }
  }
};

/**
 * An object pointing at a space and at a record, which the Spaces alpha may address with a space URI.
 */
export const pointer: LexiconDoc = {
  lexicon: 1,
  id: "com.example.pointer",
  defs: {
    main: {
      type: "object",
      required: ["space"],
      properties: {
        space: { type: "string", format: "space-ref" },
        item: { type: "string", format: "at-uri" }
      }
    }
  }
};

/**
 * An OAuth permission set with every optional field filled in. Like a real one that grants a group account its calendars, it pairs a `repo` permission with a `space` permission from the Spaces alpha, and adds an `rpc` permission that inherits its audience.
 */
export const authManageBoxes: LexiconDoc = {
  lexicon: 1,
  id: "com.example.authManageBoxes",
  defs: {
    main: {
      type: "permission-set",
      description: "For sessions on the account that owns the boxes.",
      title: "Manage boxes",
      "title:lang": { de: "Kisten verwalten" },
      detail: "Create and edit the account's boxes and the items in them.",
      "detail:lang": { de: "Kisten und ihren Inhalt anlegen und bearbeiten." },
      permissions: [
        {
          type: "permission",
          resource: "repo",
          collection: ["com.example.item"]
        },
        {
          type: "permission",
          resource: "space",
          spaceType: "com.example.box",
          authority: "self",
          collection: ["com.example.item"],
          action: ["read", "create", "update", "delete"],
          manage: ["update"]
        },
        {
          type: "permission",
          resource: "rpc",
          lxm: ["com.example.getBox"],
          inheritAud: true
        }
      ]
    }
  }
};

/**
 * A record with defaults that Valibot has no `v.optional()` wrapper to hold, as in `com.atproto.server.createInviteCodes` and lexicon.community's calendar Lexicons: on required properties, one of them nullable, and on named primitive definitions that a property references. Its object also has a description of its own, apart from the record's, as lexicon.community's book Lexicons do.
 */
export const invite: LexiconDoc = {
  lexicon: 1,
  id: "com.example.invite",
  defs: {
    main: {
      type: "record",
      description: "An invitation to an event.",
      key: "tid",
      record: {
        type: "object",
        description: "Who is invited, and how many seats they hold.",
        required: ["status", "seats", "plusOne", "note", "mode"],
        nullable: ["note"],
        properties: {
          status: {
            type: "string",
            default: "pending",
            knownValues: ["pending", "accepted", "declined"]
          },
          seats: { type: "integer", minimum: 1, default: 1 },
          plusOne: { type: "boolean", default: false },
          note: { type: "string", default: "" },
          mode: { type: "ref", ref: "#mode" },
          capacity: { type: "ref", ref: "#capacity" }
        }
      }
    },
    mode: {
      type: "string",
      description: "How guests attend.",
      default: "inperson",
      knownValues: ["hybrid", "inperson", "virtual"]
    },
    capacity: { type: "integer", minimum: 0, default: 100 },
    listed: { type: "boolean", default: true }
  }
};

/**
 * A record that describes only its object, so the description has to stay there rather than move to the record.
 */
export const note: LexiconDoc = {
  lexicon: 1,
  id: "com.example.note",
  defs: {
    main: {
      type: "record",
      key: "tid",
      record: {
        type: "object",
        description: "A short note.",
        properties: { text: { type: "string" } }
      }
    }
  }
};

export const syntheticLexicons: LexiconDoc[] = [
  kitchenSink,
  ping,
  count,
  upload,
  events,
  feed,
  box,
  pointer,
  authManageBoxes,
  invite,
  note
];
