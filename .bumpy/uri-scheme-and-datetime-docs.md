---
"@saeris/valicon": patch
---

Validate URI schemes as RFC 3986 defines them, and correct what the `datetime()` documentation says it rejects.

- `uri()` checked the scheme with `\w+`, so it rejected real schemes with `+`, `-` or `.` in them, such as `web+ap:`, `git+https:`, `content-type:` and `microsoft.windows.camera:`, and accepted `_` and a leading digit, as in `a_b:c` and `1abc:x`, which no scheme can have. A scheme is now a letter followed by letters, digits, `+`, `-` and `.`, the same rule as `@atproto/syntax` and `@atproto/lexicon`. `URI_REGEX` changes to match.
- `datetime()` said it parses the value to reject impossible dates such as a 13th month. The grammar already rejects a 13th month, and parsing does not reject a day past the end of its month: `2024-02-30T00:00:00Z` is accepted, as it is by `@atproto/syntax` and `@atproto/lexicon`. The check is unchanged. The documentation now lists what parsing does reject: a day `00`, a leap second, and an offset that moves the instant outside the years `0000` to `9999`.
