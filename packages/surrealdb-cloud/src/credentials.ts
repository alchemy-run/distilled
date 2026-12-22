/**
 * SurrealDB Cloud credentials -- hand-written.
 *
 * The API takes `Authorization: Bearer <token>`, and there are two kinds of
 * token, which differ in what they can write:
 *
 *   - a personal access token (`sdbp_...`, {@link fromPersonalAccessToken}).
 *     It is sent alone: the API signs in to Cloud on its behalf. SurrealDB
 *     documents it as read-only here: the gateway refuses it with a 403 on
 *     every Cloud route that is not a GET, whatever its scopes.
 *   - a login's OAuth access token. It can do what the user's role allows, and
 *     needs a Cloud session beside it, in `X-Cloud-Token`: either one already
 *     minted ({@link fromSession}), or one this module mints with the `signIn`
 *     operation and renews before it expires ({@link fromAccessToken}).
 *
 * A layer reads and checks its configuration when it is built and fails there
 * with `ConfigError` (`AGENTS.md` rule 18). Signing in happens on a call, and
 * a failed sign-in fails that call with {@link TokenRequestFailed}.
 *
 * @see https://surrealdb.com/docs/reference/cli/cloud/authentication
 */

import { fromBase64Url } from "@distilled.cloud/core/base64";
import type { Checked } from "@distilled.cloud/core/config";
import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import { reveal } from "@distilled.cloud/core/redacted";
import { responseStatusOf } from "@distilled.cloud/core/response-status";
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

export const DEFAULT_API_BASE_URL = "https://api.surrealdb.com";

/** What a call is sent with. */
export interface Config {
  /** `Authorization: Bearer`: a personal access token, or a login's access token. */
  readonly token: Redacted.Redacted<string>;
  /**
   * `X-Cloud-Token`: the Cloud session that goes with a login's access token.
   * Absent for a personal access token.
   */
  readonly sessionToken?: Redacted.Redacted<string>;
  /** API origin. Operation paths carry `/api/cloud/v0`. */
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenRequestFailed>>()(
    "SurrealdbCloudCredentials",
  ) {}

/** The API origin `value` names, or the `ConfigError` refusing it. */
const checkOrigin = (value: string | undefined): Effect.Effect<string, ConfigError> => {
  const origin = originFromConfig("SurrealDB Cloud API", value ?? DEFAULT_API_BASE_URL);
  return typeof origin === "string" ? Effect.succeed(origin) : Effect.fail(origin);
};

/**
 * Check a configuration: the tokens are set, and `apiBaseUrl` names an origin
 * with no path. For a `Credentials` layer of your own.
 */
export const check = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly sessionToken?: Redacted.Redacted<string> | undefined;
  readonly apiBaseUrl?: string | undefined;
}): Effect.Effect<Checked<Config>, ConfigError> => {
  const { token, sessionToken } = config;
  if (Redacted.value(token).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The SurrealDB Cloud token is empty" }));
  }
  if (sessionToken !== undefined && Redacted.value(sessionToken).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The SurrealDB Cloud session token is empty" }));
  }
  return Effect.map(
    checkOrigin(config.apiBaseUrl),
    (apiBaseUrl) =>
      // The one place that says a Config is checked.
      ({
        token,
        ...(sessionToken !== undefined ? { sessionToken } : {}),
        apiBaseUrl,
      }) as Checked<Config>,
  );
};

/**
 * Credentials from a personal access token (`sdbp_...`). Read-only: SurrealDB
 * documents that every Cloud call that is not a GET answers 403 (`Forbidden`)
 * for one.
 */
export const fromPersonalAccessToken = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, Effect.map(check(config), Effect.succeed));

/**
 * Credentials from a login's access token and a Cloud session minted
 * elsewhere. The layer renews neither: SurrealDB says a session lives about an
 * hour. Use {@link fromAccessToken} for anything longer.
 */
export const fromSession = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly sessionToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      check({
        token: config.accessToken,
        sessionToken: config.sessionToken,
        apiBaseUrl: config.apiBaseUrl,
      }),
      Effect.succeed,
    ),
  );

/** Renew a session this long before it, or its access token, expires. */
const REFRESH_WINDOW_MS = 60_000;
/** For tokens whose `exp` can't be read. */
const FALLBACK_LIFETIME_MS = 5 * 60_000;

// oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- `Option.liftThrowable` catches what `JSON.parse` throws and gives `None`
const parseJson = /*@__PURE__*/ Option.liftThrowable((text: string): unknown => JSON.parse(text));

/** The `exp` claim of a JWT, in epoch milliseconds; `undefined` when it can't be read. */
const expiresAt = (jwt: string): number | undefined => {
  const payload = jwt.split(".")[1];
  if (payload === undefined) return undefined;
  const bytes = fromBase64Url(payload);
  if (bytes === undefined) return undefined;
  const claims = Option.getOrUndefined(parseJson(new TextDecoder().decode(bytes)));
  const exp = (claims as { exp?: unknown } | null | undefined)?.exp;
  return typeof exp === "number" ? exp * 1000 : undefined;
};

interface Session {
  readonly config: Config;
  readonly refreshAt: number;
}

/**
 * The session cache of one login. The returned effect signs in on first use
 * and reuses the session until 60 s before it, or the access token it came
 * from, expires. Concurrent calls on a cold or stale cache share one sign-in
 * (core `refreshing`).
 */
const makeSession = (
  accessToken: Effect.Effect<Redacted.Redacted<string>, TokenRequestFailed>,
  apiBaseUrl: string,
): Effect.Effect<Effect.Effect<Config, TokenRequestFailed>, never, HttpClient.HttpClient> =>
  Effect.map(HttpClient.HttpClient, (client) => {
    const mint = Effect.gen(function* () {
      const token = yield* accessToken;
      const issued = yield* loadModule(() => import("./session-operation.ts")).pipe(
        Effect.flatMap(({ signIn }) => signIn({ body: token })),
        Effect.provide(lenient),
        Effect.provideService(Credentials, Effect.succeed({ token, apiBaseUrl })),
        Effect.provideService(HttpClient.HttpClient, client),
        Effect.mapError(
          (cause) =>
            new TokenRequestFailed({
              message: `SurrealDB Cloud sign-in failed: ${cause.message || cause._tag}`,
              status: responseStatusOf(cause),
            }),
        ),
      );
      const session = reveal(issued?.token);
      if (typeof session !== "string" || session === "") {
        return yield* new TokenRequestFailed({
          message: "SurrealDB Cloud sign-in failed: the response has no session token",
        });
      }
      const expiries = [expiresAt(session), expiresAt(Redacted.value(token))].filter(
        (at) => at !== undefined,
      );
      const value: Session = {
        config: { token, sessionToken: Redacted.make(session), apiBaseUrl },
        refreshAt:
          expiries.length === 0
            ? Date.now() + FALLBACK_LIFETIME_MS
            : Math.min(...expiries) - REFRESH_WINDOW_MS,
      };
      return value;
    });
    return refreshing(mint, (session) => session.refreshAt, {
      onTimeout: (timeoutMs) =>
        new TokenRequestFailed({
          message: `SurrealDB Cloud sign-in timed out after ${timeoutMs / 1000} s`,
        }),
    }).pipe(Effect.map((session) => session.config));
  });

/**
 * Credentials from a login: `accessToken` gives a current OAuth access token
 * (issued by `https://auth.surrealdb.com/` for the audience
 * `https://api.surrealdb.com/api`), and the layer trades it for a Cloud
 * session with `POST /api/cloud/v0/signin`, on the first call that needs one
 * and again shortly before either token expires. These credentials can write.
 */
export const fromAccessToken = (config: {
  /** Runs once per sign-in, so it can refresh the login's token. */
  readonly accessToken: Effect.Effect<Redacted.Redacted<string>, TokenRequestFailed>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(
    Credentials,
    Effect.flatMap(checkOrigin(config.apiBaseUrl), (apiBaseUrl) =>
      makeSession(config.accessToken, apiBaseUrl),
    ),
  );

const EnvConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ EffectConfig.Redacted("SURREAL_CLOUD_TOKEN"),
  sessionToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("SURREAL_CLOUD_SESSION_TOKEN"),
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.String("SURREAL_CLOUD_API"),
  ),
});

/**
 * Reads the variables SurrealDB's own CLI reads: `SURREAL_CLOUD_TOKEN`
 * (required), `SURREAL_CLOUD_SESSION_TOKEN` (the Cloud session, when the token
 * is a login's access token) and `SURREAL_CLOUD_API` (the API origin).
 *
 * They are read and checked once, when the layer is built: a missing or blank
 * token, or an API origin with a path, fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ EnvConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (cause) =>
        new ConfigError({
          message: `Failed to read the SurrealDB Cloud configuration: ${cause.message}`,
        }),
    ),
    /*@__PURE__*/ Effect.flatMap(({ token, sessionToken, apiBaseUrl }) =>
      check({
        token,
        sessionToken: Option.getOrUndefined(sessionToken),
        apiBaseUrl: Option.getOrUndefined(apiBaseUrl),
      }),
    ),
    /*@__PURE__*/ Effect.map(Effect.succeed),
  ),
);
