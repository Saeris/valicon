# Changelog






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
