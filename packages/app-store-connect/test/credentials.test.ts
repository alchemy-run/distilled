import { fromBase64 } from "@distilled.cloud/core/base64";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as AppStoreConnect from "../src/index.ts";
import { generateKey, ISSUER_ID, KEY_ID } from "./key.ts";

const token = Effect.gen(function* () {
  const { token } = yield* yield* AppStoreConnect.Credentials;
  return Redacted.value(token);
});

const parse = (jwt: string) => {
  const [header, claims, signature] = jwt.split(".") as [string, string, string];
  const bytes = (part: string) =>
    new Uint8Array(fromBase64(part.replaceAll("-", "+").replaceAll("_", "/"))!);
  const json = (part: string) => JSON.parse(new TextDecoder().decode(bytes(part)));
  return {
    header: json(header),
    claims: json(claims),
    signed: new TextEncoder().encode(`${header}.${claims}`),
    signature: bytes(signature),
  };
};

afterEach(() => {
  vi.useRealTimers();
});

describe("fromApiKey", () => {
  test("signs the token Apple documents for a team key", async () => {
    const { p8, publicKey } = await generateKey();
    const now = Math.floor(Date.now() / 1000);
    const jwt = parse(
      await token.pipe(
        Effect.provide(
          AppStoreConnect.fromApiKey({
            keyId: KEY_ID,
            issuerId: ISSUER_ID,
            privateKey: Redacted.make(p8),
          }),
        ),
        Effect.runPromise,
      ),
    );

    expect(jwt.header).toEqual({ alg: "ES256", kid: KEY_ID, typ: "JWT" });
    expect(jwt.claims).toEqual({
      iss: ISSUER_ID,
      iat: expect.any(Number),
      exp: expect.any(Number),
      aud: "appstoreconnect-v1",
    });
    expect(jwt.claims.iat).toBeLessThanOrEqual(now);
    expect(jwt.claims.exp).toBeGreaterThan(now);
    // Apple rejects a lifetime over 20 minutes.
    expect(jwt.claims.exp - jwt.claims.iat).toBeLessThanOrEqual(20 * 60);
    expect(
      await crypto.subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        publicKey,
        jwt.signature,
        jwt.signed,
      ),
    ).toBe(true);
  });

  test("an individual key has no issuer and signs as its user", async () => {
    const { p8 } = await generateKey();
    const { claims } = parse(
      await token.pipe(
        Effect.provide(
          AppStoreConnect.fromApiKey({ keyId: KEY_ID, privateKey: Redacted.make(p8) }),
        ),
        Effect.runPromise,
      ),
    );
    expect(claims.sub).toBe("user");
    expect(claims).not.toHaveProperty("iss");
  });

  test("reuses one token until shortly before it expires", async () => {
    const { p8 } = await generateKey();
    await Effect.gen(function* () {
      const burst = yield* Effect.all(
        Array.from({ length: 20 }, () => token),
        { concurrency: "unbounded" },
      );
      expect(new Set(burst).size).toBe(1);

      const start = Date.now();
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(start + 10 * 60_000);
      expect(yield* token).toBe(burst[0]!);

      vi.setSystemTime(start + 17 * 60_000);
      const next = yield* token;
      expect(next).not.toBe(burst[0]!);
      expect(parse(next).claims.exp * 1000).toBeGreaterThan(Date.now());
    }).pipe(
      Effect.provide(AppStoreConnect.fromApiKey({ keyId: KEY_ID, privateKey: Redacted.make(p8) })),
      Effect.runPromise,
    );
  });

  test("reads a key whose line breaks are escaped or gone", async () => {
    const { p8 } = await generateKey();
    for (const privateKey of [p8.replaceAll("\n", "\\n"), p8.replaceAll("\n", "")]) {
      const jwt = await token.pipe(
        Effect.provide(
          AppStoreConnect.fromApiKey({ keyId: KEY_ID, privateKey: Redacted.make(privateKey) }),
        ),
        Effect.runPromise,
      );
      expect(jwt.split(".")).toHaveLength(3);
    }
  });

  test("a key that cannot sign fails when the layer is built, without quoting it", async () => {
    for (const privateKey of ["not a key", "", btoa("not a key either")]) {
      const error = await token.pipe(
        Effect.provide(
          AppStoreConnect.fromApiKey({ keyId: KEY_ID, privateKey: Redacted.make(privateKey) }),
        ),
        Effect.flip,
        Effect.runPromise,
      );
      expect(error._tag).toBe("ConfigError");
      expect(error.message).toContain(KEY_ID);
      if (privateKey) expect(error.message).not.toContain(privateKey);
    }
  });

  test("a malformed base URL fails when the layer is built", async () => {
    const { p8 } = await generateKey();
    const error = await token.pipe(
      Effect.provide(
        AppStoreConnect.fromApiKey({
          keyId: KEY_ID,
          privateKey: Redacted.make(p8),
          apiBaseUrl: "api.appstoreconnect.apple.com",
        }),
      ),
      Effect.flip,
      Effect.runPromise,
    );
    expect(error._tag).toBe("ConfigError");
  });
});

describe("CredentialsFromEnv", () => {
  const withEnv = (env: Record<string, string>) =>
    token.pipe(
      Effect.provide(AppStoreConnect.CredentialsFromEnv),
      Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env }))),
    );

  test("reads the key from the environment", async () => {
    const { p8 } = await generateKey();
    const jwt = await withEnv({
      APP_STORE_CONNECT_KEY_ID: KEY_ID,
      APP_STORE_CONNECT_ISSUER_ID: ISSUER_ID,
      APP_STORE_CONNECT_PRIVATE_KEY: p8,
    }).pipe(Effect.runPromise);
    expect(parse(jwt).header.kid).toBe(KEY_ID);
    expect(parse(jwt).claims.iss).toBe(ISSUER_ID);
  });

  test("names the variable that is missing", async () => {
    const error = await withEnv({ APP_STORE_CONNECT_KEY_ID: KEY_ID }).pipe(
      Effect.flip,
      Effect.runPromise,
    );
    expect(error).toMatchObject({ _tag: "ConfigError", key: "APP_STORE_CONNECT_PRIVATE_KEY" });
  });
});
