---
"@saeris/valicon": minor
---

Bring the Spaces support up to the atproto Spaces public beta, checked against `bluesky-social/atproto` at c359beb with `@atproto/syntax` 0.8.0, `@atproto/lexicon` 0.7.25, `@atproto/lex-document` 0.2.2, `@atproto/lex-schema` 0.4.2 and `@atproto/oauth-scopes` 0.6.0.

- **Breaking:** `toLexicon()` now refuses a `space()` whose `title` is longer than 64 bytes of UTF-8, or whose `collections` hold anything that is not an NSID, including the `*` wildcard, which the Spaces proposal forbids there. It used to emit these, and `@atproto/lex-document` rejects the document it wrote. With `errorMode: "warn"` or `"ignore"` it still writes the declaration, as it does for every other error. `compileLexicon()` and `fromLexicon()` still read such a document, as they read one without a `key`.
- No string validates differently and no exported type changes. `atUri()`, `spaceRef()` and `parseAtUri()` already gave the beta's verdicts: across 132,760 generated candidates (71,766 of them `at:space/` URIs) they agreed with `isAtUriString` and `isSpaceRefString` of `@atproto/syntax` 0.8.0, the `at-uri` and `space-ref` validators of `@atproto/lexicon` 0.7.25 and `isStringFormat()` of `@atproto/lex-schema` 0.4.2, and `parseAtUri()` returned the same parts as `parseAtUriString()`. A space ref may still end in a `#/...` fragment, as the reference allows.
- The README, the JSDoc and the comments now describe the beta instead of the alpha, and the README links the Spaces spec page on atproto.com and the beta's Spaces proposal instead of a field guide chapter written before the beta.
