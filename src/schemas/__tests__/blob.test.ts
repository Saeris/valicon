import { describe, expect, it } from "vite-plus/test";
import * as v from "valibot";
import { sampleCid } from "../../__tests__/fixtures/samples.js";
import { getLexiconMetadata } from "../../utils/getLexiconMetadata.js";
import { blob } from "../blob.js";

describe("blob", () => {
  const avatar = {
    $type: "blob",
    ref: { $link: sampleCid("raw") },
    mimeType: "image/png",
    size: 1024
  };

  it("should accept a blob reference as returned by uploadBlob", () => {
    expect(v.parse(blob(), avatar)).toStrictEqual(avatar);
  });

  it("should enforce the accept list and size limit of the Lexicon", () => {
    const schema = blob({ accept: ["image/png", "image/jpeg"], maxSize: 1000 });
    expect(
      v.safeParse(schema, { ...avatar, mimeType: "image/jpeg", size: 1000 })
        .success
    ).toBe(true);
    expect(
      v.safeParse(schema, { ...avatar, mimeType: "image/gif" }).success
    ).toBe(false);
    expect(v.safeParse(schema, { ...avatar, size: 1001 }).success).toBe(false);
  });

  it("should reject the legacy blob format and malformed references", () => {
    // Legacy blobs predate `$type` and are never written by current software.
    expect(
      v.safeParse(blob(), { cid: sampleCid("raw"), mimeType: "image/png" })
        .success
    ).toBe(false);
    expect(v.safeParse(blob(), { ...avatar, $type: "image" }).success).toBe(
      false
    );
    expect(v.safeParse(blob(), { ...avatar, size: -1 }).success).toBe(false);
    expect(v.safeParse(blob(), { ...avatar, size: 1.5 }).success).toBe(false);
    expect(v.safeParse(blob(), { ...avatar, mimeType: "" }).success).toBe(
      false
    );
  });

  it("should reject a ref that is not a raw CID", () => {
    // A blob's content is raw bytes, so its ref is a CID with the raw codec (`bafkrei...`). A dag-cbor CID (`bafyrei...`) addresses a record or a commit, and atproto's own blob validation rejects it as a blob ref, so accepting it here would let through data a PDS refuses.
    expect(
      v.safeParse(blob(), { ...avatar, ref: { $link: sampleCid("dag-cbor") } })
        .success
    ).toBe(false);
  });

  it("should carry the options as Lexicon metadata", () => {
    expect(
      getLexiconMetadata(blob({ accept: ["image/*"], maxSize: 2_000_000 }))
    ).toStrictEqual({ type: "blob", accept: ["image/*"], maxSize: 2_000_000 });
  });
});
