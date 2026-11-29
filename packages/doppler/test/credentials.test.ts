import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import {
  Credentials,
  CredentialsFromEnv,
  DEFAULT_API_BASE_URL,
  fromApiKey,
} from "../src/credentials.ts";

const read = (env: Record<string, string>) =>
  Effect.flatten(Credentials).pipe(
    Effect.provide(CredentialsFromEnv),
    Effect.provideService(
      ConfigProvider.ConfigProvider,
      ConfigProvider.fromEnv({ env, preserveEmptyStrings: true }),
    ),
  );

describe("Doppler credentials", () => {
  test("validates explicitly supplied credentials when the layer is built", async () => {
    const config = await Effect.runPromise(
      Effect.flatten(Credentials).pipe(
        Effect.provide(
          fromApiKey({
            apiKey: Redacted.make("fixture"),
            apiBaseUrl: "http://localhost:8080/doppler",
          }),
        ),
      ),
    );
    expect(Redacted.value(config.apiKey)).toBe("fixture");
    expect(config.apiBaseUrl).toBe("http://localhost:8080/doppler");
  });

  test.each([
    "",
    "fixture token",
    "fixture\n",
    "fixture\r\nInjected: value",
    "fixture\u0000",
    "fixture\u007f",
    "fixture\u{1f600}",
    // Untyped JavaScript callers must not accidentally pass regex coercion.
    123 as unknown as string,
  ])("rejects an invalid token during layer setup", async (token) => {
    const result = await Effect.runPromise(
      Effect.flip(
        Effect.flatten(Credentials).pipe(
          Effect.provide(fromApiKey({ apiKey: Redacted.make(token) })),
        ),
      ),
    );
    expect(result).toMatchObject({ _tag: "ConfigError" });
    expect(result.message).toBe(
      "Doppler API token must contain only non-empty printable ASCII without whitespace",
    );
  });

  test.each([
    "relative",
    "https:doppler.invalid",
    "https:/doppler.invalid",
    "https:///doppler.invalid",
    "https://doppler.invalid\\prefix",
    "https://doppler.in\nvalid",
    "https://doppler.invalid:65536",
    "https://[invalid]",
    "ftp://doppler.invalid",
    "https://user:fixture@doppler.invalid",
    "https://@doppler.invalid",
    "https://:@doppler.invalid",
    "https://doppler.invalid?token=fixture",
    "https://doppler.invalid#fixture",
    "https://doppler.invalid?",
    "https://doppler.invalid#",
  ])("rejects unsafe or invalid endpoint configuration without exposing it", async (url) => {
    const result = await Effect.runPromise(
      Effect.flip(
        Effect.flatten(Credentials).pipe(
          Effect.provide(fromApiKey({ apiKey: Redacted.make("fixture"), apiBaseUrl: url })),
        ),
      ),
    );
    expect(result).toMatchObject({ _tag: "ConfigError" });
    expect(result.message).not.toContain(url);
    expect(result.message).not.toContain("fixture");
  });

  test("rejects an unavailable redacted token as a typed setup failure", async () => {
    const token = Redacted.make("fixture");
    Redacted.wipeUnsafe(token);
    const result = await Effect.runPromise(
      Effect.flip(Effect.flatten(Credentials).pipe(Effect.provide(fromApiKey({ apiKey: token })))),
    );
    expect(result).toMatchObject({
      _tag: "ConfigError",
      message: "Doppler API token is unavailable",
    });
  });

  test("rejects a non-string endpoint even when coercion produces a valid URL", async () => {
    const apiBaseUrl = { toString: () => "https://doppler.invalid" } as unknown as string;
    const result = await Effect.runPromise(
      Effect.flip(
        Effect.flatten(Credentials).pipe(
          Effect.provide(fromApiKey({ apiKey: Redacted.make("fixture"), apiBaseUrl })),
        ),
      ),
    );
    expect(result).toMatchObject({ _tag: "ConfigError" });
  });

  test.each([
    ["https://doppler.invalid/", "https://doppler.invalid"],
    ["https://doppler.invalid/prefix///", "https://doppler.invalid/prefix"],
    ["https://doppler.invalid/@prefix/", "https://doppler.invalid/@prefix"],
    ["http://[::1]:8080/prefix/", "http://[::1]:8080/prefix"],
  ])("normalizes the endpoint while preserving path prefixes", async (url, expected) => {
    const config = await Effect.runPromise(
      Effect.flatten(Credentials).pipe(
        Effect.provide(fromApiKey({ apiKey: Redacted.make("fixture"), apiBaseUrl: url })),
      ),
    );
    expect(config.apiBaseUrl).toBe(expected);
  });

  test("uses the provided configuration source and prefers DOPPLER_TOKEN", async () => {
    const config = await Effect.runPromise(
      read({
        DOPPLER_TOKEN: "fixture-primary",
        DOPPLER_API_KEY: "fixture-fallback",
        DOPPLER_API_BASE_URL: "https://doppler.invalid",
      }),
    );
    expect(Redacted.value(config.apiKey)).toBe("fixture-primary");
    expect(config.apiBaseUrl).toBe("https://doppler.invalid");
  });

  test("uses the fallback API key and default URL when the primary token is absent", async () => {
    const config = await Effect.runPromise(read({ DOPPLER_API_KEY: "fixture-fallback" }));
    expect(Redacted.value(config.apiKey)).toBe("fixture-fallback");
    expect(config.apiBaseUrl).toBe(DEFAULT_API_BASE_URL);
  });

  test("preserves the missing configuration key in the typed setup error", async () => {
    expect(await Effect.runPromise(Effect.flip(read({})))).toMatchObject({
      _tag: "ConfigError",
      key: "DOPPLER_API_KEY",
      message: "DOPPLER_TOKEN (or DOPPLER_API_KEY) environment variable is required",
    });
  });

  test("does not fall back from an explicitly empty token", async () => {
    expect(
      await Effect.runPromise(
        Effect.flip(read({ DOPPLER_TOKEN: "", DOPPLER_API_KEY: "fixture-fallback" })),
      ),
    ).toMatchObject({ _tag: "ConfigError" });
  });

  test("reports an unreadable configuration source as a typed setup failure", async () => {
    const provider = ConfigProvider.make(() =>
      Effect.fail(new ConfigProvider.SourceError({ message: "fixture source unavailable" })),
    );
    const error = await Effect.runPromise(
      Effect.flip(
        Effect.flatten(Credentials).pipe(
          Effect.provide(CredentialsFromEnv),
          Effect.provideService(ConfigProvider.ConfigProvider, provider),
        ),
      ),
    );
    expect(error).toMatchObject({
      _tag: "ConfigError",
      message: "Unable to read Doppler credential configuration",
    });
  });
});
