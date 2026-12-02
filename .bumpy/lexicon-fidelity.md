---
"@saeris/valicon": minor
---

Keep the `default` and `description` that `compileLexicon()`, `fromLexicon()` and `toLexicon()` used to drop, and require a `key` on space definitions.

- A `default` on a required property, such as `codeCount` in `com.atproto.server.createInviteCodes`, or on a named string, integer or boolean definition, such as `mode` and `status` in `community.lexicon.calendar.event`, was lost, because Valicon only kept defaults in `v.optional()`. It is now recorded with the new `defaultValue()` action, a metadata action like `knownValues()` that validates nothing and does not fill in a missing value, and `toLexicon()` emits it.
- The description of a record's object (`record.description`), as in `community.lexicon.media.book.edition`, was lost, and when a record described only its object it moved to the record. It is now kept in the new `objectDescription` option of `record()`.
- **Breaking:** `SpaceConfig.key` is now required, so `space()` needs a `key`, as `@atproto/lex-document` 0.2.0 requires. `toLexicon()` throws on a space definition without one, unless `errorMode` says otherwise. `@atproto/lexicon` 0.7 treats `key` as optional, so `compileLexicon()` and `fromLexicon()` still read a document without one, and `SpaceDefinition.key` stays optional for such compiled definitions; a module generated from one no longer type-checks until a `key` is added.
