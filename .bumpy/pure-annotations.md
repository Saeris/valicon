---
"@saeris/valicon": patch
---

Mark every call in a `fromLexicon()` module with `/* @__PURE__ */`, so a bundler can drop the schemas a consumer does not import. Without the annotations, esbuild kept every definition of every generated module that was imported at all, because it does not act on the `@__NO_SIDE_EFFECTS__` markers on Valibot's and Valicon's functions, and Rolldown kept most of them too. No bundler can see those markers when `valibot` is external. Importing the `main` schemas of `app.bsky.feed.post`, `app.bsky.actor.profile` and `app.bsky.feed.like` (21 generated modules) now bundles to 22,938 bytes minified with esbuild instead of 65,911, and to 29,277 with Rolldown instead of 68,615. The annotations count towards the line width, so generated modules break lines in different places; the schemas themselves are unchanged.
