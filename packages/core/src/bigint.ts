/**
 * 64-bit integers in JSON, as `bigint` values.
 *
 * `JSON.parse` rounds an integer past 2^53 and `JSON.stringify` refuses a
 * `bigint`, so a member marked with one of these traits carries the codec
 * the REST protocol uses for it. The codec travels on the schema: a program
 * bundles it only when one of its operations has such a member.
 */

import { SdkError } from "./sdk-error.ts";
import { makeAnnotation } from "./trait.ts";

export const bigIntSymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/bigint");

export interface BigIntCodec {
  /**
   * Parse a body, keeping the digits of an integer that a `number` would
   * round in a symbol for `decode`. `undefined` when `text` is not JSON.
   */
  readonly parse?: (text: string) => unknown;
  /** Replace, in place, the symbols `parse` left in unmarked members with their `number`. */
  readonly restore?: (value: unknown) => unknown;
  /** A wire integer (a number, or a string of one) as a `bigint`; any other value as is. */
  readonly decode: (value: unknown) => unknown;
  readonly encode: (value: bigint) => unknown;
}

const INTEGER = /^-?\d+$/;

const decode = (value: unknown): unknown => {
  const text =
    typeof value === "symbol"
      ? value.description
      : typeof value === "string" || typeof value === "number"
        ? String(value)
        : undefined;
  if (text === undefined || !INTEGER.test(text)) return value;
  try {
    return BigInt(text);
  } catch {
    return value;
  }
};

const parse = (text: string): unknown => {
  let rounded = false;
  try {
    const value: unknown = JSON.parse(
      text,
      (_key: string, v: unknown, context?: { readonly source?: string }) => {
        if (typeof v !== "number" || !Number.isInteger(v) || Number.isSafeInteger(v)) return v;
        const source = context?.source;
        if (source === undefined) rounded = true;
        return source !== undefined && INTEGER.test(source) ? Symbol(source) : v;
      },
    );
    return rounded
      ? new SdkError({
          message:
            "The response has an integer past 2^53, and this runtime's JSON.parse cannot read it exactly (it has no `context.source`)",
        })
      : value;
  } catch {
    return undefined;
  }
};

const restore = (value: unknown): unknown => {
  if (typeof value === "symbol") return Number(value.description);
  if (typeof value === "object" && value !== null) {
    const holder = value as Record<string, unknown>;
    for (const key of Object.keys(holder)) {
      const before = holder[key];
      const after = restore(before);
      if (after !== before) holder[key] = after;
    }
  }
  return value;
};

const numberCodec = (min: bigint, max: bigint): BigIntCodec => ({
  parse,
  restore,
  decode,
  encode: (value) => {
    const number = Number(value);
    if (Number.isSafeInteger(number)) return number;
    // A `bigint` left as is fails the call with `InvalidInput`.
    return value < min || value > max || typeof JSON.rawJSON !== "function"
      ? value
      : JSON.rawJSON(String(value));
  },
});

/**
 * Mark an `S.BigInt` member that JSON carries as a number
 * (`{"version":1777031138824767043}`): a 64-bit integer, sent and read
 * exactly. A response may also quote it.
 *
 * ```ts
 * version: S.BigInt.pipe(T.BigInt("signed"))
 * ```
 */
const bigInt = (kind: "signed" | "unsigned") =>
  makeAnnotation(
    bigIntSymbol,
    kind === "signed" ? numberCodec(-(2n ** 63n), 2n ** 63n - 1n) : numberCodec(0n, 2n ** 64n - 1n),
  );
export { bigInt as BigInt };

const stringCodec: BigIntCodec = { decode, encode: String };

/**
 * Mark an `S.BigInt` member that JSON carries as a string of decimal
 * digits, as proto3 JSON does.
 */
export const BigIntString = () => makeAnnotation(bigIntSymbol, stringCodec);
