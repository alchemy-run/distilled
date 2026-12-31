import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import * as S from "../src/schema.ts";
import {
  holdsSensitive,
  REDACTED,
  redactParsed,
  redactPlain,
  sensitiveValueSymbol,
  wrapSensitive,
} from "../src/sensitive.ts";
import { makeAnnotation } from "../src/trait.ts";

const Secret = () => makeAnnotation(sensitiveValueSymbol, true);

describe("holdsSensitive", () => {
  test("finds a secret in a member, a list element, a map value and a union arm", () => {
    expect(holdsSensitive(S.Struct({ key: S.String.pipe(Secret()) }).ast)).toBe(true);
    expect(holdsSensitive(S.Struct({ keys: S.Array(S.String.pipe(Secret())) }).ast)).toBe(true);
    expect(holdsSensitive(S.Struct({ env: S.Record(S.String, S.String.pipe(Secret())) }).ast)).toBe(
      true,
    );
    expect(
      holdsSensitive(
        S.Struct({ auth: S.Union([S.Struct({ token: S.String.pipe(Secret()) }), S.String]) }).ast,
      ),
    ).toBe(true);
    expect(holdsSensitive(S.Struct({ name: S.String, tags: S.Array(S.String) }).ast)).toBe(false);
  });

  test("a sensitive type holds a secret itself", () => {
    expect(holdsSensitive(S.String.pipe(Secret()).ast)).toBe(true);
  });

  test("answers for every type of a cycle, whichever is asked first", () => {
    interface A {
      readonly b?: B;
      readonly secret?: string;
    }
    interface B {
      readonly a?: A;
    }
    const A: S.Schema<A> = S.Struct({
      b: S.optional(S.suspend(() => B)),
      secret: S.optional(S.String.pipe(Secret())),
    });
    const B: S.Schema<B> = S.Struct({ a: S.optional(S.suspend(() => A)) });
    expect(holdsSensitive(B.ast)).toBe(true);
    expect(holdsSensitive(A.ast)).toBe(true);
  });
});

describe("redactPlain", () => {
  test("withholds the whole plain form of a type that can hold a secret", () => {
    const body = '{"name":"db","password":"fixture-password"}';
    expect(
      redactPlain(S.Struct({ name: S.String, password: S.String.pipe(Secret()) }).ast, body),
    ).toBe(REDACTED);
    expect(redactPlain(S.Struct({ name: S.String }).ast, body)).toBe(body);
  });
});

describe("redactParsed", () => {
  const Input = S.Struct({
    name: S.String,
    password: S.optional(S.String.pipe(Secret())),
    key: S.optional(S.Unknown.pipe(Secret())),
    credentials: S.optional(S.Struct({ id: S.String, secret: S.String }).pipe(Secret())),
    env: S.optional(S.Record(S.String, S.String.pipe(Secret()))),
    tokens: S.optional(S.Array(S.String.pipe(Secret()))),
  });

  test("redacts every sensitive value whole, of any type, and keeps the rest", () => {
    const bytes = new Uint8Array([1, 2, 3]);
    const out = redactParsed(Input.ast, {
      name: "db",
      password: "fixture-password",
      key: bytes,
      credentials: { id: "fixture-id", secret: "fixture-secret" },
      env: { API_KEY: "fixture-env", WRAPPED: Redacted.make("fixture-wrapped") },
      tokens: ["fixture-token"],
    }) as Record<string, any>;
    expect(out.name).toBe("db");
    expect(Redacted.value(out.password)).toBe("fixture-password");
    expect(Redacted.value(out.key)).toBe(bytes);
    expect(Redacted.value(out.credentials)).toEqual({ id: "fixture-id", secret: "fixture-secret" });
    expect(Redacted.value(out.env.API_KEY)).toBe("fixture-env");
    expect(Redacted.value(out.env.WRAPPED)).toBe("fixture-wrapped");
    expect(Redacted.value(out.tokens[0])).toBe("fixture-token");
    expect(JSON.stringify(out)).not.toContain("fixture");
  });

  test("judges input and output independently, each by its own schema", () => {
    const In = S.Struct({ id: S.String, secret: S.String.pipe(Secret()) });
    const Out = S.Struct({ id: S.String, version: S.String });
    const output = { id: "db", version: "v-1" };
    expect(redactParsed(Out.ast, output)).toBe(output);
    expect(redactPlain(Out.ast, '{"id":"db"}')).toBe('{"id":"db"}');
    expect(redactPlain(In.ast, '{"id":"db"}')).toBe(REDACTED);
  });

  test("returns a value with no secret type unchanged", () => {
    const value = { name: "db" };
    expect(redactParsed(S.Struct({ name: S.String }).ast, value)).toBe(value);
  });
});

describe("wrapSensitive", () => {
  const Key = S.String.pipe(Secret());
  const Config = S.Struct({ id: S.String, secret: Key });
  const wrapped = (schema: S.Schema<any>, value: unknown) =>
    (wrapSensitive(S.Struct({ v: schema }).ast, { v: value }) as { v: any }).v;

  test("wraps a value whose shape is not the one the schema declares", () => {
    for (const value of [{ nested: "fixture" }, ["fixture"], 12345, true]) {
      expect(Redacted.value(wrapped(Key, value))).toBe(value);
      expect(Redacted.value(wrapped(S.Array(Key), [value])[0])).toBe(value);
      expect(Redacted.value(wrapped(S.Record(S.String, Key), { k: value }).k)).toBe(value);
    }
    expect(Redacted.value(wrapped(Config.pipe(Secret()), ["fixture"]))).toEqual(["fixture"]);
    expect(Redacted.value(wrapped(S.Boolean.pipe(Secret()), { a: "fixture" }))).toEqual({
      a: "fixture",
    });
    expect(wrapped(Key, null)).toBe(null);
  });

  test("keeps a declared number, boolean, list or struct plain", () => {
    expect(wrapped(S.Number.pipe(Secret()), 7)).toBe(7);
    expect(wrapped(S.NullOr(S.Boolean).pipe(Secret()), true)).toBe(true);
    expect(wrapped(S.Array(S.String).pipe(Secret()), ["a"])).toEqual(["a"]);
    expect(wrapped(Config.pipe(Secret()), { id: "a", secret: "fixture" })).toEqual({
      id: "a",
      secret: Redacted.make("fixture"),
    });
  });

  test("wraps a sensitive scalar in a union arm and keeps the other arms' values", () => {
    const secret = Redacted.make("fixture");
    expect(wrapped(S.NullOr(Key), "fixture")).toEqual(secret);
    expect(wrapped(S.optional(S.NullOr(Key)), "fixture")).toEqual(secret);
    expect(wrapped(S.NullOr(Key), null)).toBe(null);
    const union = S.Union([Key, S.Number, Config]);
    expect(wrapped(union, "fixture")).toEqual(secret);
    expect(wrapped(union, 7)).toBe(7);
    expect(wrapped(union, { id: "a", secret: "fixture" })).toEqual({ id: "a", secret });
    expect(Redacted.isRedacted(wrapped(union, ["fixture"]))).toBe(true);
  });

  test("wraps a sensitive tuple element", () => {
    expect(wrapped(S.Tuple([S.String, Key]), ["name", "fixture"])).toEqual([
      "name",
      Redacted.make("fixture"),
    ]);
  });

  test("a log redacts a union arm and a tuple element", () => {
    const schema = S.Struct({ a: S.NullOr(Key), b: S.Tuple([S.String, Key]) });
    expect(redactParsed(schema.ast, { a: "fixture", b: ["name", "fixture"] })).toEqual({
      a: Redacted.make("fixture"),
      b: ["name", Redacted.make("fixture")],
    });
  });
});
