/** Explicit API-key or pre-obtained session credentials, checked at layer setup. */

import * as Config from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Url from "effect/http/Url";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";

export const DEFAULT_API_BASE_URL = "https://api.instabox.sh";

export interface ApiKeyCredentials {
  readonly _tag: "ApiKey";
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export interface SessionAccessCredentials {
  readonly _tag: "SessionAccess";
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export type CredentialsConfig = ApiKeyCredentials | SessionAccessCredentials;

export interface ConfigInput {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}

export interface SessionConfigInput {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<
    Credentials,
    Effect.Effect<Config.Checked<CredentialsConfig>>
  >()("InstaboxCredentials") {}

/** Session-only endpoints cannot be supplied with an API-key layer. */
export class SessionCredentials
  extends /*@__PURE__*/ Context.Service<
    SessionCredentials,
    Effect.Effect<Config.Checked<SessionAccessCredentials>>
  >()("InstaboxSessionCredentials") {}

/** Public endpoints require no credential. */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "InstaboxApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

const checkBaseUrl = (given: unknown): Effect.Effect<string, ConfigError> =>
  Effect.gen(function* () {
    const parsed = typeof given === "string" ? Url.fromString(given) : undefined;
    const url = parsed !== undefined && Result.isSuccess(parsed) ? parsed.success : undefined;
    if (
      url === undefined ||
      (url.protocol !== "https:" && url.protocol !== "http:") ||
      url.username !== "" ||
      url.password !== "" ||
      url.search !== "" ||
      url.hash !== ""
    ) {
      return yield* new ConfigError({
        message:
          "The Instabox apiBaseUrl must be an http(s) URL without user info, query or fragment",
      });
    }
    return url.href.replace(/\/+$/, "");
  });

const checkToken = (read: () => { token: string; given: unknown }) =>
  Effect.gen(function* () {
    const { token, given } = yield* Effect.try({
      try: read,
      catch: () => new ConfigError({ message: "Invalid Instabox credentials configuration" }),
    });
    // Both credentials travel as HTTP header tokens, never arbitrary whitespace.
    if (typeof token !== "string" || !/^[!-~]+$/.test(token)) {
      return yield* new ConfigError({
        message: "The Instabox credential must be a nonempty printable ASCII token",
      });
    }
    const apiBaseUrl = yield* checkBaseUrl(given);
    return { token: Redacted.make(token), apiBaseUrl };
  });

/** Validate the API key and base URL without echoing configured values. */
export const check = (
  config: ConfigInput,
): Effect.Effect<Config.Checked<ApiKeyCredentials>, ConfigError> =>
  checkToken(() => ({
    token: Redacted.value(config.apiKey),
    given: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
  })).pipe(
    Effect.map(
      ({ token, apiBaseUrl }) =>
        ({ _tag: "ApiKey", apiKey: token, apiBaseUrl }) as Config.Checked<ApiKeyCredentials>,
    ),
  );

const checkSession = (
  config: SessionConfigInput,
): Effect.Effect<Config.Checked<SessionAccessCredentials>, ConfigError> =>
  checkToken(() => ({
    token: Redacted.value(config.accessToken),
    given: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
  })).pipe(
    Effect.map(
      ({ token, apiBaseUrl }) =>
        ({
          _tag: "SessionAccess",
          accessToken: token,
          apiBaseUrl,
        }) as Config.Checked<SessionAccessCredentials>,
    ),
  );

/** Authentication headers shared by REST and native WebSocket handshakes. */
export const requestHeaders = (config: CredentialsConfig): Record<string, string> =>
  config._tag === "ApiKey"
    ? { "X-API-Key": Redacted.value(config.apiKey) }
    : { Authorization: `Bearer ${Redacted.value(config.accessToken)}` };

const commonLayer = (config: Config.Checked<CredentialsConfig>): Layer.Layer<Credentials> =>
  Layer.mergeAll(
    Layer.succeed(Credentials, Effect.succeed(config)),
    Layer.succeed(ApiBaseUrl, Effect.succeed(config.apiBaseUrl)),
  );

const sessionLayer = (
  config: Config.Checked<SessionAccessCredentials>,
): Layer.Layer<Credentials | SessionCredentials> =>
  Layer.mergeAll(commonLayer(config), Layer.succeed(SessionCredentials, Effect.succeed(config)));

export const fromApiKey = (config: ConfigInput): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(Effect.map(check(config), commonLayer));

/** Use a token already obtained by the caller. This layer never logs in or refreshes it. */
export const fromSessionAccessToken = (
  config: SessionConfigInput,
): Layer.Layer<Credentials | SessionCredentials, ConfigError> =>
  Layer.unwrap(Effect.map(checkSession(config), sessionLayer));

/** Override the endpoint used by public calls, without supplying credentials. */
export const fromApiBaseUrl = (apiBaseUrl: string) =>
  Layer.effect(ApiBaseUrl, Effect.map(checkBaseUrl(apiBaseUrl), Effect.succeed));

const readToken = (key: string) =>
  Config.Redacted(key).pipe(
    Effect.mapError(
      () =>
        new ConfigError({
          message: "Instabox credential could not be read",
          key,
        }),
    ),
  );

export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.gen(function* () {
    const apiKey = yield* readToken("INSTABOX_API_KEY");
    const apiBaseUrl = yield* Config.get("INSTABOX_API_URL");
    return commonLayer(yield* check({ apiKey, apiBaseUrl }));
  }),
);

/** Explicit session-token environment layer; never falls back to INSTABOX_API_KEY. */
export const SessionCredentialsFromEnv: Layer.Layer<Credentials | SessionCredentials, ConfigError> =
  /*@__PURE__*/ Layer.unwrap(
    /*@__PURE__*/ Effect.gen(function* () {
      const accessToken = yield* readToken("INSTABOX_SESSION_ACCESS_TOKEN");
      const apiBaseUrl = yield* Config.get("INSTABOX_API_URL");
      return sessionLayer(yield* checkSession({ accessToken, apiBaseUrl }));
    }),
  );
