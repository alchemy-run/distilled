/**
 * Kalshi credentials -- hand-written.
 *
 * The `Credentials` service holds an effect that resolves the current
 * configuration on every request. The API key is optional: market data
 * (markets, events, series, order books, trades) is public, so a
 * configuration without one is a working one.
 *
 * What it resolves is already checked (`Checked<Config>`): a layer here
 * parses the private key and checks the base URL when it is built, so a bad
 * value is a `ConfigError` at setup and no call can fail for it.
 *
 * With an API key, every request is signed (see `signing.ts`). Kalshi gives
 * each API key an RSA (or Ed25519) key pair; the private key is the PEM file
 * Kalshi lets you download once, when the key is created.
 */

import type { Checked } from "@distilled.cloud/core/config";
import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { signingKey, type SigningKey } from "./signing.ts";

/** The production Trade API, from both documents' `servers`. */
export const DEFAULT_API_BASE_URL = "https://external-api.kalshi.com/trade-api/v2";

/** The demo environment, with its own accounts and API keys. */
export const DEMO_API_BASE_URL = "https://external-api.demo.kalshi.co/trade-api/v2";

/** A Kalshi API key: its ID and the private key that signs for it. */
export interface ApiKey {
  /** The API key ID (`KALSHI-ACCESS-KEY`). */
  readonly keyId: string;
  /** The private key, PEM (PKCS#1 or PKCS#8, RSA or Ed25519). */
  readonly privateKey: Redacted.Redacted<string>;
}

export interface Config {
  readonly apiKey?: ApiKey | undefined;
  /**
   * Base URL, up to and including `/trade-api/v2`.
   * @default DEFAULT_API_BASE_URL
   */
  readonly apiBaseUrl: string;
}

/** An {@link ApiKey}, checked: the private key is parsed. */
export interface CheckedApiKey {
  readonly keyId: string;
  readonly signingKey: SigningKey;
}

/** What {@link check} returns: the key parsed, the base URL an absolute URL. */
export type CheckedConfig = Checked<{
  readonly apiKey?: CheckedApiKey | undefined;
  /** An absolute http(s) URL with no trailing slash. */
  readonly apiBaseUrl: string;
}>;

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<CheckedConfig>>()(
    "KalshiCredentials",
  ) {}

const checkBaseUrl = (apiBaseUrl: string): Effect.Effect<string, ConfigError> =>
  // `localhost:8080` parses as a URL with the scheme `localhost:`, so the
  // scheme is checked too.
  URL.canParse(apiBaseUrl) && /^https?:$/.test(new URL(apiBaseUrl).protocol)
    ? Effect.succeed(apiBaseUrl.replace(/\/+$/, ""))
    : Effect.fail(
        new ConfigError({
          message: `Kalshi apiBaseUrl must be an absolute URL such as ${DEFAULT_API_BASE_URL}; got ${JSON.stringify(String(apiBaseUrl))}`,
        }),
      );

/**
 * Check `config`: fails with `ConfigError` for a private key that cannot
 * sign, or a base URL that is not an absolute http(s) URL. For a
 * `Credentials` layer of your own, for example one that rotates keys.
 */
export const check = (config: Config): Effect.Effect<CheckedConfig, ConfigError> =>
  Effect.flatMap(checkBaseUrl(config.apiBaseUrl), (apiBaseUrl) => {
    const apiKey = config.apiKey;
    if (apiKey === undefined) return Effect.succeed({ apiBaseUrl } as CheckedConfig);
    return Effect.map(
      signingKey(Redacted.value(apiKey.privateKey)),
      (key) => ({ apiKey: { keyId: apiKey.keyId, signingKey: key }, apiBaseUrl }) as CheckedConfig,
    );
  });

const layerOf = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(check(config), (checked) => Effect.succeed(checked)),
  );

/**
 * Credentials from an API key. Building the layer checks them
 * ({@link check}), so it fails with `ConfigError` for a bad private key or
 * base URL.
 *
 * @example
 * ```ts
 * Kalshi.fromApiKey({
 *   keyId: "a952bcbe-ec3b-4b5b-b8f9-11dae589608c",
 *   privateKey: Redacted.make(pem),
 *   apiBaseUrl: Kalshi.DEMO_API_BASE_URL,
 * });
 * ```
 */
export const fromApiKey = (
  config: ApiKey & { readonly apiBaseUrl?: string | undefined },
): Layer.Layer<Credentials, ConfigError> =>
  layerOf({
    apiKey: { keyId: config.keyId, privateKey: config.privateKey },
    apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
  });

/** Public endpoints only: no API key, on the given base URL (production by default). */
export const publicCredentials = (
  options: { readonly apiBaseUrl?: string | undefined } = {},
): Layer.Layer<Credentials, ConfigError> =>
  layerOf({ apiBaseUrl: options.apiBaseUrl ?? DEFAULT_API_BASE_URL });

const optionalString = (name: string) =>
  EffectConfig.String(name).pipe(EffectConfig.option, EffectConfig.map(Option.getOrUndefined));
const optionalRedacted = (name: string) =>
  EffectConfig.Redacted(name).pipe(EffectConfig.option, EffectConfig.map(Option.getOrUndefined));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  keyId: /*@__PURE__*/ optionalString("KALSHI_API_KEY_ID"),
  privateKey: /*@__PURE__*/ optionalRedacted("KALSHI_PRIVATE_KEY"),
  apiBaseUrl: /*@__PURE__*/ optionalString("KALSHI_API_BASE_URL"),
});

const fromEnvironment: Effect.Effect<Config, ConfigError> = /*@__PURE__*/ envConfig.pipe(
  /*@__PURE__*/ Effect.mapError(
    () => new ConfigError({ message: "Could not read the Kalshi environment variables" }),
  ),
  /*@__PURE__*/ Effect.flatMap(({ keyId, privateKey, apiBaseUrl }) => {
    const base = apiBaseUrl ?? DEFAULT_API_BASE_URL;
    if (keyId === undefined && privateKey === undefined) {
      return Effect.succeed<Config>({ apiBaseUrl: base });
    }
    if (keyId === undefined || privateKey === undefined) {
      const key = keyId === undefined ? "KALSHI_API_KEY_ID" : "KALSHI_PRIVATE_KEY";
      return Effect.fail(
        new ConfigError({
          message: `Kalshi API key credentials are incomplete: set ${key}`,
          key,
        }),
      );
    }
    return Effect.succeed<Config>({ apiKey: { keyId, privateKey }, apiBaseUrl: base });
  }),
);

/**
 * Credentials from `KALSHI_API_KEY_ID` and `KALSHI_PRIVATE_KEY` (the PEM
 * text; escaped `\n` line breaks are accepted), plus an optional
 * `KALSHI_API_BASE_URL` (set it to {@link DEMO_API_BASE_URL} for the demo
 * environment). With neither key variable set, only public endpoints work.
 * The environment is read, and the values checked, once: when the layer is
 * built. It fails with `ConfigError` when only one key variable is set, the
 * private key cannot sign, or the base URL is not a URL.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(/*@__PURE__*/ Effect.flatMap(fromEnvironment, check), (checked) =>
    Effect.succeed(checked),
  ),
);
