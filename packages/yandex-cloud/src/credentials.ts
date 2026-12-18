/**
 * Yandex Cloud credentials -- hand-written.
 *
 * Every Yandex Cloud API takes an IAM token as `Authorization: Bearer`. An
 * IAM token lives at most 12 hours, so the layers that start from a longer
 * lived secret exchange it at `https://iam.api.cloud.yandex.net/iam/v1/tokens`
 * and cache the token (core `refreshing`):
 *
 *   fromIamToken           a ready IAM token (`yc iam create-token`)
 *   fromOAuthToken         a Yandex account OAuth token, exchanged as
 *                          `{ yandexPassportOauthToken }`
 *   fromServiceAccountKey  a service account's authorized key, exchanged as
 *                          a PS256 JWT (`{ jwt }`)
 *   CredentialsFromEnv     YC_IAM_TOKEN, YC_OAUTH_TOKEN or
 *                          YC_SERVICE_ACCOUNT_KEY (the key's JSON), exactly one
 *
 * A layer reads and checks its configuration when it is built (a malformed
 * key fails there with `ConfigError`); a refused exchange fails the call with
 * {@link TokenRequestFailed} (`AGENTS.md` rule 18).
 */

import { fromBase64, toBase64Url } from "@distilled.cloud/core/base64";
import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { reveal } from "@distilled.cloud/core/redacted";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import { TokenRequestFailed } from "./errors.ts";
import type { CreateIamTokenRequest } from "./services/iam_iam_token.ts";

/** The IAM token exchange, and the JWT audience of a service account key. */
export const IAM_TOKEN_URL = "https://iam.api.cloud.yandex.net/iam/v1/tokens";

/** Refresh an exchanged token after an hour, as Yandex recommends, or 5 minutes before it expires. */
const REFRESH_AFTER_MS = 60 * 60_000;
const EXPIRY_MARGIN_MS = 5 * 60_000;
const JWT_LIFETIME_SECONDS = 60 * 60;

export interface Config {
  readonly iamToken: Redacted.Redacted<string>;
}

/**
 * Resolves the current IAM token on every request. It fails only when an
 * exchange it makes at run time fails, with {@link TokenRequestFailed}.
 */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenRequestFailed>>()(
    "YandexCloudCredentials",
  ) {}

/** Layer from a ready IAM token. It is sent as is and never refreshed. */
export const fromIamToken = (config: {
  readonly iamToken: Redacted.Redacted<string>;
}): Layer.Layer<Credentials> =>
  Layer.succeed(Credentials, Effect.succeed({ iamToken: config.iamToken }));

interface CachedToken {
  readonly config: Config;
  readonly refreshAt: number;
}

const exchangeFailed = (reason: string, status: number | undefined) =>
  new TokenRequestFailed({ message: `Yandex Cloud IAM token exchange failed: ${reason}`, status });

/**
 * A cached IAM token from `request`, the input of `createIamToken`.
 * Concurrent resolutions of a cold or stale token share one exchange.
 */
const exchanging = (
  request: Effect.Effect<CreateIamTokenRequest, TokenRequestFailed>,
): Effect.Effect<Effect.Effect<Config, TokenRequestFailed>, never, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    let status: number | undefined;
    const client = HttpClient.tap(
      HttpClient.mapRequest(
        yield* HttpClient.HttpClient,
        HttpClientRequest.removeHeader("authorization"),
      ),
      (response) =>
        Effect.sync(() => {
          status = response.status;
        }),
    );
    const mint = Effect.all([
      request,
      loadModule(() => import("./services/iam_iam_token.ts")),
    ]).pipe(
      Effect.flatMap(([input, IamToken]) =>
        IamToken.createIamToken(input).pipe(
          Effect.provide(lenient),
          Effect.provideService(Credentials, Effect.succeed({ iamToken: Redacted.make("") })),
          Effect.provideService(HttpClient.HttpClient, client),
        ),
      ),
      Effect.mapError((cause) =>
        cause._tag === "TokenRequestFailed"
          ? cause
          : exchangeFailed(`${cause._tag}${cause.message ? `: ${cause.message}` : ""}`, status),
      ),
      Effect.flatMap((issued): Effect.Effect<CachedToken, TokenRequestFailed> => {
        const iamToken = reveal(issued?.iamToken);
        if (typeof iamToken !== "string") {
          return Effect.fail(exchangeFailed("the response has no iamToken", status));
        }
        const now = Date.now();
        const expiresAt = typeof issued.expiresAt === "string" ? Date.parse(issued.expiresAt) : NaN;
        const refreshAt = Number.isNaN(expiresAt)
          ? now + REFRESH_AFTER_MS
          : Math.min(now + REFRESH_AFTER_MS, expiresAt - EXPIRY_MARGIN_MS);
        return Effect.succeed({ config: { iamToken: Redacted.make(iamToken) }, refreshAt });
      }),
    );
    return refreshing(mint, (cached) => cached.refreshAt, {
      onTimeout: (timeoutMs) =>
        new TokenRequestFailed({
          message: `Yandex Cloud IAM token exchange timed out after ${timeoutMs / 1000} s`,
        }),
    }).pipe(Effect.map((cached) => cached.config));
  });

/** Layer from a Yandex account OAuth token, exchanged for IAM tokens. */
export const fromOAuthToken = (config: {
  readonly oauthToken: Redacted.Redacted<string>;
}): Layer.Layer<Credentials, never, HttpClient.HttpClient> =>
  Layer.effect(
    Credentials,
    exchanging(Effect.succeed({ yandexPassportOauthToken: config.oauthToken })),
  );

/** A service account's authorized key (`yc iam key create`). */
export interface ServiceAccountKey {
  /** The key ID (`id`), sent as the JWT's `kid`. */
  readonly id: string;
  /** The service account ID (`service_account_id`), the JWT's `iss`. */
  readonly serviceAccountId: string;
  /** The PEM-encoded PKCS #8 RSA private key (`private_key`). */
  readonly privateKey: Redacted.Redacted<string>;
}

const AuthorizedKeyJson = /*@__PURE__*/ Schema.Struct({
  id: Schema.String,
  service_account_id: Schema.String,
  private_key: Schema.String,
});

/**
 * Read an authorized key file's JSON (`{ id, service_account_id,
 * private_key, ... }`). Fails with `ConfigError` when it is not such JSON.
 */
export const parseServiceAccountKey = (
  json: Redacted.Redacted<string>,
): Effect.Effect<ServiceAccountKey, ConfigError> =>
  Schema.decodeUnknownEffect(Schema.fromJsonString(AuthorizedKeyJson))(Redacted.value(json)).pipe(
    Effect.map((key) => ({
      id: key.id,
      serviceAccountId: key.service_account_id,
      privateKey: Redacted.make(key.private_key),
    })),
    // The cause can quote the key, so it is not attached.
    Effect.mapError(
      () =>
        new ConfigError({
          message:
            "The Yandex Cloud service account key is not an authorized key JSON with id, service_account_id and private_key",
        }),
    ),
  );

const encoder = /*@__PURE__*/ new TextEncoder();

/** The DER bytes of the PEM's `PRIVATE KEY` block (Yandex issues PKCS #8). */
const pkcs8Der = (pem: string): Uint8Array | undefined => {
  const match = /-----BEGIN PRIVATE KEY-----([\s\S]+?)-----END PRIVATE KEY-----/.exec(pem);
  if (!match) return undefined;
  return fromBase64(match[1]!.replace(/\s+/g, ""));
};

const keyError = (key: ServiceAccountKey) =>
  new ConfigError({
    message: `The private key of Yandex Cloud service account key ${key.id} is not a PEM-encoded PKCS #8 RSA private key`,
  });

/** Import the key for RSA-PSS signing. Fails with `ConfigError` for a malformed key. */
const importKey = (key: ServiceAccountKey): Effect.Effect<CryptoKey, ConfigError> => {
  const der = pkcs8Der(Redacted.value(key.privateKey));
  if (der === undefined) return Effect.fail(keyError(key));
  return Effect.tryPromise({
    try: () =>
      crypto.subtle.importKey(
        "pkcs8",
        der as Uint8Array<ArrayBuffer>,
        { name: "RSA-PSS", hash: "SHA-256" },
        false,
        ["sign"],
      ),
    // The cause can quote key material, so it is not attached.
    catch: () => keyError(key),
  });
};

/** The PS256 JWT the token exchange takes for a service account key. */
const signJwt = (
  key: ServiceAccountKey,
  cryptoKey: CryptoKey,
): Effect.Effect<string, TokenRequestFailed> =>
  Effect.suspend(() => {
    const issuedAt = Math.floor(Date.now() / 1000);
    const header = toBase64Url(
      // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- two constants and the key's id, a string by its type (`ServiceAccountKey`): they always serialize
      encoder.encode(JSON.stringify({ typ: "JWT", alg: "PS256", kid: key.id })),
    );
    const claims = toBase64Url(
      encoder.encode(
        // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- the claims are a constant, the key's service account id (a string by its type) and two numbers that this function builds
        JSON.stringify({
          aud: IAM_TOKEN_URL,
          iss: key.serviceAccountId,
          iat: issuedAt,
          exp: issuedAt + JWT_LIFETIME_SECONDS,
        }),
      ),
    );
    const signingInput = `${header}.${claims}`;
    return Effect.tryPromise({
      try: async () => {
        const signature = await crypto.subtle.sign(
          { name: "RSA-PSS", saltLength: 32 },
          cryptoKey,
          encoder.encode(signingInput),
        );
        return `${signingInput}.${toBase64Url(new Uint8Array(signature))}`;
      },
      catch: () =>
        new TokenRequestFailed({
          message: `Could not sign a JWT with Yandex Cloud service account key ${key.id}`,
        }),
    });
  });

const makeServiceAccountKey = (
  key: ServiceAccountKey,
): Effect.Effect<Effect.Effect<Config, TokenRequestFailed>, ConfigError, HttpClient.HttpClient> =>
  Effect.flatMap(importKey(key), (cryptoKey) =>
    exchanging(Effect.map(signJwt(key, cryptoKey), (jwt) => ({ jwt }))),
  );

/**
 * Layer from a service account's authorized key, exchanged for IAM tokens.
 * A malformed private key fails the layer with `ConfigError`.
 */
export const fromServiceAccountKey = (
  key: ServiceAccountKey,
): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(Credentials, makeServiceAccountKey(key));

/** An empty variable counts as unset. */
const nonEmpty = (value: Option.Option<Redacted.Redacted<string>>) =>
  Option.filter(value, (v) => Redacted.value(v).length > 0);

const EnvConfig = /*@__PURE__*/ EffectConfig.all({
  iamToken: EffectConfig.option(EffectConfig.Redacted("YC_IAM_TOKEN")).pipe(
    EffectConfig.map(nonEmpty),
  ),
  oauthToken: EffectConfig.option(EffectConfig.Redacted("YC_OAUTH_TOKEN")).pipe(
    EffectConfig.map(nonEmpty),
  ),
  serviceAccountKey: EffectConfig.option(EffectConfig.Redacted("YC_SERVICE_ACCOUNT_KEY")).pipe(
    EffectConfig.map(nonEmpty),
  ),
});

const ENV_NAMES = "YC_IAM_TOKEN, YC_OAUTH_TOKEN or YC_SERVICE_ACCOUNT_KEY";

/**
 * Reads `YC_IAM_TOKEN`, `YC_OAUTH_TOKEN` and `YC_SERVICE_ACCOUNT_KEY` (an
 * authorized key's JSON) through `@distilled.cloud/core/config`, once: when
 * the layer is built. None or more than one of them, or a malformed key,
 * fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =
  /*@__PURE__*/ Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const env = yield* EnvConfig.pipe(
        Effect.mapError(
          (cause) =>
            new ConfigError({
              message: `Failed to read Yandex Cloud configuration: ${cause.message}`,
            }),
        ),
      );
      const set = [env.iamToken, env.oauthToken, env.serviceAccountKey].filter(Option.isSome);
      if (set.length > 1) {
        return yield* new ConfigError({ message: `Set only one of ${ENV_NAMES}` });
      }
      if (Option.isSome(env.iamToken)) return Effect.succeed({ iamToken: env.iamToken.value });
      if (Option.isSome(env.oauthToken)) {
        const oauthToken = env.oauthToken.value;
        return yield* exchanging(Effect.succeed({ yandexPassportOauthToken: oauthToken }));
      }
      if (Option.isSome(env.serviceAccountKey)) {
        const key = yield* parseServiceAccountKey(env.serviceAccountKey.value);
        return yield* makeServiceAccountKey(key);
      }
      return yield* new ConfigError({ message: `${ENV_NAMES} is required` });
    }),
  );
