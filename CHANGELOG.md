# Changelog










## 0.8.0
<sub>2026-12-22</sub>

- [#27](https://github.com/Saeris/valicon/pull/27)  *(minor)* Thanks [@Saeris](https://github.com/Saeris)!
  **Breaking:** `toLexicon()` now refuses a `record()` or `space()` whose `key` is a scheme `@atproto/lex-document` 0.2.2 rejects. A scheme is `tid`, `nsid`, `any`, or `literal:` followed by a valid record key (1 to 512 letters, digits and `.-_:~`, other than `.` and `..`). A value such as `literal:..` or `literal:a b` satisfies the TypeScript type and used to be written, and an unknown scheme on a record compiled from a document used to be dropped without a word. With `errorMode: "warn"` or `"ignore"` the definition is written without its key. A record with no `key` at all is still written as before.
- [#28](https://github.com/Saeris/valicon/pull/28)  *(patch)* Thanks [@Saeris](https://github.com/Saeris)!
  Speed up `atUri()` and `parseAtUri()` by another 12 to 16% on valid input, with the same verdicts and parts as before. The parts of an AT URI are now cut out one at a time and checked as they are found, instead of being collected in an array first.

## 0.7.0
<sub>2026-12-19</sub>

- [#24](https://github.com/Saeris/valicon/pull/24)  *(minor)* Thanks [@Saeris](https://github.com/Saeris)!
  Bring the Spaces support up to the atproto Spaces public beta, checked against `bluesky-social/atproto` at c359beb with `@atproto/syntax` 0.8.0, `@atproto/lexicon` 0.7.25, `@atproto/lex-document` 0.2.2, `@atproto/lex-schema` 0.4.2 and `@atproto/oauth-scopes` 0.6.0.

  - **Breaking:** `toLexicon()` now refuses a `space()` whose `title` is longer than 64 bytes of UTF-8, or whose `collections` hold anything that is not an NSID, including the `*` wildcard, which the Spaces proposal forbids there. It used to emit these, and `@atproto/lex-document` rejects the document it wrote. With `errorMode: "warn"` or `"ignore"` it still writes the declaration, as it does for every other error. `compileLexicon()` and `fromLexicon()` still read such a document, as they read one without a `key`.
  - No string validates differently and no exported type changes. `atUri()`, `spaceRef()` and `parseAtUri()` already gave the beta's verdicts: across 132,760 generated candidates (71,766 of them `at:space/` URIs) they agreed with `isAtUriString` and `isSpaceRefString` of `@atproto/syntax` 0.8.0, the `at-uri` and `space-ref` validators of `@atproto/lexicon` 0.7.25 and `isStringFormat()` of `@atproto/lex-schema` 0.4.2, and `parseAtUri()` returned the same parts as `parseAtUriString()`. A space ref may still end in a `#/...` fragment, as the reference allows.
  - The README, the JSDoc and the comments now describe the beta instead of the alpha, and the README links the Spaces spec page on atproto.com and the beta's Spaces proposal instead of a field guide chapter written before the beta.

## 0.6.0
<sub>2026-12-19</sub>

- [#16](https://github.com/Saeris/valicon/pull/16)  *(minor)* Thanks [@Saeris](https://github.com/Saeris)!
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
- [#17](https://github.com/Saeris/valicon/pull/17)  *(patch)* Thanks [@Saeris](https://github.com/Saeris)!
  Validate the length limits of compiled Lexicon strings without counting bytes or graphemes when the string's length already decides them, with no change in behaviour.

  Lexicon `maxLength`, `minLength`, `maxGraphemes` and `minGraphemes` compile to Valibot's `maxBytes()`, `minBytes()`, `maxGraphemes()` and `minGraphemes()`, which encode every string to count its UTF-8 bytes or segment it to count its graphemes; together that was most of the time spent validating real records. A string of UTF-16 length `n` has between `n` and `3n` bytes and at most `n` graphemes, so `compileLexicon()` and `compileLexicons()` now use versions of these actions that accept a string those bounds already place within its limit, and pass every other string to Valibot's own action. Results and issues are exactly Valibot's, and the actions keep Valibot's `type`, `requirement`, `expects` and `reference`, so `toLexicon()`, Valimock and anything else that reads them sees no difference. Validating the records of 66 published Lexicons takes about a third of the time it did. Modules generated by `fromLexicon()` are unchanged and still use Valibot's actions.
- [#18](https://github.com/Saeris/valicon/pull/18)  *(patch)* Thanks [@Saeris](https://github.com/Saeris)!
  Keep only the Valibot functions `compileLexicons()` can use in a consumer's bundle, with no change in behaviour.

  `compileLexicon()` looked Valibot functions up by name in `import * as v from "valibot"`, so a bundler could not tell which ones it used and kept all of Valibot in any bundle that used `compileLexicon()` or `compileLexicons()`. It now calls them through a table of exactly the 23 functions a Lexicon can need, imported by name. A bundle that uses `compileLexicons()` alone went from 105,719 to 32,691 bytes minified (21,531 to 8,873 gzipped), of which Valibot went from 85,064 to 12,014. Every internal import now also names the file that defines what it imports, instead of an index file, and a lint rule keeps it that way; the package's entry points and its build are unchanged.
- [#19](https://github.com/Saeris/valicon/pull/19)  *(patch)* Thanks [@Saeris](https://github.com/Saeris)!
  Mark every call in a `fromLexicon()` module with `/* @__PURE__ */`, so a bundler can drop the schemas a consumer does not import. Without the annotations, esbuild kept every definition of every generated module that was imported at all, because it does not act on the `@__NO_SIDE_EFFECTS__` markers on Valibot's and Valicon's functions, and Rolldown kept most of them too. No bundler can see those markers when `valibot` is external. Importing the `main` schemas of `app.bsky.feed.post`, `app.bsky.actor.profile` and `app.bsky.feed.like` (21 generated modules) now bundles to 22,938 bytes minified with esbuild instead of 65,911, and to 29,277 with Rolldown instead of 68,615. The annotations count towards the line width, so generated modules break lines in different places; the schemas themselves are unchanged.
- [#20](https://github.com/Saeris/valicon/pull/20)  *(patch)* Thanks [@Saeris](https://github.com/Saeris)!
  Validate URI schemes as RFC 3986 defines them, and correct what the `datetime()` documentation says it rejects.

  - `uri()` checked the scheme with `\w+`, so it rejected real schemes with `+`, `-` or `.` in them, such as `web+ap:`, `git+https:`, `content-type:` and `microsoft.windows.camera:`, and accepted `_` and a leading digit, as in `a_b:c` and `1abc:x`, which no scheme can have. A scheme is now a letter followed by letters, digits, `+`, `-` and `.`, the same rule as `@atproto/syntax` and `@atproto/lexicon`. `URI_REGEX` changes to match.
  - `datetime()` said it parses the value to reject impossible dates such as a 13th month. The grammar already rejects a 13th month, and parsing does not reject a day past the end of its month: `2024-02-30T00:00:00Z` is accepted, as it is by `@atproto/syntax` and `@atproto/lexicon`. The check is unchanged. The documentation now lists what parsing does reject: a day `00`, a leap second, and an offset that moves the instant outside the years `0000` to `9999`.
- [#21](https://github.com/Saeris/valicon/pull/21)  *(patch)* Thanks [@Saeris](https://github.com/Saeris)!
  Speed up the `atUri()` and `datetime()` checks, with the same verdicts as before. Through `v.is(v.pipe(v.string(), action()))` on Node 26, a valid AT URI takes about 608 ns instead of 909, and a valid datetime about 142 ns instead of 377.

  - `parseAtUri()`, which `atUri()` and `spaceRef()` use, splits the URI at its separators instead of matching a regex with named groups, and no longer scans the whole URI for characters AT URIs do not allow, because each part is already checked against a narrower set. It returns the same parts as before.
  - `datetime()` checks a day `00` and a leap second by their position instead of parsing every value with `Date`, and only parses the years 0000 and 9999, the only ones an offset can move out of range.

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
