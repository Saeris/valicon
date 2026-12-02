---
"@saeris/valicon": minor
---

Accept Lexicons imported from JSON without a cast, reject malformed documents with an error that names them, and escape every definition name a module cannot declare.

- `compileLexicon()`, `compileLexicons()` and `fromLexicon()` now accept a `LexiconJsonDoc` as well as a `LexiconDoc`. TypeScript widens every literal in a JSON module, so an imported document's `lexicon` was typed `number` and each definition's `type` `string`, and passing it needed `as unknown as LexiconDoc`. `LexiconDoc` and the other Lexicon types stay as strict as before, so type the documents you write by hand as `LexiconDoc` to keep them checked.
- A document whose `lexicon` is not `1`, or that has no `id`, used to compile silently, and one without a `defs` object, or with a `ref` that is not a string, failed with a `TypeError` from deep inside Valicon. Each now throws an error that names the document and the problem, such as `Unsupported Lexicon version 2 in Lexicon "com.example.v2"`, and the errors for an unknown definition type, property type or string format name the document too.
- `fromLexicon()` escaped JavaScript's reserved words but not the names reserved in strict mode code, so a definition named `public`, `private`, `protected`, `package`, `interface`, `implements`, `await`, `arguments` or `eval` generated `export const public = ...`, which does not parse as a module. These are now escaped like the others (`_public`), and references to them from other definitions and other documents use the escaped name.
