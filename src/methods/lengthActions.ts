import {
  maxBytes as valibotMaxBytes,
  type MaxBytesAction,
  maxGraphemes as valibotMaxGraphemes,
  type MaxGraphemesAction,
  minBytes as valibotMinBytes,
  type MinBytesAction,
  minGraphemes as valibotMinGraphemes,
  type MinGraphemesAction
} from "valibot";

// A string of UTF-16 length `n` takes between `n` and `3n` bytes in UTF-8, since a code unit takes one to three bytes and a surrogate pair four, and has between one (when not empty) and `n` graphemes, since a grapheme is at least one code unit. Each action below accepts a string those bounds already place within its limit, and hands every other string to Valibot's own action, which counts it. So a result, issues included, is always the one Valibot gives, and only the strings the arithmetic cannot decide are encoded or segmented.

/**
 * Creates Valibot's `maxBytes()` action, accepting a string no longer than a third of the limit without encoding it.
 *
 * @param requirement The maximum bytes.
 *
 * @returns A max bytes action.
 */
// @__NO_SIDE_EFFECTS__
export function maxBytes<
  TInput extends string,
  const TRequirement extends number
>(requirement: TRequirement): MaxBytesAction<TInput, TRequirement, undefined> {
  const action = valibotMaxBytes<TInput, TRequirement>(requirement);
  return {
    ...action,
    "~run"(dataset, config) {
      return dataset.typed && dataset.value.length * 3 <= requirement
        ? dataset
        : action["~run"](dataset, config);
    }
  };
}

/**
 * Creates Valibot's `minBytes()` action, accepting a string at least as long as the limit without encoding it.
 *
 * @param requirement The minimum bytes.
 *
 * @returns A min bytes action.
 */
// @__NO_SIDE_EFFECTS__
export function minBytes<
  TInput extends string,
  const TRequirement extends number
>(requirement: TRequirement): MinBytesAction<TInput, TRequirement, undefined> {
  const action = valibotMinBytes<TInput, TRequirement>(requirement);
  return {
    ...action,
    "~run"(dataset, config) {
      return dataset.typed && dataset.value.length >= requirement
        ? dataset
        : action["~run"](dataset, config);
    }
  };
}

/**
 * Creates Valibot's `maxGraphemes()` action, accepting a string no longer than the limit without segmenting it.
 *
 * @param requirement The maximum graphemes.
 *
 * @returns A max graphemes action.
 */
// @__NO_SIDE_EFFECTS__
export function maxGraphemes<
  TInput extends string,
  const TRequirement extends number
>(
  requirement: TRequirement
): MaxGraphemesAction<TInput, TRequirement, undefined> {
  const action = valibotMaxGraphemes<TInput, TRequirement>(requirement);
  return {
    ...action,
    "~run"(dataset, config) {
      return dataset.typed && dataset.value.length <= requirement
        ? dataset
        : action["~run"](dataset, config);
    }
  };
}

/**
 * Creates Valibot's `minGraphemes()` action, accepting any string when the limit is zero, and any non-empty string when it is one, without segmenting it.
 *
 * @param requirement The minimum graphemes.
 *
 * @returns A min graphemes action.
 */
// @__NO_SIDE_EFFECTS__
export function minGraphemes<
  TInput extends string,
  const TRequirement extends number
>(
  requirement: TRequirement
): MinGraphemesAction<TInput, TRequirement, undefined> {
  const action = valibotMinGraphemes<TInput, TRequirement>(requirement);
  return {
    ...action,
    "~run"(dataset, config) {
      return dataset.typed && requirement <= Math.min(dataset.value.length, 1)
        ? dataset
        : action["~run"](dataset, config);
    }
  };
}
