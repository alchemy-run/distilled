/**
 * OVH credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). OVH REST accepts an OAuth2 access token as
 * `Authorization: Bearer <token>` (`OVH_ACCESS_TOKEN`); callers hand an
 * already-fetched token, or get one with `OvhOAuth.endpoint(...)`
 * (`@distilled.cloud/ovh/OAuth`): a user sign-in or a service account.
 * Application-key request signing is not modelled here -- `restProtocol`
 * injects static headers only.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** OVH Europe API root (v1 / 1.0). Override for CA/US or v2 APIs. */
export const DEFAULT_API_BASE_URL = "https://eu.api.ovh.com/1.0";

/** Named regional endpoints the official clients recognise. */
export const ENDPOINTS = {
  "ovh-eu": "https://eu.api.ovh.com/1.0",
  "ovh-us": "https://api.us.ovhcloud.com/1.0",
  "ovh-ca": "https://ca.api.ovh.com/1.0",
} as const;

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

/** `OvhOAuth.endpoint(...).credentials` fails with `TokenError` when it can't get or refresh the token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "OvhCredentials",
  ) {}

const baseUrlFromEnv = /*@__PURE__*/ Effect.gen(function* () {
  const explicit = yield* EffectConfig.get("OVH_API_BASE_URL");
  if (explicit) return explicit;
  const endpoint = yield* EffectConfig.get("OVH_ENDPOINT");
  if (endpoint && endpoint in ENDPOINTS) {
    return ENDPOINTS[endpoint as keyof typeof ENDPOINTS];
  }
  return DEFAULT_API_BASE_URL;
});

/** Layer from a redacted access token + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Ovh apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          apiKey: config.apiKey,
          apiBaseUrl,
        }),
    ),
  );

/**
 * Reads OVH_ACCESS_TOKEN (required) and OVH_API_BASE_URL / OVH_ENDPOINT.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey = yield* EffectConfig.get("OVH_ACCESS_TOKEN");

      if (!apiKey) {
        return yield* new ConfigError({
          message: "OVH_ACCESS_TOKEN environment variable is required",
        });
      }

      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl: yield* checkBaseUrl("OVH_API_BASE_URL", yield* baseUrlFromEnv),
      };
    }),
    (config) => Effect.succeed(config),
  ),
);
