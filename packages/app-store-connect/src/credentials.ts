/**
 * App Store Connect credentials.
 *
 * Apple has no token endpoint: the caller signs a short-lived JWT with an API
 * key's private key and sends it as the bearer token
 * (https://developer.apple.com/documentation/appstoreconnectapi/generating-tokens-for-api-requests).
 * A layer here checks the key once, when it is built, and fails with
 * `ConfigError` for one that cannot sign. It then signs a token on the first
 * request, reuses it, and signs another shortly before it expires. Signing
 * uses WebCrypto, so it runs in Node, Bun, workers and browsers.
 */

import { fromBase64, toBase64Url } from "@distilled.cloud/core/base64";
import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError, SdkError } from "@distilled.cloud/core/errors";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.appstoreconnect.apple.com";

/** What a request needs. */
export interface Config {
  /** The signed JWT. */
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, SdkError>>()(
    "AppStoreConnectCredentials",
  ) {}

export interface ApiKeyConfig {
  /** The key's ID, e.g. `2X9R4HXF34`. */
  readonly keyId: string;
  /**
   * The issuer ID from App Store Connect > Users and Access > Integrations.
   * Leave it out for an individual key, which has none.
   */
  readonly issuerId?: string | undefined;
  /** The contents of the downloaded `AuthKey_<keyId>.p8` file. */
  readonly privateKey: Redacted.Redacted<string>;
  /** Defaults to {@link DEFAULT_API_BASE_URL}. */
  readonly apiBaseUrl?: string | undefined;
}

/** Apple rejects a token that lives longer than 20 minutes, counted from `iat`. */
const LIFETIME_SECONDS = 19 * 60;
/** `iat` is backdated, so a clock that runs ahead does not issue tokens from the future. */
const BACKDATE_SECONDS = 60;
/** Sign the next token this long before the current one expires. */
const REFRESH_WINDOW_MS = 2 * 60_000;

const ALGORITHM = { name: "ECDSA", namedCurve: "P-256" } as const;
const encoder = /*@__PURE__*/ new TextEncoder();

/**
 * Import the `.p8` file's key. Its line breaks may be missing or written as
 * `\n`, which is how an environment variable or a CI secret often holds it.
 * The cause of a failure can quote key material, so it is not attached.
 */
const importKey = (config: ApiKeyConfig): Effect.Effect<CryptoKey, ConfigError> => {
  const invalid = () =>
    new ConfigError({
      message: `The private key of App Store Connect API key ${config.keyId} is not a P-256 key in PKCS #8 PEM form, the contents of its AuthKey_${config.keyId}.p8 file.`,
    });
  const body = Redacted.value(config.privateKey)
    .replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "")
    .replace(/\\n|\s+/g, "");
  const der = fromBase64(body);
  if (der === undefined) return Effect.fail(invalid());
  return Effect.tryPromise({
    try: () => crypto.subtle.importKey("pkcs8", der, ALGORITHM, false, ["sign"]),
    catch: invalid,
  });
};

interface Signed {
  readonly token: Redacted.Redacted<string>;
  /** Epoch milliseconds. */
  readonly expiresAt: number;
}

const sign = (config: ApiKeyConfig, key: CryptoKey): Effect.Effect<Signed, SdkError> =>
  Effect.tryPromise({
    try: async () => {
      const issuedAt = Math.floor(Date.now() / 1000) - BACKDATE_SECONDS;
      const expiresAt = issuedAt + LIFETIME_SECONDS;
      const header = { alg: "ES256", kid: config.keyId, typ: "JWT" };
      const claims = {
        // A team key is its issuer; an individual key acts as its user.
        ...(config.issuerId ? { iss: config.issuerId } : { sub: "user" }),
        iat: issuedAt,
        exp: expiresAt,
        aud: "appstoreconnect-v1",
      };
      const input = `${toBase64Url(JSON.stringify(header))}.${toBase64Url(JSON.stringify(claims))}`;
      // WebCrypto's signature is already the raw r || s that ES256 wants.
      const signature = await crypto.subtle.sign(
        { name: "ECDSA", hash: "SHA-256" },
        key,
        encoder.encode(input),
      );
      return {
        token: Redacted.make(`${input}.${toBase64Url(new Uint8Array(signature))}`),
        expiresAt: expiresAt * 1000,
      };
    },
    catch: () =>
      new SdkError({
        message: `Could not sign a token with App Store Connect API key ${config.keyId}.`,
      }),
  });

const checkBaseUrl = (apiBaseUrl: string): Effect.Effect<string, ConfigError> => {
  const url = URL.parse(apiBaseUrl);
  return url !== null && (url.protocol === "https:" || url.protocol === "http:")
    ? Effect.succeed(apiBaseUrl.replace(/\/+$/, ""))
    : Effect.fail(
        new ConfigError({
          message: `App Store Connect base URL is not an http(s) URL: ${apiBaseUrl}`,
        }),
      );
};

const make = (config: ApiKeyConfig): Effect.Effect<Effect.Effect<Config, SdkError>, ConfigError> =>
  Effect.gen(function* () {
    if (config.keyId === "") {
      return yield* new ConfigError({ message: "An App Store Connect API key ID is required" });
    }
    const apiBaseUrl = yield* checkBaseUrl(config.apiBaseUrl ?? DEFAULT_API_BASE_URL);
    const key = yield* importKey(config);
    return refreshing(sign(config, key), (signed) => signed.expiresAt - REFRESH_WINDOW_MS, {
      onTimeout: (timeoutMs) =>
        new SdkError({
          message: `Signing a token with App Store Connect API key ${config.keyId} took longer than ${timeoutMs} ms.`,
        }),
    }).pipe(Effect.map(({ token }) => ({ token, apiBaseUrl })));
  });

/**
 * Credentials from an API key.
 *
 * ```ts
 * fromApiKey({
 *   keyId: "2X9R4HXF34",
 *   issuerId: "57246542-96fe-1a63-e053-0824d011072a",
 *   privateKey: Redacted.make(p8),
 * })
 * ```
 */
export const fromApiKey = (config: ApiKeyConfig): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, make(config));

/**
 * Credentials from the environment, read once, when the layer is built:
 *
 * - `APP_STORE_CONNECT_KEY_ID`
 * - `APP_STORE_CONNECT_PRIVATE_KEY`: the contents of the `.p8` file
 * - `APP_STORE_CONNECT_ISSUER_ID`: leave it unset for an individual key
 * - `APP_STORE_CONNECT_API_BASE_URL`: optional
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.gen(function* () {
    const keyId = yield* EffectConfig.get("APP_STORE_CONNECT_KEY_ID");
    const privateKey = yield* EffectConfig.get("APP_STORE_CONNECT_PRIVATE_KEY");
    if (keyId === undefined || privateKey === undefined) {
      const key =
        keyId === undefined ? "APP_STORE_CONNECT_KEY_ID" : "APP_STORE_CONNECT_PRIVATE_KEY";
      return yield* new ConfigError({ key, message: `${key} environment variable is required` });
    }
    return yield* make({
      keyId,
      privateKey: Redacted.make(privateKey),
      issuerId: yield* EffectConfig.get("APP_STORE_CONNECT_ISSUER_ID"),
      apiBaseUrl: yield* EffectConfig.get("APP_STORE_CONNECT_API_BASE_URL"),
    });
  }),
);
