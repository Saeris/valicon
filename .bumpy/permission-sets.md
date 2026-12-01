---
"@saeris/valicon": minor
---

Support Lexicon `permission-set` definitions, atproto's bundles of OAuth permissions. `compileLexicon()`, `compileLexicons()` and `fromLexicon()` no longer throw on a document whose `main` is a permission set: it compiles to a `permissionSet()` descriptor holding its `title`, `detail`, their translations and its `permissions`, which `toLexicon()` turns back into a Lexicon `permission-set` definition. `LexiconDoc` accepts permission sets through the new `LexPermissionSet` and `LexPermission` types. As in `@atproto/lexicon`, each permission's resource-specific parameters (`collection`, `action`, `lxm`, `aud`, `inheritAud`, and the Spaces alpha's `spaceType`, `authority`, `skey` and `manage`) are passed through as written rather than checked.
