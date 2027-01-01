/**
 * Argo CD credentials -- hand-written.
 *
 * API-compatible port of the distilled v0 credentials module: the
 * `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber).
 *
 * Argo CD authenticates HTTP API requests with a bearer token
 * (`Authorization: Bearer <token>`), typically obtained from
 * `POST /api/v1/session`. Paths in the published Swagger document already
 * include the `/api/v1` prefix, so `apiBaseUrl` is the instance origin.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** Common local Argo CD listen address (the instance origin, not `/api/v1`). */
export const DEFAULT_API_BASE_URL = "https://localhost:8080";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "ArgocdCredentials",
  ) {}

/** Layer from a redacted bearer token + optional instance URL. */
export const fromToken = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Argocd apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          token: config.token,
          apiBaseUrl,
        }),
    ),
  );

/**
 * Reads ARGOCD_TOKEN (required) and ARGOCD_SERVER (optional instance origin).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const token = yield* EffectConfig.get("ARGOCD_TOKEN");

      if (!token) {
        return yield* new ConfigError({
          message: "ARGOCD_TOKEN environment variable is required",
        });
      }

      return {
        token: Redacted.make(token),
        apiBaseUrl: yield* checkBaseUrl(
          "ARGOCD_SERVER",
          (yield* EffectConfig.get("ARGOCD_SERVER")) ?? DEFAULT_API_BASE_URL,
        ),
      };
    }),
    (config) => Effect.succeed(config),
  ),
);
