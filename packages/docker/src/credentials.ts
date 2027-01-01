/**
 * Docker credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). The Engine API is typically unauthenticated over a
 * local socket or TCP port; an optional bearer token covers TLS-proxied
 * remotes. Registry auth is a per-call `X-Registry-Auth` header, not a
 * credential here.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "http://localhost/v1.57";

export interface Config {
  readonly apiKey?: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "DockerCredentials",
  ) {}

/** Layer from an optional API key + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey?: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Docker apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          apiKey: config.apiKey,
          apiBaseUrl,
        }),
    ),
  );

/**
 * Reads DOCKER_API_KEY (optional) and DOCKER_API_BASE_URL (optional).
 * Defaults to {@link DEFAULT_API_BASE_URL} with no Authorization header.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.gen(function* () {
    const apiKey = yield* EffectConfig.get("DOCKER_API_KEY");
    return Effect.succeed({
      apiKey: apiKey ? Redacted.make(apiKey) : undefined,
      apiBaseUrl: yield* checkBaseUrl(
        "DOCKER_API_BASE_URL",
        (yield* EffectConfig.get("DOCKER_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
      ),
    });
  }),
);
