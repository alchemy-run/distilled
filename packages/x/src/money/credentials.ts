/**
 * X Money credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ apiKey, baseUrl }`; the protocol
 * sends the key as `Authorization: Bearer <key>`. The key is a secret key
 * from the X Money for Business dashboard (Developer settings): a sandbox
 * key (`xmsk_test_...`) runs the same API against test data, a live key
 * (`xmsk_prod_...`) moves real funds. Both use the same host.
 *
 * `XMONEY_API_KEY` holds the key, the name X's docs and official SDK use;
 * `XMONEY_BASE_URL` points at another API host.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** The X Money API host (the spec's `servers` entry). */
export const DEFAULT_BASE_URL = "https://api.money.x.com";

export interface Config {
  /** Secret key, `xmsk_test_...` or `xmsk_prod_...`. */
  readonly apiKey: Redacted.Redacted<string>;
  /** API origin, without a trailing slash. */
  readonly baseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "XMoneyCredentials",
  ) {}

/** The checked configuration, or the `ConfigError` refusing it. */
const check = (
  apiKey: Redacted.Redacted<string>,
  baseUrl: string | undefined,
): Effect.Effect<Effect.Effect<Config>, ConfigError> => {
  if (Redacted.value(apiKey).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The X Money API key is empty" }));
  }
  const origin = originFromConfig("X Money base URL", baseUrl ?? DEFAULT_BASE_URL);
  return typeof origin === "string"
    ? Effect.succeed(Effect.succeed({ apiKey, baseUrl: origin }))
    : Effect.fail(origin);
};

/**
 * Reads `XMONEY_API_KEY` (required) and `XMONEY_BASE_URL` (optional), once:
 * when the layer is built. A missing key or a bad base URL fails the layer
 * with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ EffectConfig.all({
    apiKey: /*@__PURE__*/ EffectConfig.Redacted("XMONEY_API_KEY"),
    baseUrl: /*@__PURE__*/ EffectConfig.String("XMONEY_BASE_URL").pipe(
      /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_BASE_URL),
    ),
  }).pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "XMONEY_API_KEY environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(({ apiKey, baseUrl }) => check(apiKey, baseUrl)),
  ),
);

/** Credentials from a redacted secret key and an optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, check(config.apiKey, config.baseUrl));
