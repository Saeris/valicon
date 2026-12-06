import { isDeepStrictEqual } from "node:util";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import * as v from "valibot";
import {
  maxBytes,
  maxGraphemes,
  minBytes,
  minGraphemes
} from "../lengthActions.js";

/**
 * Pieces of text that differ in how many UTF-8 bytes, UTF-16 code units and graphemes they take: ASCII, two and three byte characters, surrogate pairs, combining sequences, emoji joined with ZWJ, a flag, and a lone surrogate, which `TextEncoder` writes as the three bytes of U+FFFD.
 */
const PIECES = ["a", "é", "€", "中", "😀", "𝄞", "é", "ǟ", "👩‍👩‍👧", "🇧🇷", "\uD800"];

/**
 * The limits checked: zero and one, small ones a single piece can cross, and limits of real Lexicons: a profile's display name is at most 64 graphemes and 640 bytes, a post's text 300 graphemes. A post's 3000 bytes is checked below with its other limits, since sweeping strings that long through every limit of every action is slow.
 */
const LIMITS = [0, 1, 2, 3, 4, 5, 7, 10, 64, 300, 640];

/**
 * Builds the corpus: the empty string, every piece repeated so that the string lands just under, at and just over each limit in bytes and in graphemes, with and without ASCII padding, and seeded random mixes of every piece.
 */
function corpus(): string[] {
  const strings = new Set<string>([""]);
  for (const piece of PIECES) {
    const bytes = new TextEncoder().encode(piece).length;
    for (const limit of LIMITS) {
      const repeats = Math.floor(limit / bytes);
      for (const count of [
        repeats - 1,
        repeats,
        repeats + 1,
        limit - 1,
        limit,
        limit + 1
      ]) {
        for (const pad of ["", "a", "aa"]) {
          strings.add(piece.repeat(Math.max(0, count)) + pad);
        }
      }
    }
  }
  // A fixed seed keeps the corpus, and so any failure, the same from run to run.
  let seed = 0x9e_37_79_b9;
  const random = (): number => {
    seed = (seed + 0x6d_2b_79_f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  for (let index = 0; index < 600; index++) {
    const length = Math.floor(random() * (index < 500 ? 24 : 400));
    let text = "";
    for (let char = 0; char < length; char++) {
      text += PIECES[Math.floor(random() * PIECES.length)];
    }
    strings.add(text);
  }
  return [...strings];
}

const STRINGS = corpus();
type Factory = (
  requirement: number
) => v.BaseValidation<string, string, v.BaseIssue<unknown>>;
const ACTIONS: readonly (readonly [Factory, Factory])[] = [
  [maxBytes, v.maxBytes],
  [minBytes, v.minBytes],
  [maxGraphemes, v.maxGraphemes],
  [minGraphemes, v.minGraphemes]
];

describe("length actions", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(ACTIONS.map(([fast, valibot]) => [valibot.name, fast, valibot]))(
    "should return exactly what Valibot's %s returns",
    (_, fast, valibot) => {
      // Compiled Lexicons validate string lengths with these instead of Valibot's, so every result has to be the one Valibot would give, issues included, or a consumer reading `kind`, `expected`, `received` or `message` would see a different error.
      expect(STRINGS.length).toBeGreaterThan(1000);
      // The combining sequences must stay decomposed, or the corpus loses the graphemes longer than one code point.
      expect(PIECES).toContain(String.fromCodePoint(0x65, 0x3_01));
      const mismatches: string[] = [];
      for (const limit of LIMITS) {
        const ours = v.pipe(v.string(), fast(limit));
        const theirs = v.pipe(v.string(), valibot(limit));
        for (const input of [...STRINGS, 42, null, void 0]) {
          // One assertion per input would spend most of the test in the assertion library.
          if (
            !isDeepStrictEqual(
              v.safeParse(ours, input),
              v.safeParse(theirs, input)
            )
          ) {
            mismatches.push(`${limit}: ${JSON.stringify(input)}`);
          }
        }
      }
      expect(mismatches).toStrictEqual([]);
    }
  );

  it("should return exactly what Valibot returns for a string with every limit", () => {
    // A Lexicon string declares several limits at once, as a post's text does.
    const ours = v.pipe(
      v.string(),
      minBytes(1),
      maxBytes(3000),
      minGraphemes(1),
      maxGraphemes(300)
    );
    const theirs = v.pipe(
      v.string(),
      v.minBytes(1),
      v.maxBytes(3000),
      v.minGraphemes(1),
      v.maxGraphemes(300)
    );
    const mismatches = STRINGS.filter(
      (input) =>
        !isDeepStrictEqual(
          v.safeParse(ours, input),
          v.safeParse(theirs, input)
        ) ||
        !isDeepStrictEqual(
          v.safeParse(ours, input, { abortPipeEarly: true }),
          v.safeParse(theirs, input, { abortPipeEarly: true })
        )
    );
    expect(mismatches).toStrictEqual([]);
  });

  it("should look like Valibot's own actions to anything that reads them", () => {
    // `toLexicon()` turns these back into `maxLength` and `maxGraphemes`, and Valimock bounds the strings it generates, by reading `type` and `requirement`, so only the check itself may differ.
    for (const [fast, valibot] of ACTIONS) {
      const { "~run": _ours, ...ours } = fast(300);
      const { "~run": _theirs, ...theirs } = valibot(300);
      expect(ours).toStrictEqual(theirs);
    }
  });

  it("should not encode or segment a string whose length decides the limit", () => {
    // Encoding a string to count its bytes and segmenting it to count its graphemes were most of the time spent validating real records. A string's UTF-16 length bounds both, so a string that is short enough, or long enough for a minimum, needs neither.
    const encode = vi.spyOn(TextEncoder.prototype, "encode");
    const segment = vi.spyOn(Intl.Segmenter.prototype, "segment");
    const text = v.pipe(
      v.string(),
      minBytes(1),
      maxBytes(3000),
      minGraphemes(1),
      maxGraphemes(300)
    );
    expect(v.safeParse(text, "Hello from Valicon! 😀").success).toBe(true);
    expect(encode).not.toHaveBeenCalled();
    expect(segment).not.toHaveBeenCalled();
    // A string the arithmetic cannot decide is counted, as Valibot counts it.
    const long = "é".repeat(1600);
    expect(v.safeParse(text, long).success).toBe(false);
    expect(encode).toHaveBeenCalledWith(long);
    expect(segment).toHaveBeenCalledWith(long);
  });
});
