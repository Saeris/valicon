# Changelog







## 0.5.0
<sub>2026-12-02</sub>

- [#13](https://github.com/Saeris/valicon/pull/13)  *(minor)* Thanks [@Saeris](https://github.com/Saeris)!
  Keep the `default` and `description` that `compileLexicon()`, `fromLexicon()` and `toLexicon()` used to drop, and require a `key` on space definitions.

  - A `default` on a required property, such as `codeCount` in `com.atproto.server.createInviteCodes`, or on a named string, integer or boolean definition, such as `mode` and `status` in `community.lexicon.calendar.event`, was lost, because Valicon only kept defaults in `v.optional()`. It is now recorded with the new `defaultValue()` action, a metadata action like `knownValues()` that validates nothing and does not fill in a missing value, and `toLexicon()` emits it.
  - The description of a record's object (`record.description`), as in `community.lexicon.media.book.edition`, was lost, and when a record described only its object it moved to the record. It is now kept in the new `objectDescription` option of `record()`.
  - **Breaking:** `SpaceConfig.key` is now required, so `space()` needs a `key`, as `@atproto/lex-document` 0.2.0 requires. `toLexicon()` throws on a space definition without one, unless `errorMode` says otherwise. `@atproto/lexicon` 0.7 treats `key` as optional, so `compileLexicon()` and `fromLexicon()` still read a document without one, and `SpaceDefinition.key` stays optional for such compiled definitions; a module generated from one no longer type-checks until a `key` is added.
-  *(minor)*
  Accept Lexicons imported from JSON without a cast, reject malformed documents with an error that names them, and escape every definition name a module cannot declare.

  - `compileLexicon()`, `compileLexicons()` and `fromLexicon()` now accept a `LexiconJsonDoc` as well as a `LexiconDoc`. TypeScript widens every literal in a JSON module, so an imported document's `lexicon` was typed `number` and each definition's `type` `string`, and passing it needed `as unknown as LexiconDoc`. `LexiconDoc` and the other Lexicon types stay as strict as before, so type the documents you write by hand as `LexiconDoc` to keep them checked.
  - A document whose `lexicon` is not `1`, or that has no `id`, used to compile silently, and one without a `defs` object, or with a `ref` that is not a string, failed with a `TypeError` from deep inside Valicon. Each now throws an error that names the document and the problem, such as `Unsupported Lexicon version 2 in Lexicon "com.example.v2"`, and the errors for an unknown definition type, property type or string format name the document too.
  - `fromLexicon()` escaped JavaScript's reserved words but not the names reserved in strict mode code, so a definition named `public`, `private`, `protected`, `package`, `interface`, `implements`, `await`, `arguments` or `eval` generated `export const public = ...`, which does not parse as a module. These are now escaped like the others (`_public`), and references to them from other definitions and other documents use the escaped name.

## 0.4.0
<sub>2026-12-01</sub>

- [#11](https://github.com/Saeris/valicon/pull/11)  *(minor)* Thanks [@Saeris](https://github.com/Saeris)!
  Support Lexicon `permission-set` definitions, atproto's bundles of OAuth permissions. `compileLexicon()`, `compileLexicons()` and `fromLexicon()` no longer throw on a document whose `main` is a permission set: it compiles to a `permissionSet()` descriptor holding its `title`, `detail`, their translations and its `permissions`, which `toLexicon()` turns back into a Lexicon `permission-set` definition. `LexiconDoc` accepts permission sets through the new `LexPermissionSet` and `LexPermission` types. As in `@atproto/lexicon`, each permission's resource-specific parameters (`collection`, `action`, `lxm`, `aud`, `inheritAud`, and the Spaces alpha's `spaceType`, `authority`, `skey` and `manage`) are passed through as written rather than checked.

## 0.3.1
<sub>2026-11-30</sub>

- [#9](https://github.com/Saeris/valicon/pull/9)  *(patch)* Thanks [@Saeris](https://github.com/Saeris)!
  Internal cleanup for the `@saeris/configs` 1.7 lint rules, with no behaviour change: helpers are declared before use, sorting and reversing use `toSorted()` and `toReversed()`, and a few local bindings are renamed. The public API and the published type declarations are unchanged.

## 0.3.0
<sub>2026-11-30</sub>

- [#7](https://github.com/Saeris/valicon/pull/7)  *(minor)* Thanks [@Saeris](https://github.com/Saeris)!
  Support the atproto Spaces alpha. `compileLexicon()`, `compileLexicons()` and `fromLexicon()` accept `space` definitions, which compile to a `space()` descriptor that `toLexicon()` turns back into a Lexicon `space` definition, and the `space-ref` string format, which maps to a new `spaceRef()` action. `parseAtUri()` returns `spaceType`, `skey` and `authorDid` for space URIs, `SPACE_URI_REGEX` and `RAW_CID_REGEX` are exported, and the Valimock integration mocks space refs with `mockSpaceRef()`. As in the alpha's `@atproto/lexicon`, a space's `key` is optional.

  **`atUri()` now accepts more than before.** Like `format: "at-uri"` in the alpha's own packages, it accepts space URIs, `at:space/AUTHORITY/SPACE-TYPE/SKEY[/AUTHOR/COLLECTION/RKEY]`, as well as `at://` URIs, so a field that only expects `at://` URIs will accept these too. Results for `at://` URIs from `atUri()` and `parseAtUri()` are unchanged.

  Fix `blob()` accepting a `ref` with the dag-cbor codec (`bafyrei...`): a blob ref is a raw CID (`bafkrei...`), as atproto's own blob validation requires, and blob mocks now use the raw codec. Fix unions accepting `{ $type: undefined }`, mocked union members losing their `$type` about half the time, and an open union blaming `$type` instead of the missing field when a known variant is incomplete.

## 0.2.1
<sub>2026-11-05</sub>

- [#5](https://github.com/Saeris/valicon/pull/5)  *(patch)* Thanks [@Saeris](https://github.com/Saeris)!
  Keep `bytes` mocks within Valimock's string bound. A Lexicon `maxLength` such as the 2 MB limit on `com.atproto.sync.subscribeRepos#commit` no longer produces megabytes of base64 that Valimock rejects and regenerates until its retry budget runs out, which made mocking that definition take over a second. A `minLength` larger than the bound now widens it instead of being reported as unsatisfiable.

## 0.2.0
<sub>2026-11-04</sub>

- [#3](https://github.com/Saeris/valicon/pull/3)  *(minor)* Thanks [@Saeris](https://github.com/Saeris)!
  Rebuild the `@saeris/valicon/valimock` entry on Valimock 1.7: `lexiconMocks` is now a set of Valimock options (`stringActions`, `stringFormats` and a `lazy` custom mock) to spread into `new Valimock()`, and the `stringActions` and `stringFormats` tables are exported separately. Valimock 1.7.1 or newer is required.

## 0.1.0
<sub>2026-11-04</sub>

- [#1](https://github.com/Saeris/valicon/pull/1)  *(minor)* Thanks [@Saeris](https://github.com/Saeris)!
  Initial release: Lexicon format actions, Lexicon-only schemas, XRPC definitions, toLexicon, fromLexicon, compileLexicon, and the @saeris/valicon/valimock mocks.
