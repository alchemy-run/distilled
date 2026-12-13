/**
 * Bluesky credentials -- hand-written.
 *
 * Every XRPC call goes to one service, with or without a session:
 *
 *   - {@link fromAppPassword} / {@link CredentialsFromEnv}: signs in with
 *     an app password (`com.atproto.server.createSession`) the first time a
 *     call needs a session, sends each call to the account's PDS (the host
 *     its DID document names) with `Authorization: Bearer <accessJwt>`, and
 *     refreshes the session (`com.atproto.server.refreshSession`) shortly
 *     before the access token expires.
 *   - {@link publicAppView}: no session, calls go to Bluesky's public
 *     AppView (`https://public.api.bsky.app`), which answers the
 *     `app.bsky.*` reads.
 *
 * A layer reads and checks its configuration when it is built and fails
 * there with `ConfigError` (`AGENTS.md` rule 18). Signing in happens on a
 * call, and a failed sign-in fails that call with {@link TokenRequestFailed}.
 */

import { fromBase64Url } from "@distilled.cloud/core/base64";
import type { Checked } from "@distilled.cloud/core/config";
import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import type * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { TokenRequestFailed } from "./errors.ts";

/** The entryway of accounts hosted by Bluesky; it answers `createSession` for them. */
export const DEFAULT_SERVICE = "https://bsky.social";

/** Bluesky's public AppView: `app.bsky.*` reads with no session. */
export const PUBLIC_APPVIEW = "https://public.api.bsky.app";

/** What a call is sent with: the service's origin, and the session's access token if any. */
export interface Session {
  /** Origin calls go to (`https://morel.us-east.host.bsky.network`). */
  readonly service: string;
  /** `Authorization: Bearer` value; absent for calls without a session. */
  readonly accessJwt?: Redacted.Redacted<string>;
  /** The signed-in account's DID; absent without a session. */
  readonly did?: string;
}

/**
 * Resolves the session for every request. It fails only when signing in
 * (or refreshing the session) fails, with {@link TokenRequestFailed}.
 */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Session, TokenRequestFailed>>()(
    "BlueskyCredentials",
  ) {}

export interface AppPasswordConfig {
  /** Handle (`alice.bsky.social`), DID or email of the account. */
  readonly identifier: string;
  /** An app password (Settings > Privacy and security > App passwords). */
  readonly password: Redacted.Redacted<string>;
  /**
   * Host or origin to sign in at: the account's PDS or its entryway.
   * Default {@link DEFAULT_SERVICE}.
   */
  readonly service?: string;
  /** The email code, for an account that asks for one at sign-in. */
  readonly authFactorToken?: Redacted.Redacted<string>;
}

/**
 * Check an app-password configuration: the identifier is set and `service`
 * names an origin. The one place that says a configuration is checked.
 */
export const check = (
  config: AppPasswordConfig,
): Effect.Effect<Checked<AppPasswordConfig>, ConfigError> => {
  if (config.identifier.trim() === "") {
    return Effect.fail(new ConfigError({ message: "Bluesky identifier must not be empty" }));
  }
  if (Redacted.value(config.password) === "") {
    return Effect.fail(new ConfigError({ message: "Bluesky app password must not be empty" }));
  }
  const service = originFromConfig("Bluesky service", config.service ?? DEFAULT_SERVICE);
  return typeof service === "string"
    ? Effect.succeed({ ...config, service } as Checked<AppPasswordConfig>)
    : Effect.fail(service);
};

/** A session the server issued. */
interface Issued {
  readonly session: Session;
  readonly refreshJwt: Redacted.Redacted<string>;
  readonly refreshAt: number;
}

/** Refresh this long before the access token's `exp`. */
const REFRESH_WINDOW_MS = 60_000;
/** For an access token whose `exp` can't be read. */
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

/** The PDS origin a DID document names (`#atproto_pds`), if it names a valid one. */
const pdsOf = (didDoc: unknown): string | undefined => {
  const services = (didDoc as { service?: unknown } | null)?.service;
  if (!Array.isArray(services)) return undefined;
  for (const entry of services) {
    const { id, serviceEndpoint } = (entry ?? {}) as { id?: unknown; serviceEndpoint?: unknown };
    if (
      typeof id === "string" &&
      id.endsWith("#atproto_pds") &&
      typeof serviceEndpoint === "string"
    ) {
      const origin = originFromConfig("PDS", serviceEndpoint);
      return typeof origin === "string" ? origin : undefined;
    }
  }
  return undefined;
};

const str = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

const failed = (
  step: string,
  response: HttpClientResponse.HttpClientResponse | undefined,
  body: unknown,
  reason?: string,
) => {
  const error = str((body as { error?: unknown } | null)?.error);
  const message = str((body as { message?: unknown } | null)?.message);
  return new TokenRequestFailed({
    message: `Bluesky ${step} failed: ${message ?? error ?? reason ?? `HTTP ${response?.status}`}`,
    status: response?.status,
    code: error,
  });
};

/**
 * Builds the session cache of one app-password configuration. The returned
 * effect signs in on first use, reuses the session until 60 s before its
 * access token expires, then refreshes it (signing in again if the refresh
 * fails). Concurrent calls on a cold or stale cache share one request
 * (core `refreshing`).
 */
export const makeAppPasswordSession = (
  config: Checked<AppPasswordConfig>,
): Effect.Effect<Effect.Effect<Session, TokenRequestFailed>, never, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    const service = config.service!;
    let last: Issued | undefined;

    const xrpc = (step: string, request: HttpClientRequest.HttpClientRequest) =>
      client.execute(request).pipe(
        Effect.mapError((cause) => failed(step, cause.response, undefined, cause.message)),
        Effect.flatMap((response) =>
          response.json.pipe(
            // A body that is not JSON still ends in TokenRequestFailed below:
            // with the HTTP status for a failed response, and as "no session
            // tokens" for a 2xx.
            Effect.orElseSucceed((): unknown => undefined),
            Effect.flatMap((body) =>
              response.status >= 200 && response.status < 300
                ? Effect.succeed(body)
                : Effect.fail(failed(step, response, body)),
            ),
          ),
        ),
      );

    const issued = (step: string, body: unknown, origin: string) => {
      const b = (body ?? {}) as Record<string, unknown>;
      const accessJwt = str(b.accessJwt);
      const refreshJwt = str(b.refreshJwt);
      if (accessJwt === undefined || refreshJwt === undefined) {
        return Effect.fail(failed(step, undefined, body, "the response has no session tokens"));
      }
      const exp = expiresAt(accessJwt);
      const value: Issued = {
        session: {
          service: pdsOf(b.didDoc) ?? origin,
          accessJwt: Redacted.make(accessJwt),
          did: str(b.did),
        },
        refreshJwt: Redacted.make(refreshJwt),
        refreshAt: exp === undefined ? Date.now() + FALLBACK_LIFETIME_MS : exp - REFRESH_WINDOW_MS,
      };
      last = value;
      return Effect.succeed(value);
    };

    const createSession = xrpc(
      "sign-in",
      HttpClientRequest.post(`${service}/xrpc/com.atproto.server.createSession`).pipe(
        HttpClientRequest.bodyJsonUnsafe({
          identifier: config.identifier,
          password: Redacted.value(config.password),
          ...(config.authFactorToken
            ? { authFactorToken: Redacted.value(config.authFactorToken) }
            : {}),
        }),
      ),
    ).pipe(Effect.flatMap((body) => issued("sign-in", body, service)));

    const refreshSession = (previous: Issued) =>
      xrpc(
        "session refresh",
        HttpClientRequest.post(
          `${previous.session.service}/xrpc/com.atproto.server.refreshSession`,
        ).pipe(HttpClientRequest.bearerToken(Redacted.value(previous.refreshJwt))),
      ).pipe(Effect.flatMap((body) => issued("session refresh", body, previous.session.service)));

    const mint = Effect.suspend(() =>
      last === undefined
        ? createSession
        : // A refresh token that expired or was revoked: sign in again, and
          // fail with that sign-in's error if it fails too.
          Effect.catch(refreshSession(last), () => createSession),
    );

    return refreshing(mint, (value) => value.refreshAt, {
      onTimeout: (timeoutMs) =>
        new TokenRequestFailed({
          message: `Bluesky sign-in timed out after ${timeoutMs / 1000} s`,
        }),
    }).pipe(Effect.map((value) => value.session));
  });

/**
 * Sign in with an app password. The configuration is checked when the
 * layer is built; the first call that runs signs in.
 */
export const fromAppPassword = (
  config: AppPasswordConfig,
): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(Credentials, Effect.flatMap(check(config), makeAppPasswordSession));

/**
 * No session: every call goes to `service` (default {@link PUBLIC_APPVIEW})
 * without `Authorization`. Bluesky's public AppView answers the `app.bsky.*`
 * reads (`getProfile`, `getPosts`, `getPostThread`, `getAuthorFeed`, ...).
 */
export const publicAppView = (config?: {
  readonly service?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.suspend(() => {
      const service = originFromConfig("Bluesky service", config?.service ?? PUBLIC_APPVIEW);
      return typeof service === "string"
        ? Effect.succeed(Effect.succeed({ service }))
        : Effect.fail(service);
    }),
  );

const EnvConfig = /*@__PURE__*/ EffectConfig.all({
  identifier: /*@__PURE__*/ EffectConfig.String("BLUESKY_IDENTIFIER"),
  password: /*@__PURE__*/ EffectConfig.Redacted("BLUESKY_APP_PASSWORD"),
  service: /*@__PURE__*/ EffectConfig.option(EffectConfig.String("BLUESKY_SERVICE")),
});

/**
 * Signs in with `BLUESKY_IDENTIFIER` and `BLUESKY_APP_PASSWORD`, at
 * `BLUESKY_SERVICE` (default {@link DEFAULT_SERVICE}). The variables are read
 * through `@distilled.cloud/core/config`, so a provided `ConfigProvider`
 * supplies them, and checked once, when the layer is built: a missing or
 * empty one fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =
  /*@__PURE__*/ Layer.effect(
    Credentials,
    /*@__PURE__*/ Effect.gen(function* () {
      const env = yield* EnvConfig.pipe(
        Effect.mapError(
          (cause) =>
            new ConfigError({
              message: `Failed to read Bluesky configuration: ${cause.message}`,
            }),
        ),
      );
      const checked = yield* check({
        identifier: env.identifier,
        password: env.password,
        service: Option.getOrUndefined(env.service),
      });
      return yield* makeAppPasswordSession(checked);
    }),
  );
