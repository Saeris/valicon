---
"@saeris/valicon": minor
---

Support the atproto Spaces alpha. `compileLexicon()`, `compileLexicons()` and `fromLexicon()` accept `space` definitions, which compile to a `space()` descriptor that `toLexicon()` turns back into a Lexicon `space` definition, and the `space-ref` string format, which maps to a new `spaceRef()` action. `parseAtUri()` returns `spaceType`, `skey` and `authorDid` for space URIs, `SPACE_URI_REGEX` and `RAW_CID_REGEX` are exported, and the Valimock integration mocks space refs with `mockSpaceRef()`. As in the alpha's `@atproto/lexicon`, a space's `key` is optional.

**`atUri()` now accepts more than before.** Like `format: "at-uri"` in the alpha's own packages, it accepts space URIs, `at:space/AUTHORITY/SPACE-TYPE/SKEY[/AUTHOR/COLLECTION/RKEY]`, as well as `at://` URIs, so a field that only expects `at://` URIs will accept these too. Results for `at://` URIs from `atUri()` and `parseAtUri()` are unchanged.

Fix `blob()` accepting a `ref` with the dag-cbor codec (`bafyrei...`): a blob ref is a raw CID (`bafkrei...`), as atproto's own blob validation requires, and blob mocks now use the raw codec. Fix unions accepting `{ $type: undefined }`, mocked union members losing their `$type` about half the time, and an open union blaming `$type` instead of the missing field when a known variant is incomplete.
