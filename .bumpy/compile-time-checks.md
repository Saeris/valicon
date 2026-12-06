---
"@saeris/valicon": minor
---

Refuse Lexicons that cannot work when they are compiled, instead of compiling them and failing, or throwing, on the first input that reaches the broken field.

- **Breaking:** these inputs used to compile and now throw from `compileLexicons()`, and those within one document from `compileLexicon()` and `fromLexicon()` too, with an error that names the document, the definition and the problem:
  - a reference to a definition that the document, or another document of the set, does not have, including a name every object inherits such as `#toString`, which used to fail as a definition of type "undefined";
  - a union member that is not an object or a record, such as a string definition, which used to make `v.safeParse()` throw for every input that reached the union;
  - a reference to a query, procedure, subscription, space or permission set, which within the set used to throw from `v.safeParse()` instead;
  - two documents in the set with the same id, of which the second used to be dropped without a word;
  - a document whose id is not an NSID, such as `constructor`, which as a name every object inherits used not to be compiled at all;
  - a `required` or `nullable` entry that names no property, which left the property it meant optional, or not nullable;
  - a string or integer field with both `enum` and `const`, of which the `const` was ignored;
  - a `default` that the field's own `enum` or `const` does not allow, which made every record that left the field out invalid.
- A reference to a document outside the set is still resolved when it is first validated, as documented. When nothing resolves it, or `resolve` returns a definition that is not a schema, `v.safeParse()` now returns an issue that names the reference, such as `Unresolved reference "com.example.other" in Lexicon "com.example.post"`, instead of throwing, and a union holding such a member still accepts its other members. `v.parse()` throws a `ValiError` with the same message.
- `buildLexicon()` takes the other documents of a set as an optional third argument, typed `LexiconSet`, to check references into them.
