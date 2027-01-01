/**
 * Hetzner Cloud credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token, apiBaseUrl }` per request; the
 * protocol formats the `Authorization: Bearer <token>` header from it.
 * The token is a Hetzner Cloud API token, created per PROJECT in the Cloud
 * Console -- there is no account-wide token, so a token IS the project scope
 * and no project/tenant field rides on the requests.
 *
 * A token is issued read-write or read-only; a read-only token answers any
 * non-GET request with `403 token_readonly` (surfaced as `Forbidden`).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/**
 * Hetzner Cloud's API root. The version is a PATH segment rather than a
 * header, so it belongs to the base URL: the generated operations carry
 * version-less routes (`/servers`, `/volumes/{id}`).
 */
export const DEFAULT_API_BASE_URL = "https://api.hetzner.cloud/v1";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "HetznerCredentials",
  ) {}

const envConfig = /*@__PURE__*/ EffectConfig.all({
  // `HCLOUD_TOKEN` / `HCLOUD_ENDPOINT` are what the `hcloud` CLI, the
  // Terraform provider and the official Go library read.
  token: /*@__PURE__*/ EffectConfig.String("HCLOUD_TOKEN"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("HCLOUD_ENDPOINT").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.flatMap(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () =>
          new ConfigError({
            message: "HCLOUD_TOKEN environment variable is required",
          }),
      ),
      /*@__PURE__*/ Effect.map(({ token, apiBaseUrl }) => ({
        token: Redacted.make(token),
        apiBaseUrl,
      })),
    ),
    (config) =>
      Effect.map(checkBaseUrl("HCLOUD_ENDPOINT", config.apiBaseUrl), (apiBaseUrl) =>
        Effect.succeed({ ...config, apiBaseUrl }),
      ),
  ),
);

/** Convenience layer from a redacted token + optional base URL. */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Hetzner apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          token: config.token,
          apiBaseUrl,
        }),
    ),
  );
