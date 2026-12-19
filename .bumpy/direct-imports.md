---
"@saeris/valicon": patch
---

Keep only the Valibot functions `compileLexicons()` can use in a consumer's bundle, with no change in behaviour.

`compileLexicon()` looked Valibot functions up by name in `import * as v from "valibot"`, so a bundler could not tell which ones it used and kept all of Valibot in any bundle that used `compileLexicon()` or `compileLexicons()`. It now calls them through a table of exactly the 23 functions a Lexicon can need, imported by name. A bundle that uses `compileLexicons()` alone went from 105,719 to 32,691 bytes minified (21,531 to 8,873 gzipped), of which Valibot went from 85,064 to 12,014. Every internal import now also names the file that defines what it imports, instead of an index file, and a lint rule keeps it that way; the package's entry points and its build are unchanged.
