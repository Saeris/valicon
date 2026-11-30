---
"@saeris/valicon": patch
---

Internal cleanup for the `@saeris/configs` 1.7 lint rules, with no behaviour change: helpers are declared before use, sorting and reversing use `toSorted()` and `toReversed()`, and a few local bindings are renamed. The public API and the published type declarations are unchanged.
