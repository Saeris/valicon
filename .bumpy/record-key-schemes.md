---
"@saeris/valicon": minor
---

**Breaking:** `toLexicon()` now refuses a `record()` or `space()` whose `key` is a scheme `@atproto/lex-document` 0.2.2 rejects. A scheme is `tid`, `nsid`, `any`, or `literal:` followed by a valid record key (1 to 512 letters, digits and `.-_:~`, other than `.` and `..`). A value such as `literal:..` or `literal:a b` satisfies the TypeScript type and used to be written, and an unknown scheme on a record compiled from a document used to be dropped without a word. With `errorMode: "warn"` or `"ignore"` the definition is written without its key. A record with no `key` at all is still written as before.
