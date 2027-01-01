/**
 * Plaid credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). Plaid authenticates with `PLAID-CLIENT-ID`,
 * `PLAID-SECRET`, and `Plaid-Version` headers.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://sandbox.plaid.com";
export const DEFAULT_PLAID_VERSION = "2020-09-14";

const ENV_BASE_URLS: Record<string, string> = {
  sandbox: "https://sandbox.plaid.com",
  development: "https://development.plaid.com",
  production: "https://production.plaid.com",
};

export interface Config {
  readonly clientId: string;
  readonly secret: Redacted.Redacted<string>;
  readonly plaidVersion: string;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()("PlaidCredentials") {}

const resolveBaseUrl = (config: {
  readonly apiBaseUrl?: string;
  readonly env?: string;
}): string => {
  if (config.apiBaseUrl !== undefined) return config.apiBaseUrl;
  if (config.env !== undefined) {
    return ENV_BASE_URLS[config.env] ?? DEFAULT_API_BASE_URL;
  }
  return DEFAULT_API_BASE_URL;
};

/** Layer from a client id + secret + optional version/base URL/env. */
export const fromApiKey = (config: {
  readonly clientId: string;
  readonly secret: Redacted.Redacted<string>;
  readonly plaidVersion?: string;
  readonly apiBaseUrl?: string;
  readonly env?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(checkBaseUrl("Plaid apiBaseUrl", resolveBaseUrl(config)), (apiBaseUrl) =>
      Effect.succeed({
        clientId: config.clientId,
        secret: config.secret,
        plaidVersion: config.plaidVersion ?? DEFAULT_PLAID_VERSION,
        apiBaseUrl,
      }),
    ),
  );

/**
 * Reads PLAID_CLIENT_ID, PLAID_SECRET, and optional PLAID_VERSION / env URL.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const clientId = yield* EffectConfig.get("PLAID_CLIENT_ID");
      const secret = yield* EffectConfig.get("PLAID_SECRET");

      if (!clientId || !secret) {
        return yield* new ConfigError({
          message: "PLAID_CLIENT_ID and PLAID_SECRET environment variables are required",
        });
      }

      return {
        clientId,
        secret: Redacted.make(secret),
        plaidVersion: (yield* EffectConfig.get("PLAID_VERSION")) ?? DEFAULT_PLAID_VERSION,
        apiBaseUrl: yield* checkBaseUrl(
          "PLAID_API_BASE_URL",
          resolveBaseUrl({
            apiBaseUrl: yield* EffectConfig.get("PLAID_API_BASE_URL"),
            env: yield* EffectConfig.get("PLAID_ENV"),
          }),
        ),
      };
    }),
    (config) => Effect.succeed(config),
  ),
);

/** Auth headers for a resolved credentials config. */
export const formatHeaders = (config: Config): Record<string, string> => ({
  "PLAID-CLIENT-ID": config.clientId,
  "PLAID-SECRET": Redacted.value(config.secret),
  "Plaid-Version": config.plaidVersion,
});
