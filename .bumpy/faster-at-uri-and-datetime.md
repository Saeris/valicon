---
"@saeris/valicon": patch
---

Speed up the `atUri()` and `datetime()` checks, with the same verdicts as before. Through `v.is(v.pipe(v.string(), action()))` on Node 26, a valid AT URI takes about 608 ns instead of 909, and a valid datetime about 142 ns instead of 377.

- `parseAtUri()`, which `atUri()` and `spaceRef()` use, splits the URI at its separators instead of matching a regex with named groups, and no longer scans the whole URI for characters AT URIs do not allow, because each part is already checked against a narrower set. It returns the same parts as before.
- `datetime()` checks a day `00` and a leap second by their position instead of parsing every value with `Date`, and only parses the years 0000 and 9999, the only ones an offset can move out of range.
