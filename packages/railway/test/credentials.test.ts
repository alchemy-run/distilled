import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import {
  Credentials,
  CredentialsFromEnv,
  CredentialsFromApiToken,
  CredentialsFromProjectToken,
  DEFAULT_API_BASE_URL,
} from "../src/credentials.ts";

const resolveWithProvider = (provider: ConfigProvider.ConfigProvider) =>
  Effect.gen(function* () {
    const resolve = yield* Credentials;
    return yield* resolve;
  }).pipe(
    Effect.provide(CredentialsFromEnv),
    Effect.provideService(ConfigProvider.ConfigProvider, provider),
  );

const resolveEnv = (env: Record<string, string>) =>
  resolveWithProvider(ConfigProvider.fromEnv({ env }));

const resolveLayer = (layer: ReturnType<typeof CredentialsFromApiToken>) =>
  Effect.runPromise(
    Effect.gen(function* () {
      const resolve = yield* Credentials;
      return yield* resolve;
    }).pipe(Effect.provide(layer)),
  );

describe("CredentialsFromEnv", () => {
  test("reads RAILWAY_API_TOKEN as an account token", async () => {
    const config = await Effect.runPromise(resolveEnv({ RAILWAY_API_TOKEN: "acct-token" }));
    expect(Redacted.value(config.token)).toBe("acct-token");
    expect(config.tokenKind).toBe("account");
    expect(config.apiBaseUrl).toBe(DEFAULT_API_BASE_URL);
  });

  test("reads RAILWAY_TOKEN as a project token", async () => {
    const config = await Effect.runPromise(resolveEnv({ RAILWAY_TOKEN: "proj-token" }));
    expect(Redacted.value(config.token)).toBe("proj-token");
    expect(config.tokenKind).toBe("project");
  });

  test("prefers RAILWAY_TOKEN over RAILWAY_API_TOKEN when both are set", async () => {
    const config = await Effect.runPromise(
      resolveEnv({ RAILWAY_API_TOKEN: "acct-token", RAILWAY_TOKEN: "proj-token" }),
    );
    expect(Redacted.value(config.token)).toBe("proj-token");
    expect(config.tokenKind).toBe("project");
  });

  test("ignores RAILWAY_PROJECT_TOKEN", async () => {
    const config = await Effect.runPromise(
      resolveEnv({ RAILWAY_PROJECT_TOKEN: "old-proj-token", RAILWAY_API_TOKEN: "acct-token" }),
    );
    expect(Redacted.value(config.token)).toBe("acct-token");
    expect(config.tokenKind).toBe("account");
  });

  test("uses RAILWAY_API_URL, and the default host when it is blank", async () => {
    const blank = await Effect.runPromise(
      resolveEnv({ RAILWAY_API_TOKEN: "acct-token", RAILWAY_API_URL: "  " }),
    );
    expect(blank.apiBaseUrl).toBe(DEFAULT_API_BASE_URL);
    const custom = await Effect.runPromise(
      resolveEnv({ RAILWAY_API_TOKEN: "acct-token", RAILWAY_API_URL: "https://custom.example" }),
    );
    expect(custom.apiBaseUrl).toBe("https://custom.example");
  });

  test("fails with ConfigError when neither token variable is set", async () => {
    const error = await Effect.runPromise(
      resolveEnv({ RAILWAY_PROJECT_TOKEN: "old" }).pipe(Effect.flip),
    );
    expect(error._tag).toBe("ConfigError");
    expect(error.message).toContain("RAILWAY_API_TOKEN");
    expect(error.message).toContain("RAILWAY_TOKEN");
  });

  test("surfaces ConfigProvider SourceError instead of masking it as missing token", async () => {
    const failing = ConfigProvider.make(() =>
      Effect.fail(new ConfigProvider.SourceError({ message: "secret store unavailable" })),
    );
    const error = await Effect.runPromise(resolveWithProvider(failing).pipe(Effect.flip));
    expect(error._tag).toBe("ConfigError");
    expect(error.message).toContain("secret store unavailable");
    expect(error.message).not.toContain("Railway credentials not found");
  });
});

describe("CredentialsFromProjectToken / CredentialsFromApiToken", () => {
  test("CredentialsFromProjectToken sends a project token", async () => {
    const config = await resolveLayer(
      CredentialsFromProjectToken({
        token: Redacted.make("proj"),
        apiBaseUrl: "https://api.example",
      }),
    );
    expect(Redacted.value(config.token)).toBe("proj");
    expect(config.tokenKind).toBe("project");
    expect(config.apiBaseUrl).toBe("https://api.example");
  });

  test("CredentialsFromApiToken sends an account token on the default host", async () => {
    const config = await resolveLayer(CredentialsFromApiToken({ token: Redacted.make("acct") }));
    expect(Redacted.value(config.token)).toBe("acct");
    expect(config.tokenKind).toBe("account");
    expect(config.apiBaseUrl).toBe(DEFAULT_API_BASE_URL);
  });
});
