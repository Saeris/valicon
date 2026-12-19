import {
  _addIssue,
  type BaseIssue,
  type BaseValidation,
  type ErrorMessage
} from "valibot";
import { DATETIME_REGEX } from "../regex.js";

/**
 * Datetime issue interface.
 */
export interface DatetimeIssue<
  TInput extends string
> extends BaseIssue<TInput> {
  /**
   * The issue kind.
   */
  readonly kind: "validation";
  /**
   * The issue type.
   */
  readonly type: "datetime";
  /**
   * The expected property.
   */
  readonly expected: null;
  /**
   * The received property.
   */
  readonly received: `"${string}"`;
  /**
   * The validation function.
   */
  readonly requirement: (input: string) => boolean;
}

/**
 * Datetime action interface.
 */
export interface DatetimeAction<
  TInput extends string,
  TMessage extends ErrorMessage<DatetimeIssue<TInput>> | undefined
> extends BaseValidation<TInput, TInput, DatetimeIssue<TInput>> {
  /**
   * The action type.
   */
  readonly type: "datetime";
  /**
   * The action reference.
   */
  readonly reference: typeof datetime;
  /**
   * The expected property.
   */
  readonly expects: null;
  /**
   * The validation function.
   */
  readonly requirement: (input: string) => boolean;
  /**
   * The error message.
   */
  readonly message: TMessage;
}

/**
 * Checks whether a string is a valid atproto datetime.
 *
 * @param input The string to check.
 *
 * @returns Whether it is a datetime.
 */
function isDatetime(input: string): boolean {
  if (
    input.length > 64 ||
    input.endsWith("-00:00") ||
    !DATETIME_REGEX.test(input)
  ) {
    return false;
  }
  // Parsing rejects what the regex allows but `Date` cannot represent: a day `00` and a leap second. The regex fixes where each field sits, so these are checked by position instead, because parsing costs more than everything before it. Only an offset on the years 0000 and 9999 can move the instant out of range, so only those are still parsed. A day past the end of its month, such as February 30th, still passes, as it does in `@atproto/syntax`.
  if (input.startsWith("00", 8) || input.startsWith("60", 17)) {
    return false;
  }
  if (!input.startsWith("0000") && !input.startsWith("9999")) {
    return true;
  }
  const year = new Date(input).getUTCFullYear();
  return year >= 0 && year <= 9999;
}

/**
 * Creates a [datetime](https://atproto.com/specs/lexicon#datetime) validation
 * action.
 *
 * atproto timestamps must satisfy both RFC 3339 and ISO 8601: a full date, an
 * uppercase `T`, a time with whole seconds, optional fractional seconds, and
 * a required timezone written as `Z` or `±hh:mm`. The preferred form is what
 * `Date.prototype.toISOString()` produces, such as
 * `2024-01-15T12:30:00.000Z`. This is the Lexicon `datetime` string format.
 *
 * Hint: Lowercase `z`, the `-00:00` offset, missing timezones and fields out of range, such as a 13th month or a 25th hour, are rejected. The value is also parsed, as `@atproto/syntax` does, which rejects a day `00`, a leap second (`:60`) and an offset that moves the instant outside the years `0000` to `9999`. A day past the end of its month, such as `2024-02-30`, is accepted, as it is by `@atproto/syntax` and `@atproto/lexicon`, because parsing rolls it over into the next month.
 *
 * @returns A datetime action.
 */
export function datetime<TInput extends string>(): DatetimeAction<
  TInput,
  undefined
>;

/**
 * Creates a [datetime](https://atproto.com/specs/lexicon#datetime) validation
 * action.
 *
 * atproto timestamps must satisfy both RFC 3339 and ISO 8601: a full date, an
 * uppercase `T`, a time with whole seconds, optional fractional seconds, and
 * a required timezone written as `Z` or `±hh:mm`. The preferred form is what
 * `Date.prototype.toISOString()` produces, such as
 * `2024-01-15T12:30:00.000Z`. This is the Lexicon `datetime` string format.
 *
 * Hint: Lowercase `z`, the `-00:00` offset, missing timezones and fields out of range, such as a 13th month or a 25th hour, are rejected. The value is also parsed, as `@atproto/syntax` does, which rejects a day `00`, a leap second (`:60`) and an offset that moves the instant outside the years `0000` to `9999`. A day past the end of its month, such as `2024-02-30`, is accepted, as it is by `@atproto/syntax` and `@atproto/lexicon`, because parsing rolls it over into the next month.
 *
 * @param message The error message.
 *
 * @returns A datetime action.
 */
export function datetime<
  TInput extends string,
  const TMessage extends ErrorMessage<DatetimeIssue<TInput>> | undefined
>(message: TMessage): DatetimeAction<TInput, TMessage>;

// @__NO_SIDE_EFFECTS__
export function datetime(
  message?: ErrorMessage<DatetimeIssue<string>>
): DatetimeAction<string, ErrorMessage<DatetimeIssue<string>> | undefined> {
  return {
    kind: "validation",
    type: "datetime",
    reference: datetime,
    async: false,
    expects: null,
    requirement: isDatetime,
    message,
    "~run"(dataset, config) {
      if (dataset.typed && !this.requirement(dataset.value)) {
        _addIssue(this, "datetime", dataset, config);
      }
      return dataset;
    }
  };
}
