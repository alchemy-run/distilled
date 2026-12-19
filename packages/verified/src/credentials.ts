/**
 * Verified credentials -- hand-written.
 *
 * Every Verified call sends a JWT access token (`Authorization: Bearer
 * <token>`) and, for every route but the user info, the company it acts
 * for (`X-Namespace: /companies/<id>`). The `Credentials` service resolves
 * `{ token, baseUrl, namespace }` on every request; the protocol builds the
 * headers from it, and a call's own `namespace` wins over this one.
 *
 * Verified issues a token for an account's email and password
 * (`POST /api/auth` with HTTP Basic); it is valid for 7 days.
 * {@link fromPassword} logs in on the first call, reuses the token and logs
 * in again before it expires. {@link fromToken} takes a token you already
 * have.
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}): a missing token or password, a base URL that is not
 * http(s), or a namespace that is not a path is a `ConfigError` at setup,
 * and no call fails for it (`AGENTS.md` rule 18). A login that fails at run
 * time fails the call with {@link TokenRequestFailed}.
 */

import { toBase64 } from "@distilled.cloud/core/base64";
import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { reveal } from "@distilled.cloud/core/redacted";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { TokenRequestFailed } from "./errors.ts";

/** The eSign API root. The AML API is under `<baseUrl>/aml/v1`. */
export const DEFAULT_BASE_URL = "https://app.verified.eu/api";

/** Tokens live 7 days; log in again a day before that. */
const TOKEN_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const TOKEN_REFRESH_WINDOW_MS = 24 * 60 * 60 * 1000;

/** The API root a credentials layer's login is sent to. */
export const LoginBaseUrl = /*@__PURE__*/ Context.Reference<string>(
  "@distilled.cloud/verified/LoginBaseUrl",
  { defaultValue: () => DEFAULT_BASE_URL },
);

export interface Config {
  readonly token: Redacted.Redacted<string>;
  /** The API root, `https://app.verified.eu/api` by default. */
  readonly baseUrl: string;
  /**
   * The company calls act for, `/companies/<id>`, sent as `X-Namespace`.
   * `GET /auth/userinfo` lists the companies of the account under `roles`.
   * A call's own `namespace` wins over this one.
   */
  readonly namespace?: string | undefined;
}

/**
 * Resolves the current credentials on every request. It fails only when a
 * login it makes at run time fails, with {@link TokenRequestFailed}.
 */
export class Credentials
  extends /*@__PURE__*/ Context.Service<
    Credentials,
    Effect.Effect<Checked<Config>, TokenRequestFailed>
  >()("VerifiedCredentials") {}

/** Why `namespace` can't be sent as `X-Namespace`, or `undefined` when it can. */
export const invalidNamespace = (namespace: string): string | undefined =>
  /^\/[^\s/][^\s]*$/.test(namespace)
    ? undefined
    : `Verified namespace must be a path such as /companies/<id>, got ${JSON.stringify(String(namespace))}`;

const invalidBaseUrl = (baseUrl: string): string | undefined => {
  const url = URL.parse(baseUrl);
  return url !== null && (url.protocol === "https:" || url.protocol === "http:")
    ? undefined
    : `Verified base URL must be an http(s) URL, got ${JSON.stringify(String(baseUrl))}`;
};

/**
 * Check `config`: fails with `ConfigError` for a base URL that is not
 * http(s) or a namespace that is not a path. For a `Credentials` layer of
 * your own, for example one that rotates tokens.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const invalid =
    invalidBaseUrl(config.baseUrl) ??
    (config.namespace === undefined ? undefined : invalidNamespace(config.namespace));
  // The one place that says a Config is checked.
  return invalid === undefined
    ? Effect.succeed({ ...config, baseUrl: config.baseUrl.replace(/\/+$/, "") } as Checked<Config>)
    : Effect.fail(new ConfigError({ message: invalid }));
};

/** Layer from a token you already have. */
export const fromToken = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly namespace?: string;
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      check({
        token: config.token,
        namespace: config.namespace,
        baseUrl: config.baseUrl ?? DEFAULT_BASE_URL,
      }),
      Effect.succeed,
    ),
  );

export interface PasswordConfig {
  readonly email: string;
  readonly password: Redacted.Redacted<string>;
  readonly namespace?: string;
  readonly baseUrl?: string;
  /**
   * Verified ties a token to the IP address that logged in, and refuses it
   * from any other. Set this when calls leave from more than one address
   * (serverless functions, several hosts): the login asks for a token
   * without that lock (`withoutIpLock=1`).
   */
  readonly withoutIpLock?: boolean;
}

const loginFailed = (reason: string, status: number | undefined) =>
  new TokenRequestFailed({ message: `Verified login failed: ${reason}`, status });

interface CachedConfig {
  readonly config: Checked<Config>;
  readonly refreshAt: number;
}

/**
 * The login token cache. The returned effect logs in through the captured
 * `HttpClient`, reuses the token until a day before it expires, and
 * concurrent resolutions of a cold or stale token share one login (core
 * `refreshing`).
 */
const makePasswordCredentials = (
  config: PasswordConfig,
): Effect.Effect<
  Effect.Effect<Checked<Config>, TokenRequestFailed>,
  ConfigError,
  HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    // Checked once here; the token is the only part a login changes.
    const checked = yield* check({
      token: Redacted.make(""),
      namespace: config.namespace,
      baseUrl: config.baseUrl ?? DEFAULT_BASE_URL,
    });
    const basic = Redacted.make(
      `Basic ${toBase64(`${config.email}:${Redacted.value(config.password)}`)}`,
    );
    let status: number | undefined;
    const tapped = HttpClient.tap(client, (response) =>
      Effect.sync(() => {
        status = response.status;
      }),
    );
    const login = loadModule(() => import("./login-operation.ts")).pipe(
      Effect.flatMap(({ createAuth }) =>
        createAuth({
          authorization: basic,
          ...(config.withoutIpLock ? { withoutIpLock: 1 } : {}),
        }).pipe(
          Effect.provide(lenient),
          Effect.provideService(LoginBaseUrl, checked.baseUrl),
          Effect.provideService(HttpClient.HttpClient, tapped),
        ),
      ),
      Effect.mapError((cause) => loginFailed(cause.message || cause._tag, status)),
      Effect.flatMap((response) => {
        const token: unknown = reveal(response?.token);
        return typeof token === "string"
          ? Effect.succeed(Redacted.make(token))
          : Effect.fail(loginFailed("the response has no token", status));
      }),
    );
    const mint = Effect.map(login, (token): CachedConfig => ({
      config: { ...checked, token },
      refreshAt: Date.now() + TOKEN_LIFETIME_MS - TOKEN_REFRESH_WINDOW_MS,
    }));
    return refreshing(mint, (cached) => cached.refreshAt, {
      onTimeout: (timeoutMs) =>
        new TokenRequestFailed({
          message: `Verified login timed out after ${timeoutMs / 1000} s`,
        }),
    }).pipe(Effect.map((cached) => cached.config));
  });

/** Layer that logs in with an account's email and password. */
export const fromPassword = (
  config: PasswordConfig,
): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(Credentials, makePasswordCredentials(config));

/** An empty variable counts as unset. */
const nonEmpty = <A extends string | Redacted.Redacted<string>>(value: Option.Option<A>) =>
  Option.filter(value, (v) => (typeof v === "string" ? v : Redacted.value(v)).length > 0);

const EnvConfig = /*@__PURE__*/ EffectConfig.all({
  token: EffectConfig.option(EffectConfig.Redacted("VERIFIED_TOKEN")).pipe(
    EffectConfig.map(nonEmpty),
  ),
  email: EffectConfig.option(EffectConfig.String("VERIFIED_EMAIL")).pipe(
    EffectConfig.map(nonEmpty),
  ),
  password: EffectConfig.option(EffectConfig.Redacted("VERIFIED_PASSWORD")).pipe(
    EffectConfig.map(nonEmpty),
  ),
  namespace: EffectConfig.option(EffectConfig.String("VERIFIED_NAMESPACE")).pipe(
    EffectConfig.map(nonEmpty),
  ),
  baseUrl: EffectConfig.option(EffectConfig.String("VERIFIED_BASE_URL")).pipe(
    EffectConfig.map(nonEmpty),
  ),
  withoutIpLock: EffectConfig.option(EffectConfig.String("VERIFIED_WITHOUT_IP_LOCK")),
});

/**
 * Reads `VERIFIED_TOKEN`, or `VERIFIED_EMAIL` and `VERIFIED_PASSWORD`, plus
 * the optional `VERIFIED_NAMESPACE`, `VERIFIED_BASE_URL` and
 * `VERIFIED_WITHOUT_IP_LOCK` (`1` or `true`), through
 * `@distilled.cloud/core/config`, so a provided `ConfigProvider` supplies
 * them. They are read, and checked, once: when the layer is built. A token
 * and a password at once, half a password pair, or neither fails the
 * layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =
  /*@__PURE__*/ Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const env = yield* EnvConfig.pipe(
        Effect.mapError(
          (cause) =>
            new ConfigError({
              message: `Failed to read Verified configuration: ${cause.message}`,
            }),
        ),
      );
      const token = Option.getOrUndefined(env.token);
      const email = Option.getOrUndefined(env.email);
      const password = Option.getOrUndefined(env.password);
      const namespace = Option.getOrUndefined(env.namespace);
      const baseUrl = Option.getOrElse(env.baseUrl, () => DEFAULT_BASE_URL);
      if (token && (email || password)) {
        return yield* new ConfigError({
          message: "VERIFIED_TOKEN and VERIFIED_EMAIL/VERIFIED_PASSWORD cannot both be set",
        });
      }
      if (token) {
        const checked = yield* check({ token, namespace, baseUrl });
        return Effect.succeed(checked);
      }
      if (email && password) {
        const withoutIpLock = Option.getOrUndefined(env.withoutIpLock);
        if (withoutIpLock !== undefined && !/^(1|true|0|false|)$/i.test(withoutIpLock)) {
          return yield* new ConfigError({
            message: `VERIFIED_WITHOUT_IP_LOCK must be 1, true, 0 or false, got ${JSON.stringify(String(withoutIpLock))}`,
          });
        }
        return yield* makePasswordCredentials({
          email,
          password,
          namespace,
          baseUrl,
          withoutIpLock: withoutIpLock !== undefined && /^(1|true)$/i.test(withoutIpLock),
        });
      }
      if (email || password) {
        return yield* new ConfigError({
          message: "VERIFIED_EMAIL and VERIFIED_PASSWORD are both required",
        });
      }
      return yield* new ConfigError({
        message: "VERIFIED_TOKEN or VERIFIED_EMAIL and VERIFIED_PASSWORD is required",
      });
    }),
  );
