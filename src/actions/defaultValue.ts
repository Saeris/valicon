import { metadata, type MetadataAction } from "valibot";
import type { BaseLexiconMetadata } from "../types/metadata.js";

/**
 * Default value action type.
 */
export type DefaultValueAction<
  TInput extends boolean | number | string,
  TValue extends boolean | number | string
> = MetadataAction<
  TInput,
  { readonly lexicon: BaseLexiconMetadata & { readonly default: TValue } }
>;

/**
 * Creates a default value metadata action.
 *
 * In a Lexicon, a string, integer or boolean can declare the `default` a missing value stands for. On an optional property Valibot keeps it as the second argument of `v.optional()`, which `toLexicon()` reads. A required property and a named definition have no such wrapper, so attach this action to them instead: a required `codeCount` that defaults to `1`, or a string definition such as an event's `mode` that every property referencing it shares.
 *
 * Hint: This action does not validate anything and does not fill in a missing value. It records the default as Lexicon metadata so that `toLexicon()` emits it. Generated code from `fromLexicon()` adds it where it is needed.
 *
 * @param value The default value.
 *
 * @returns A default value action.
 */
// @__NO_SIDE_EFFECTS__
export function defaultValue<
  TInput extends boolean | number | string,
  const TValue extends TInput
>(value: TValue): DefaultValueAction<TInput, TValue> {
  return metadata({ lexicon: { default: value } });
}
