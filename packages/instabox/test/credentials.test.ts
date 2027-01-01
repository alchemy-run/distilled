import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { expect, expectTypeOf, test } from "vitest";
import {
  ApiBaseUrl,
  Credentials,
  CredentialsFromEnv,
  DEFAULT_API_BASE_URL,
  SessionCredentials,
  SessionCredentialsFromEnv,
  fromApiBaseUrl,
  fromApiKey,
  fromSessionAccessToken,
  requestHeaders,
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
  expect(actual._tag).toBe("ApiKey");
  if (actual._tag !== "ApiKey") throw new Error("Expected API-key credentials");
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

test("an explicit session layer supplies a single checked snapshot to both services", async () => {
  const accessToken = Redacted.make(decoy);
  const layer = fromSessionAccessToken({
    accessToken,
    apiBaseUrl: "https://api.example.test/proxy/",
  });
  expectTypeOf<Layer.Success<typeof layer>>().toEqualTypeOf<Credentials | SessionCredentials>();
  expectTypeOf<Layer.Success<ReturnType<typeof fromApiKey>>>().toEqualTypeOf<Credentials>();
  const { common, session, endpoint } = await Effect.runPromise(
    Effect.gen(function* () {
      const common = yield* read;
      const session = yield* Effect.flatten(SessionCredentials);
      const endpoint = yield* Effect.flatten(ApiBaseUrl);
      return { common, session, endpoint };
    }).pipe(Effect.provide(layer)),
  );
  expect(common).toBe(session);
  expect(session._tag).toBe("SessionAccess");
  expect(endpoint).toBe("https://api.example.test/proxy");
  expect(requestHeaders(session)).toEqual({ Authorization: `Bearer ${decoy}` });
  expect(JSON.stringify(session)).not.toContain(decoy);
});

test("the two env layers never select or fall back to the other credential", async () => {
  const sessionFromEnv = (values: Record<string, string>) =>
    Layer.provide(
      SessionCredentialsFromEnv,
      ConfigProvider.layer(ConfigProvider.fromUnknown(values)),
    );
  const values = {
    INSTABOX_API_KEY: decoy,
    INSTABOX_SESSION_ACCESS_TOKEN: "session-fixture",
  };
  const key = await Effect.runPromise(read.pipe(Effect.provide(fromEnv(values))));
  const session = await Effect.runPromise(read.pipe(Effect.provide(sessionFromEnv(values))));
  expect(requestHeaders(key)).toEqual({ "X-API-Key": decoy });
  expect(requestHeaders(session)).toEqual({ Authorization: "Bearer session-fixture" });
  const failure = await Effect.runPromise(
    Effect.flip(read.pipe(Effect.provide(sessionFromEnv({ INSTABOX_API_KEY: decoy })))),
  );
  expect(failure).toMatchObject({ _tag: "ConfigError", key: "INSTABOX_SESSION_ACCESS_TOKEN" });
});

test("public endpoint selection needs no credential", async () => {
  const endpoint = Effect.flatten(ApiBaseUrl);
  expect(await Effect.runPromise(endpoint)).toBe(DEFAULT_API_BASE_URL);
  expect(
    await Effect.runPromise(
      endpoint.pipe(Effect.provide(fromApiBaseUrl("https://fixture.example.test/base/"))),
    ),
  ).toBe("https://fixture.example.test/base");
  const failure = await Effect.runPromise(
    Effect.flip(
      endpoint.pipe(Effect.provide(fromApiBaseUrl("https://user:fixture@example.test/"))),
    ),
  );
  expect(failure._tag).toBe("ConfigError");
});
