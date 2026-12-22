/**
 * Grafana credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber).
 *
 * Grafana authenticates HTTP API requests with a service account token
 * (`Authorization: Bearer <token>`). The optional `X-Grafana-Org-Id` header
 * selects the organization the action applies to.
 *
 * `apiBaseUrl` is the instance origin. The legacy OpenAPI document's server
 * URL is `/api` and its paths are relative to that prefix, so the protocol
 * appends `/api` for those; the `/apis` routes start at the origin.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** Grafana OSS default listen address (the instance origin, not `/api`). */
export const DEFAULT_API_BASE_URL = "http://localhost:3000";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  readonly orgId?: number | string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "GrafanaCredentials",
  ) {}

/** Layer from a redacted service-account token + optional instance URL / org. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly orgId?: number | string;
}): Layer.Layer<Credentials> =>
  Layer.succeed(
    Credentials,
    Effect.succeed({
      token: config.apiKey,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      orgId: config.orgId,
    }),
  );

/**
 * Reads GRAFANA_TOKEN (required), GRAFANA_URL (optional instance origin),
 * and GRAFANA_ORG_ID (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const token = yield* EffectConfig.get("GRAFANA_TOKEN");

      if (!token) {
        return yield* new ConfigError({
          message: "GRAFANA_TOKEN environment variable is required",
        });
      }

      return {
        token: Redacted.make(token),
        apiBaseUrl: (yield* EffectConfig.get("GRAFANA_URL")) ?? DEFAULT_API_BASE_URL,
        orgId: yield* EffectConfig.get("GRAFANA_ORG_ID"),
      };
    }),
    (config) => Effect.succeed(config),
  ),
);
