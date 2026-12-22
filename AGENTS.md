# Working agreements

- If a request can be read more than one way, say which reading you took. Ask first when the wrong one would be hard to undo.
- Keep a change to what the task needs, in the style of the code around it. Report unrelated problems instead of fixing them, so the diff stays easy to review.
- When two patterns in the code conflict, follow the newer or better-tested one and say which you left behind, because a blend gives the next reader a third pattern.
- Write tests that fail when the behavior they protect breaks, and let the test name say why that behavior matters.
- Fix lint warnings as well as errors before a change merges. `warn` only means the rule shouldn't interrupt work in progress.
- Write prose in Markdown, code comments, commits and PR descriptions as one soft-wrapped line per paragraph, because hard-wrapped text reflows badly and makes noisy diffs.
- When you report back, say what you skipped, what failed and what you didn't verify. A silent gap costs more to find later.

# Releases

Releases are managed by Bumpy, so every PR needs a bump file: `yarn bumpy add --packages "@saeris/valicon:minor" --message "…" --name "my-change"`, or `--empty` when nothing ships. Update it as the PR grows, because its text becomes the changelog. `.bumpy/README.md` has the details.

# First-Time Setup

The project has been renamed from the library template (step 1 of the template setup). The remaining steps need the owner of the repository and have not been done yet. Delete this section once they are finished.

## 2. Claim the package on npm

npm can't configure trusted publishing until a package exists, and the `publish` job in `release.yml` has no `NPM_TOKEN` to fall back on, so this must happen before the first version PR is merged. [fledgling](https://github.com/dmno-dev/fledgling) publishes a `0.0.0` placeholder to claim the name, then configures the trusted publisher from the `fledgling` block in `package.json`. The repo is detected from the git `origin` remote, so push the renamed project first.

Claiming a name is public and effectively permanent, so show the user the plan and get their confirmation first. They must run `npm login` themselves (2FA is required) and approve the browser prompt when applying:

```bash
npx fledgling add <package> --dry-run  # show the plan, change nothing
npm login                              # the user runs this
npx fledgling add <package> --yes      # claim the name and configure trust
```

- Always name the package. Without a name, fledgling targets every public package in the workspace.
- Use `npx` here, not `vp dlx`: `vp dlx` parses some flags itself instead of passing them on, and a `--dry-run` that goes missing would claim the name for real.
- `workflow` and `environment` in the `fledgling` block must match `release.yml`. If either changes, update both and run `npx fledgling sync`.

## 3. Add the `BUMPY_GH_TOKEN` secret

Without this secret, the version PR that Bumpy opens won't trigger CI. The user creates a [fine-grained token](https://github.com/settings/personal-access-tokens) for this repo only, with read and write access to Contents and Pull requests, and adds it as a repository secret named `BUMPY_GH_TOKEN`.

## 4. Publish to JSR (optional)

Publishing to JSR as well as npm is a personal preference, so ask the user whether they want it and skip this step if not. It needs a JSR scope they belong to (created at [jsr.io/new](https://jsr.io/new)) and a full-access token from their JSR account, which is used once locally and never goes into CI.

1. Add a `jsr` entry to the `fledgling` block. `runtimeCompat` is part of the JSR score and isn't inferred, so ask which runtimes the library supports. `scope` is only needed when the npm name has no scope.

   ```json
   "jsr": {
     "scope": "<scope>",
     "runtimeCompat": { "node": true, "deno": true, "bun": true, "browser": true, "workerd": true }
   }
   ```

2. Show the plan, then have the user apply it with their token in `JSR_TOKEN`. This creates `jsr.json`, claims the package, and links the repo for tokenless publishing:

   ```bash
   npx fledgling jsr <package> --dry-run
   npx fledgling jsr <package> --yes
   ```

3. Add a `publish` entry to `jsr.json`. Without one, JSR uploads every file git doesn't ignore, including `yarn.lock` and the repo's config files:

   ```json
   "publish": {
     "include": ["src", "README.md", "LICENSE.md"],
     "exclude": ["src/__tests__"]
   }
   ```

4. Add these steps to the end of the `publish` job in `release.yml`, which already has the `id-token` permission JSR needs. `jsr.json` holds its own version, so it has to be set to the one Bumpy just released:

   ```yaml
   - run: node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('jsr.json','utf8'));j.version=require('./package.json').version;fs.writeFileSync('jsr.json',JSON.stringify(j,null,2))"

   - run: npx jsr publish --allow-dirty
   ```

JSR publishes the TypeScript source and rejects slow types, so public exports need explicit types: run `npx jsr publish --dry-run --allow-dirty` to check. Runtime dependencies must use real version ranges in `package.json`, because JSR can't read `catalog:` specifiers.

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.

<!--VITE PLUS END-->

<!--WALLABY START-->

# Using Wallaby for Test Feedback

Prefer Wallaby over a fresh `vp test` run for test feedback. Load the `wallaby` skill for the workflow and CLI usage.

Never call `wallaby_updateProjectSnapshots`/`--snapshots` (without a path) casually — it rewrites every snapshot. Prefer file-scoped or test-scoped variants.

<!--WALLABY END-->
