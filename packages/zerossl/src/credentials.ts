/**
 * ZeroSSL credentials -- hand-written.
 *
 * ZeroSSL's REST API authenticates with the account's access key, sent as
 * the `Authorization: ApiKey` header on every request. The `Credentials`
 * service holds an *effect* that resolves the current credentials so the
 * protocol picks up rotations per request.
 *
 * Reads `ZEROSSL_ACCESS_KEY`, falling back to `ZERO_SSL_KEY`.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.zerossl.com";

export interface Config {
  readonly accessKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "ZeroSslCredentials",
  ) {}

const envConfig = /*@__PURE__*/ EffectConfig.Redacted("ZEROSSL_ACCESS_KEY").pipe(
  /*@__PURE__*/ EffectConfig.orElse(() => EffectConfig.Redacted("ZERO_SSL_KEY")),
);

/**
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () =>
          new ConfigError({
            message: "ZEROSSL_ACCESS_KEY (or ZERO_SSL_KEY) environment variable is required",
          }),
      ),
      /*@__PURE__*/ Effect.map((accessKey): Config => ({
        accessKey,
        apiBaseUrl: DEFAULT_API_BASE_URL,
      })),
    ),
    (config) => Effect.succeed(config),
  ),
);

/** A fixed credentials layer. */
export const layer = (config: Config | Effect.Effect<Config>) =>
  Layer.effect(
    Credentials,
    Effect.isEffect(config)
      ? Effect.succeed(config)
      : Effect.map(checkBaseUrl("ZeroSSL apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
          Effect.succeed({ ...config, apiBaseUrl }),
        ),
  );
