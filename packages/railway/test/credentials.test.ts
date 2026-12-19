import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import {
  Credentials,
  CredentialsFromEnv,
  CredentialsFromToken,
  DEFAULT_API_BASE_URL,
  toConfig,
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

describe("CredentialsFromEnv", () => {
  test("reads RAILWAY_API_TOKEN as an account token", async () => {
    const config = await Effect.runPromise(resolveEnv({ RAILWAY_API_TOKEN: "  acct-token  " }));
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
      resolveEnv({
        RAILWAY_API_TOKEN: "acct-token",
        RAILWAY_TOKEN: "proj-token",
      }),
    );
    expect(Redacted.value(config.token)).toBe("proj-token");
    expect(config.tokenKind).toBe("project");
  });

  test("fails with MOVED_PROJECT_TOKEN when RAILWAY_PROJECT_TOKEN is set without RAILWAY_TOKEN", async () => {
    const error = await Effect.runPromise(
      resolveEnv({
        RAILWAY_PROJECT_TOKEN: "old-proj-token",
        RAILWAY_API_TOKEN: "acct-token",
      }).pipe(Effect.flip),
    );
    expect(error._tag).toBe("ConfigError");
    expect(error.message).toBe(
      "RAILWAY_PROJECT_TOKEN is no longer read; put the project token in RAILWAY_TOKEN.",
    );
  });

  test("allows RAILWAY_TOKEN even when RAILWAY_PROJECT_TOKEN is also set", async () => {
    const config = await Effect.runPromise(
      resolveEnv({
        RAILWAY_TOKEN: "proj-token",
        RAILWAY_PROJECT_TOKEN: "old-proj-token",
      }),
    );
    expect(Redacted.value(config.token)).toBe("proj-token");
    expect(config.tokenKind).toBe("project");
  });

  test("treats empty and whitespace-only variables as unset", async () => {
    const config = await Effect.runPromise(
      resolveEnv({
        RAILWAY_TOKEN: "   ",
        RAILWAY_PROJECT_TOKEN: "\t",
        RAILWAY_API_TOKEN: "acct-token",
        RAILWAY_API_URL: "  ",
      }),
    );
    expect(Redacted.value(config.token)).toBe("acct-token");
    expect(config.tokenKind).toBe("account");
    expect(config.apiBaseUrl).toBe(DEFAULT_API_BASE_URL);

    const customUrl = await Effect.runPromise(
      resolveEnv({
        RAILWAY_API_TOKEN: "acct-token",
        RAILWAY_API_URL: "  https://custom.railway.example  ",
      }),
    );
    expect(customUrl.apiBaseUrl).toBe("https://custom.railway.example");
  });

  test("fails with ConfigError when neither token variable is set", async () => {
    const error = await Effect.runPromise(resolveEnv({ RAILWAY_TOKEN: "  " }).pipe(Effect.flip));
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

describe("CredentialsFromToken / toConfig", () => {
  test("trims the token and defaults blank apiBaseUrl", async () => {
    const config = toConfig({
      token: Redacted.make("  my-token  "),
      tokenKind: "account",
      apiBaseUrl: "   ",
    });
    expect(Redacted.value(config.token)).toBe("my-token");
    expect(config.tokenKind).toBe("account");
    expect(config.apiBaseUrl).toBe(DEFAULT_API_BASE_URL);

    const resolved = await Effect.runPromise(
      Effect.gen(function* () {
        const resolve = yield* Credentials;
        return yield* resolve;
      }).pipe(
        Effect.provide(
          CredentialsFromToken({
            token: Redacted.make("proj"),
            tokenKind: "project",
            apiBaseUrl: "https://api.example",
          }),
        ),
      ),
    );
    expect(Redacted.value(resolved.token)).toBe("proj");
    expect(resolved.tokenKind).toBe("project");
    expect(resolved.apiBaseUrl).toBe("https://api.example");
  });
});
