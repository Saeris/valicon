---
"@saeris/valicon": patch
---

Speed up `atUri()` and `parseAtUri()` by another 12 to 16% on valid input, with the same verdicts and parts as before. The parts of an AT URI are now cut out one at a time and checked as they are found, instead of being collected in an array first.
