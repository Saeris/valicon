import { describe, expect, it } from "vite-plus/test";
import * as v from "valibot";
import { readInteropFixture } from "../../__tests__/fixtures/interop.js";
import { datetime } from "../datetime.js";

describe("datetime", () => {
  const schema = v.pipe(v.string(), datetime());

  it("should return action object", () => {
    expect(datetime("message")).toMatchObject({
      kind: "validation",
      type: "datetime",
      reference: datetime,
      expects: null,
      async: false,
      message: "message"
    });
  });

  describe("should accept valid interop datetimes", () => {
    it.each(readInteropFixture("datetime_syntax_valid"))("%s", (value) => {
      expect(v.safeParse(schema, value).success).toBe(true);
    });
  });

  describe("should reject syntactically invalid interop datetimes", () => {
    it.each(readInteropFixture("datetime_syntax_invalid"))("%s", (value) => {
      expect(v.safeParse(schema, value).success).toBe(false);
    });
  });

  describe("should reject semantically invalid interop datetimes", () => {
    // These describe impossible instants. The grammar already rejects most of them, such as a 13th month, but a day `00` matches it and only parsing the value catches it.
    it.each(readInteropFixture("datetime_parse_invalid"))("%s", (value) => {
      expect(v.safeParse(schema, value).success).toBe(false);
    });
  });

  it("should give the verdicts of @atproto/syntax where parsing decides", () => {
    // The spec says implementations "should" check that a datetime's semantics are valid, and the interop files only test fields the grammar already bounds, so Valicon follows the reference: `@atproto/syntax` 0.8.0 parses the value with `Date`, which rolls a day past the end of its month into the next month. Rejecting these would make Valicon refuse records the reference implementation writes and accepts.
    for (const value of [
      "2024-02-30T00:00:00Z",
      "2023-02-29T00:00:00Z",
      "2024-04-31T00:00:00Z"
    ]) {
      expect(v.safeParse(schema, value).success).toBe(true);
    }
    // `Date` cannot represent these, and the reference rejects them too: a leap second, and an offset that moves the instant past the year 9999.
    for (const value of ["2016-12-31T23:59:60Z", "9999-12-31T23:59:00-00:01"]) {
      expect(v.safeParse(schema, value).success).toBe(false);
    }
  });

  it("should accept the output of toISOString", () => {
    expect(v.safeParse(schema, new Date().toISOString()).success).toBe(true);
  });

  it("should give the verdict of parsing the value, without parsing every value", () => {
    // `@atproto/syntax` accepts a datetime that matches the grammar only if `Date` parses it to a year from 0000 to 9999. Valicon checks a day `00` and a leap second by position instead and only parses the years an offset can move out of range, so every combination of the fields those shortcuts depend on must still get the verdict parsing gives.
    const combinations = ["0000", "0001", "1985", "9998", "9999"].flatMap(
      (year) =>
        ["02", "12"].flatMap((month) =>
          ["00", "01", "28", "29", "30", "31"].flatMap((day) =>
            ["00:00", "23:59"].flatMap((time) =>
              ["00", "59", "60"].flatMap((second) =>
                ["", ".999", ".9999999"].flatMap((fraction) =>
                  ["Z", "+00:01", "-00:01", "+23:59", "-23:59"].map(
                    (offset) =>
                      `${year}-${month}-${day}T${time}:${second}${fraction}${offset}`
                  )
                )
              )
            )
          )
        )
    );
    for (const value of combinations) {
      const year = new Date(value).getUTCFullYear();
      expect([value, v.is(schema, value)]).toStrictEqual([
        value,
        year >= 0 && year <= 9999
      ]);
    }
  });
});
