/**
 * OpenCode credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). `opencode serve` defaults to an unauthenticated
 * local HTTP server; set `OPENCODE_SERVER_PASSWORD` to protect it with HTTP
 * basic auth (username defaults to `opencode`).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "http://127.0.0.1:4096";
export const DEFAULT_USERNAME = "opencode";

export interface Config {
  readonly username: string;
  readonly password?: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "OpencodeCredentials",
  ) {}

/** Layer from an optional password + optional base URL. */
export const fromPassword = (config: {
  readonly password?: Redacted.Redacted<string>;
  readonly username?: string;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Opencode apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          username: config.username ?? DEFAULT_USERNAME,
          password: config.password !== undefined ? config.password : undefined,
          apiBaseUrl,
        }),
    ),
  );

/**
 * Reads OPENCODE_SERVER_PASSWORD (optional), OPENCODE_SERVER_USERNAME
 * (optional, default {@link DEFAULT_USERNAME}), and OPENCODE_API_BASE_URL
 * (optional). Defaults to {@link DEFAULT_API_BASE_URL} with no
 * Authorization header.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.gen(function* () {
    const username = (yield* EffectConfig.get("OPENCODE_SERVER_USERNAME")) ?? DEFAULT_USERNAME;
    const password = yield* EffectConfig.get("OPENCODE_SERVER_PASSWORD");
    return Effect.succeed({
      username,
      password: password ? Redacted.make(password) : undefined,
      apiBaseUrl: yield* checkBaseUrl(
        "OPENCODE_API_BASE_URL",
        (yield* EffectConfig.get("OPENCODE_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
      ),
    });
  }),
);
