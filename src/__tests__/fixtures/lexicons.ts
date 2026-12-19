import { readdirSync, readFileSync } from "node:fs";
import type { LexiconDoc } from "../../types/lexicon.js";

/**
 * Reads every Lexicon document in a fixtures directory, sorted by file name.
 */
function readDirectory(directory: URL): LexiconDoc[] {
  return readdirSync(directory)
    .filter((file) => file.endsWith(".json"))
    .toSorted()
    .map(
      (file) =>
        JSON.parse(readFileSync(new URL(file, directory), "utf8")) as LexiconDoc
    );
}

/**
 * Reads every real-world Lexicon document in the fixtures directory. These
 * are verbatim copies of the `app.bsky` and `com.atproto` Lexicons published
 * by Bluesky, chosen to cover every Lexicon type and format.
 */
export function readLexiconFixtures(): LexiconDoc[] {
  return readDirectory(new URL("./lexicons/", import.meta.url));
}

/**
 * Reads the real-world permission sets in the fixtures directory, copied verbatim from projects that publish them under the MIT License:
 *
 * - `app.bsky.authCreatePosts` and `community.lexicon.calendar.authFull`, from the end-to-end tests of [flo-bit/atmo-events](https://github.com/flo-bit/atmo-events), Copyright (c) 2026 flo-bit. They grant `rpc` permissions with `inheritAud` and `repo` permissions with actions.
 * - `org.atgrp.authManageAdmin` and `org.atgrp.authParticipate`, from the [Atmosphere Groups specification](https://tangled.org/atmospheregroups.org/spec), Copyright (c) 2026 Atmosphere Groups contributors. They grant `space` permissions, written during the Spaces alpha and unchanged in the beta, with `skey`, `manage` and `read_self`.
 */
export function readPermissionSetFixtures(): LexiconDoc[] {
  return readDirectory(new URL("./permission-sets/", import.meta.url));
}

/**
 * Reads a single Lexicon fixture by NSID.
 */
export function readLexiconFixture(nsid: string): LexiconDoc {
  return JSON.parse(
    readFileSync(new URL(`./lexicons/${nsid}.json`, import.meta.url), "utf8")
  ) as LexiconDoc;
}
