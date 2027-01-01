/**
 * Proxmox VE credentials (hand-written).
 *
 * The `Credentials` service resolves `{ endpoint, tokenId, tokenSecret }` per
 * request; the protocol formats the
 * `Authorization: PVEAPIToken=<tokenId>=<tokenSecret>` header from it. The
 * token ID has the form `<user>@<realm>!<token name>`.
 *
 * A layer here reads and checks its configuration when it is built: a
 * missing variable or an endpoint that is not the HTTPS API root is a
 * `ConfigError` at setup, and no call fails for it.
 *
 * TLS settings are not part of the credentials. A node with a certificate
 * from a private CA needs an HTTP client that trusts that CA (see the
 * README).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { baseUrlFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Redacted from "effect/Redacted";

export interface Config {
  /** The API root, `https://<host>:8006/api2/json`. */
  readonly endpoint: string;
  readonly tokenId: Redacted.Redacted<string>;
  readonly tokenSecret: Redacted.Redacted<string>;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "ProxmoxCredentials",
  ) {}

/**
 * The API root for an endpoint given as `https://<host>:8006` or
 * `https://<host>:8006/api2/json`. Anything else fails, so a token is never
 * sent over plain HTTP or to another path.
 */
const apiRoot = (endpoint: string): Effect.Effect<string, ConfigError> => {
  const url = baseUrlFromConfig("Proxmox endpoint", endpoint);
  if (typeof url !== "string") return Effect.fail(url);
  const root = url.replace(/\/api2\/json$/, "");
  return /^https:\/\/[^/]+$/.test(root)
    ? Effect.succeed(`${root}/api2/json`)
    : Effect.fail(
        new ConfigError({
          message: "Proxmox endpoint must use https:// and have no path other than /api2/json",
        }),
      );
};

const resolve = (config: Config): Effect.Effect<Config, ConfigError> =>
  Effect.map(apiRoot(config.endpoint), (endpoint) => ({ ...config, endpoint }));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  endpoint: /*@__PURE__*/ EffectConfig.String("PROXMOX_ENDPOINT"),
  tokenId: /*@__PURE__*/ EffectConfig.Redacted("PROXMOX_TOKEN_ID"),
  tokenSecret: /*@__PURE__*/ EffectConfig.Redacted("PROXMOX_TOKEN_SECRET"),
});

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(config, (resolved) => Effect.succeed(resolved)),
  );

/**
 * Reads `PROXMOX_ENDPOINT`, `PROXMOX_TOKEN_ID` and `PROXMOX_TOKEN_SECRET`.
 * The environment is read, and the endpoint checked, once: when the layer
 * is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      () =>
        new ConfigError({
          message:
            "PROXMOX_ENDPOINT, PROXMOX_TOKEN_ID and PROXMOX_TOKEN_SECRET environment variables are required",
        }),
    ),
    /*@__PURE__*/ Effect.flatMap(resolve),
  ),
);

/** Convenience layer from an endpoint and a token. The endpoint is checked when the layer is built. */
export const credentials = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  layer(resolve(config));
