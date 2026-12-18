import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import {
  Credentials,
  CredentialsFromEnv,
  DEFAULT_API_BASE_URL,
  SpritesCredentials,
  SpritesCredentialsFromEnv,
} from "../src/credentials.ts";
import { ConfigError } from "../src/errors.ts";

const withEnv = (env: Record<string, string>) =>
  Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromEnv({ env }));

const brokenProvider = ConfigProvider.make(() =>
  Effect.fail(new ConfigProvider.SourceError({ message: "vault unreachable" })),
);

describe("CredentialsFromEnv", () => {
  test("reads FLY_API_TOKEN as Redacted and normalizes FLY_API_HOSTNAME", async () => {
    const config = await Effect.runPromise(
      Credentials.pipe(
        Effect.flatten,
        Effect.provide(CredentialsFromEnv),
        withEnv({
          FLY_API_TOKEN: "fm2_test_token",
          FLY_API_HOSTNAME: "https://custom.fly.dev/v1/",
        }),
      ),
    );
    expect(Redacted.isRedacted(config.apiKey)).toBe(true);
    expect(Redacted.value(config.apiKey)).toBe("fm2_test_token");
    expect(config.apiBaseUrl).toBe("https://custom.fly.dev");
  });

  test("falls back to FLY_IO_API_KEY when FLY_API_TOKEN is unset", async () => {
    const config = await Effect.runPromise(
      Credentials.pipe(
        Effect.flatten,
        Effect.provide(CredentialsFromEnv),
        withEnv({ FLY_IO_API_KEY: "legacy_token" }),
      ),
    );
    expect(Redacted.value(config.apiKey)).toBe("legacy_token");
    expect(config.apiBaseUrl).toBe(DEFAULT_API_BASE_URL);
  });

  test("fails with ConfigError when both FLY_API_TOKEN and FLY_IO_API_KEY are missing", async () => {
    const error = await Effect.runPromise(
      Credentials.pipe(Effect.provide(CredentialsFromEnv), withEnv({}), Effect.flip),
    );
    expect(error).toBeInstanceOf(ConfigError);
    expect(error.message).toContain("FLY_API_TOKEN");
  });

  for (const blank of ["   ", "\t\n"]) {
    test(`rejects whitespace-only FLY_API_TOKEN (${JSON.stringify(blank)}) with ConfigError`, async () => {
      const error = await Effect.runPromise(
        Credentials.pipe(
          Effect.provide(CredentialsFromEnv),
          withEnv({ FLY_API_TOKEN: blank }),
          Effect.flip,
        ),
      );
      expect(error).toBeInstanceOf(ConfigError);
      expect(error.message).toContain("empty");
    });
  }

  test("rejects empty string FLY_API_TOKEN from process.env with ConfigError", async () => {
    const prevToken = process.env.FLY_API_TOKEN;
    const prevKey = process.env.FLY_IO_API_KEY;
    try {
      process.env.FLY_API_TOKEN = "";
      delete process.env.FLY_IO_API_KEY;
      const error = await Effect.runPromise(
        Credentials.pipe(Effect.provide(CredentialsFromEnv), Effect.flip),
      );
      expect(error).toBeInstanceOf(ConfigError);
      expect(error.message).toContain("empty");
    } finally {
      if (prevToken === undefined) delete process.env.FLY_API_TOKEN;
      else process.env.FLY_API_TOKEN = prevToken;
      if (prevKey === undefined) delete process.env.FLY_IO_API_KEY;
      else process.env.FLY_IO_API_KEY = prevKey;
    }
  });

  test("rejects blank FLY_IO_API_KEY fallback with ConfigError", async () => {
    const error = await Effect.runPromise(
      Credentials.pipe(
        Effect.provide(CredentialsFromEnv),
        withEnv({ FLY_IO_API_KEY: "   " }),
        Effect.flip,
      ),
    );
    expect(error).toBeInstanceOf(ConfigError);
    expect(error.message).toContain("empty");
  });

  test("propagates ConfigProvider SourceError without swallowing it", async () => {
    const error = await Effect.runPromise(
      Credentials.pipe(
        Effect.provide(CredentialsFromEnv),
        Effect.provideService(ConfigProvider.ConfigProvider, brokenProvider),
        Effect.flip,
      ),
    );
    expect(error._tag).toBe("SourceError");
    expect(error.message).toBe("vault unreachable");
  });
});

describe("SpritesCredentialsFromEnv", () => {
  test("reads SPRITES_TOKEN as Redacted", async () => {
    const config = await Effect.runPromise(
      SpritesCredentials.pipe(
        Effect.flatten,
        Effect.provide(SpritesCredentialsFromEnv),
        withEnv({ SPRITES_TOKEN: "org/id/tid/secret" }),
      ),
    );
    expect(Redacted.isRedacted(config.token)).toBe(true);
    expect(Redacted.value(config.token)).toBe("org/id/tid/secret");
  });

  test("rejects missing or whitespace-only SPRITES_TOKEN with ConfigError", async () => {
    const missing = await Effect.runPromise(
      SpritesCredentials.pipe(Effect.provide(SpritesCredentialsFromEnv), withEnv({}), Effect.flip),
    );
    expect(missing).toBeInstanceOf(ConfigError);

    const blank = await Effect.runPromise(
      SpritesCredentials.pipe(
        Effect.provide(SpritesCredentialsFromEnv),
        withEnv({ SPRITES_TOKEN: "  \t " }),
        Effect.flip,
      ),
    );
    expect(blank).toBeInstanceOf(ConfigError);
    expect(blank.message).toContain("empty");
  });

  test("propagates ConfigProvider SourceError without swallowing it", async () => {
    const error = await Effect.runPromise(
      SpritesCredentials.pipe(
        Effect.provide(SpritesCredentialsFromEnv),
        Effect.provideService(ConfigProvider.ConfigProvider, brokenProvider),
        Effect.flip,
      ),
    );
    expect(error._tag).toBe("SourceError");
    expect(error.message).toBe("vault unreachable");
  });
});
