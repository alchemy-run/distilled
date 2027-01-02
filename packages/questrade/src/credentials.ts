/**
 * Questrade credentials -- hand-written.
 *
 * Every Questrade call carries an OAuth 2.0 access token and goes to the API
 * server the token was issued for (`api_server`, e.g.
 * `https://api01.iq.questrade.com`). A personal app gets both by redeeming a
 * refresh token generated in the API Centre
 * (https://www.questrade.com/api/documentation/security):
 *
 *   POST https://login.questrade.com/oauth2/token
 *   grant_type=refresh_token&refresh_token=...
 *   -> { access_token, token_type, expires_in, refresh_token, api_server }
 *
 * The refresh token goes in the form body, so proxies and access logs that
 * keep URLs never see it. The getting-started page shows the same parameters
 * in a GET query; the security page documents the POST. The redemption is
 * the `createAccessToken` operation, through the caller's `HttpClient`, like
 * every other request the SDK makes.
 *
 * Every later call sends the access token to `api_server`, so the SDK takes
 * it only when it is an `https:` origin on a `questrade.com` host.
 *
 * The access token lives 30 minutes, and each refresh token redeems ONCE:
 * the answer carries the next one. {@link fromRefreshToken} redeems on first
 * use, reuses the access token until shortly before it expires, then redeems
 * the refresh token it was last given. One redemption runs at a time, so
 * concurrent calls never spend the same refresh token twice. Pass
 * `onRefresh` to store each new refresh token: a program that does not keep
 * it cannot start again from the one it was given.
 *
 * {@link fromAccessToken} takes a token and API server you already hold
 * (no refresh), and {@link CredentialsFromEnv} reads either form from the
 * environment.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import { reveal } from "@distilled.cloud/core/redacted";
import { responseStatusOf } from "@distilled.cloud/core/response-status";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { TokenRequestFailed } from "./errors.ts";

/** The live login server; `https://practicelogin.questrade.com` serves practice accounts. */
export const DEFAULT_LOGIN_URL = "https://login.questrade.com";

/** The login server the token operation is sent to; unset means {@link DEFAULT_LOGIN_URL}. */
export const LoginUrl = /*@__PURE__*/ Context.Reference<string | undefined>(
  "@distilled.cloud/questrade/LoginUrl",
  { defaultValue: () => undefined },
);

/** Redeem again this long before the access token's reported expiry. */
const REFRESH_WINDOW_MS = 60_000;

export interface Config {
  readonly accessToken: Redacted.Redacted<string>;
  /** The API server the token was issued for, without a trailing `/v1`. */
  readonly apiServer: string;
}

/**
 * Resolves the current credentials on every request. A layer reads its
 * configuration when it is built, so the effect fails only when redeeming
 * the refresh token at run time fails, with {@link TokenRequestFailed}.
 */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenRequestFailed>>()(
    "QuestradeCredentials",
  ) {}

/** One redemption of a refresh token. */
export interface Tokens {
  readonly accessToken: Redacted.Redacted<string>;
  /** The refresh token to redeem next; the one just spent no longer works. */
  readonly refreshToken: Redacted.Redacted<string>;
  readonly apiServer: string;
  readonly expiresInSeconds: number;
}

export interface RefreshTokenConfig {
  readonly refreshToken: Redacted.Redacted<string>;
  /** Default {@link DEFAULT_LOGIN_URL}. */
  readonly loginUrl?: string;
  /** Called with every redemption, to store `tokens.refreshToken`. */
  readonly onRefresh?: (tokens: Tokens) => Effect.Effect<void>;
}

/** `https://api01.iq.questrade.com/` and `.../v1` -> `https://api01.iq.questrade.com`. */
const checkApiServer = (name: string, url: string): Effect.Effect<string, ConfigError> =>
  Effect.map(checkBaseUrl(name, url), (checked) => checked.replace(/\/v1$/, ""));

/**
 * The origin of the `api_server` a login answer names, or `undefined` when
 * the access token may not go there. It must be `https:` on a host under
 * `questrade.com`, with at most a `/v1` path. Questrade picks the server per
 * redemption (`api01`, `api05`, ...), so the host itself is not fixed.
 */
const questradeApiServer = (url: string): string | undefined => {
  const parsed = URL.parse(url);
  return parsed !== null &&
    parsed.protocol === "https:" &&
    parsed.hostname.endsWith(".questrade.com") &&
    parsed.port === "" &&
    parsed.username === "" &&
    parsed.password === "" &&
    /^\/+(v1\/*)?$/.test(parsed.pathname) &&
    parsed.search === "" &&
    parsed.hash === ""
    ? parsed.origin
    : undefined;
};

const tokenError = (message: string, status?: number) =>
  new TokenRequestFailed({
    message: `Questrade refresh token redemption failed: ${message}`,
    status,
  });

/**
 * Redeem a refresh token at the login server with the `createAccessToken`
 * operation, through the caller's `HttpClient`. Fails with
 * {@link TokenRequestFailed}, also when `loginUrl` is not a base URL or the
 * answer names an `api_server` that is not an `https:` origin on a
 * `questrade.com` host.
 */
export const redeemRefreshToken = (
  refreshToken: Redacted.Redacted<string>,
  loginUrl: string = DEFAULT_LOGIN_URL,
): Effect.Effect<Tokens, TokenRequestFailed, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const loginServer = yield* checkBaseUrl("Questrade loginUrl", loginUrl).pipe(
      Effect.mapError((error) => tokenError(error.message)),
    );
    const answer = yield* loadModule(() => import("./token-operation.ts")).pipe(
      Effect.flatMap(({ createAccessToken }) =>
        createAccessToken({ grant_type: "refresh_token", refresh_token: refreshToken }).pipe(
          Effect.provide(lenient),
          Effect.provideService(LoginUrl, loginServer),
        ),
      ),
      Effect.mapError((cause) => {
        const status = responseStatusOf(cause);
        if (status === undefined) {
          return tokenError(`request to ${loginServer} failed: ${cause.message || cause._tag}`);
        }
        if (status < 200 || status >= 300) {
          // The body of a refused redemption is an HTML page or a bare message;
          // the status says enough.
          return tokenError(
            `${loginServer} answered ${status} ` +
              `(a refresh token redeems once -- use the one the last redemption returned)`,
            status,
          );
        }
        return tokenError(
          `${loginServer} answered with a body the SDK cannot read: ${cause._tag}`,
          status,
        );
      }),
    );
    const access_token = reveal(answer?.access_token);
    const refresh_token = reveal(answer?.refresh_token);
    const api_server = answer?.api_server;
    const expires_in = answer?.expires_in;
    if (
      typeof access_token !== "string" ||
      typeof refresh_token !== "string" ||
      typeof api_server !== "string"
    ) {
      return yield* tokenError("the answer has no access_token, refresh_token or api_server");
    }
    const apiServer = questradeApiServer(api_server);
    if (apiServer === undefined) {
      return yield* tokenError(
        `the answer names api_server ${JSON.stringify(String(api_server))}, ` +
          "which is not an https: origin on a questrade.com host",
      );
    }
    return {
      accessToken: Redacted.make(access_token),
      refreshToken: Redacted.make(refresh_token),
      apiServer,
      expiresInSeconds: typeof expires_in === "number" && expires_in > 0 ? expires_in : 1800,
    };
  });

/**
 * A resolver that redeems `config`'s refresh token on first use, caches the
 * access token until shortly before it expires, and then redeems the
 * refresh token the last redemption returned. The cache and the rotated
 * refresh token belong to the resolver; each layer build only supplies the
 * `HttpClient` to redeem with.
 */
const redeemingResolver = (
  config: RefreshTokenConfig,
): ((client: HttpClient.HttpClient) => Effect.Effect<Config, TokenRequestFailed>) => {
  let next: Redacted.Redacted<string> | undefined;
  const redeem = Effect.gen(function* () {
    const tokens = yield* redeemRefreshToken(next ?? config.refreshToken, config.loginUrl);
    next = tokens.refreshToken;
    if (config.onRefresh) yield* config.onRefresh(tokens);
    return {
      config: { accessToken: tokens.accessToken, apiServer: tokens.apiServer } satisfies Config,
      refreshAt:
        Date.now() +
        Math.max(tokens.expiresInSeconds * 1000 - REFRESH_WINDOW_MS, REFRESH_WINDOW_MS),
    };
  });
  const cached = refreshing(redeem, (redeemed) => redeemed.refreshAt, {
    onTimeout: (timeoutMs) =>
      new TokenRequestFailed({
        message: `Questrade refresh token redemption timed out after ${timeoutMs / 1000} s`,
      }),
  }).pipe(Effect.map((redeemed) => redeemed.config));
  return (client) => Effect.provideService(cached, HttpClient.HttpClient, client);
};

/**
 * Credentials from a refresh token, redeemed on first use and again before
 * each expiry, through the `HttpClient` the layer is built with.
 */
export const fromRefreshToken = (
  config: RefreshTokenConfig,
): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> => {
  const resolveWith = redeemingResolver(config);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      yield* checkBaseUrl("Questrade loginUrl", config.loginUrl ?? DEFAULT_LOGIN_URL);
      return resolveWith(yield* HttpClient.HttpClient);
    }),
  );
};

/** Credentials from an access token and the API server it was issued for (no refresh). */
export const fromAccessToken = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiServer: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(checkApiServer("Questrade apiServer", config.apiServer), (apiServer) =>
      Effect.succeed({ accessToken: config.accessToken, apiServer }),
    ),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.Redacted("QUESTRADE_ACCESS_TOKEN").pipe(
    EffectConfig.option,
  ),
  apiServer: /*@__PURE__*/ EffectConfig.String("QUESTRADE_API_SERVER").pipe(EffectConfig.option),
  refreshToken: /*@__PURE__*/ EffectConfig.Redacted("QUESTRADE_REFRESH_TOKEN").pipe(
    EffectConfig.option,
  ),
  loginUrl: /*@__PURE__*/ EffectConfig.String("QUESTRADE_LOGIN_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_LOGIN_URL),
  ),
});

const MISSING =
  "QUESTRADE_REFRESH_TOKEN, or QUESTRADE_ACCESS_TOKEN with QUESTRADE_API_SERVER, is required";

/**
 * `QUESTRADE_ACCESS_TOKEN` + `QUESTRADE_API_SERVER` when both are set;
 * otherwise `QUESTRADE_REFRESH_TOKEN`, redeemed at `QUESTRADE_LOGIN_URL`
 * (default {@link DEFAULT_LOGIN_URL}) on first use. The environment is read
 * once, when the layer is built: with neither set, or a malformed URL, the layer
 * fails with `ConfigError`. The refresh token is redeemed through the `HttpClient` the
 * layer is built with. The rotated refresh tokens are kept in memory only --
 * use {@link fromRefreshToken} with `onRefresh` to store them.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =
  /*@__PURE__*/ (() => {
    // A refresh token redeems once, so every build of this layer that reads
    // the same token shares one resolver, and with it the rotated tokens.
    let kept:
      | {
          readonly refreshToken: Redacted.Redacted<string>;
          readonly loginUrl: string;
          readonly resolveWith: ReturnType<typeof redeemingResolver>;
        }
      | undefined;
    return Layer.effect(
      Credentials,
      Effect.gen(function* () {
        const { accessToken, apiServer, refreshToken, loginUrl } = yield* envConfig.pipe(
          Effect.mapError(() => new ConfigError({ message: MISSING })),
        );
        if (Option.isSome(accessToken) && Option.isSome(apiServer)) {
          return Effect.succeed({
            accessToken: accessToken.value,
            apiServer: yield* checkApiServer("QUESTRADE_API_SERVER", apiServer.value),
          });
        }
        if (Option.isNone(refreshToken)) return yield* new ConfigError({ message: MISSING });
        yield* checkBaseUrl("QUESTRADE_LOGIN_URL", loginUrl);
        if (
          kept === undefined ||
          kept.loginUrl !== loginUrl ||
          !Equal.equals(kept.refreshToken, refreshToken.value)
        ) {
          kept = {
            refreshToken: refreshToken.value,
            loginUrl,
            resolveWith: redeemingResolver({ refreshToken: refreshToken.value, loginUrl }),
          };
        }
        return kept.resolveWith(yield* HttpClient.HttpClient);
      }),
    );
  })();
