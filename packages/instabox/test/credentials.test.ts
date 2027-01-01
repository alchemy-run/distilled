import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { expect, test } from "vitest";
import {
  Credentials,
  CredentialsFromEnv,
  DEFAULT_API_BASE_URL,
  fromApiKey,
} from "../src/credentials.ts";

const read = Effect.flatten(Credentials);
const decoy = "fixture-api-key";
const fromEnv = (values: Record<string, string>) =>
  Layer.provide(CredentialsFromEnv, ConfigProvider.layer(ConfigProvider.fromUnknown(values)));

test("reads the official env variables through the caller's ConfigProvider", async () => {
  const actual = await Effect.runPromise(
    read.pipe(
      Effect.provide(
        fromEnv({
          INSTABOX_API_KEY: decoy,
          INSTABOX_API_URL: "https://api.example.test/proxy/",
        }),
      ),
    ),
  );
  expect(String(actual.apiKey)).not.toContain(decoy);
  expect(Redacted.value(actual.apiKey)).toBe(decoy);
  expect(actual.apiBaseUrl).toBe("https://api.example.test/proxy");
});

test("defaults to the documented API origin, without duplicating /v1", async () => {
  const actual = await Effect.runPromise(
    read.pipe(Effect.provide(fromApiKey({ apiKey: Redacted.make(decoy) }))),
  );
  expect(actual.apiBaseUrl).toBe(DEFAULT_API_BASE_URL);
});

test.each(["", " ", "abc\r\nxyz", "\u0000", "nonascii-α"])(
  "rejects malformed header tokens at setup",
  async (value) => {
    const failure = await Effect.runPromise(
      Effect.flip(read.pipe(Effect.provide(fromApiKey({ apiKey: Redacted.make(value) })))),
    );
    expect(failure._tag).toBe("ConfigError");
  },
);

test.each([
  "ftp://example.test",
  "https://user:fixture-api-key@example.test",
  "https://example.test/?q=fixture-api-key",
  "https://example.test/#fragment",
  "relative",
])("rejects an invalid endpoint without reflecting credentials", async (apiBaseUrl) => {
  const failure = await Effect.runPromise(
    Effect.flip(
      read.pipe(Effect.provide(fromApiKey({ apiKey: Redacted.make(decoy), apiBaseUrl }))),
    ),
  );
  expect(failure._tag).toBe("ConfigError");
  expect(failure.message).not.toContain(decoy);
});

test("missing env key is a typed setup failure", async () => {
  const failure = await Effect.runPromise(Effect.flip(read.pipe(Effect.provide(fromEnv({})))));
  expect(failure._tag).toBe("ConfigError");
  expect(failure.key).toBe("INSTABOX_API_KEY");
});

test("an already wiped Redacted value fails at setup", async () => {
  const key = Redacted.make(decoy);
  Redacted.wipeUnsafe(key);
  const failure = await Effect.runPromise(
    Effect.flip(read.pipe(Effect.provide(fromApiKey({ apiKey: key })))),
  );
  expect(failure._tag).toBe("ConfigError");
});
