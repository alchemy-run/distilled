/**
 * Datadog OAuth 2.0 for integrations (authorization code with PKCE) --
 * hand-written.
 *
 * Each Datadog site is its own authorization server, and a user's tokens
 * work only on their site's API. Datadog tells the app the site on the
 * redirect, in the `domain` query parameter: redeem the callback with
 * `forSite(domain).callback(...)`, and use that site's `credentials`.
 * {@link login} and the other top-level calls use US1 (`datadoghq.com`),
 * where Datadog asks apps to send every user; the user picks their region
 * there. {@link forSite} shares the stores and the secret services.
 *
 * The token requests send the client secret in the form body, as Datadog's
 * docs show. An operation called with these credentials sends
 * `Authorization: Bearer` instead of the API and application keys.
 * https://docs.datadoghq.com/extend/authorization/oauth2_in_datadog/
 *
 * @example
 * ```ts
 * import { getCurrentUser } from "@distilled.cloud/datadog/v2";
 * import * as DatadogOAuth from "@distilled.cloud/datadog/OAuth";
 *
 * // `session`: a random value in a cookie of this browser
 * const url = yield* DatadogOAuth.login({ clientId, redirectUri, scopes: ["dashboards_read"], session });
 * // ...Datadog redirects the user to redirectUri?code=...&state=...&domain=datadoghq.eu
 * const site = DatadogOAuth.forSite(domain);
 * const token = yield* site.callback(request.url, { session: request.cookies.oauth });
 * yield* site.saveToken(userId, token);
 * // any later request:
 * getCurrentUser({}).pipe(Effect.provide(site.credentials({ key: userId })));
 * // sign out:
 * yield* site.revoke(userId);
 * ```
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { ApiBaseUrl, apiBaseUrlForSite, Credentials, DEFAULT_SITE } from "./credentials.ts";

export {
  AccessDenied,
  AuthorizationFailed,
  InvalidGrant,
  SignInRequired,
  StoreError,
  TokenRequestFailed,
  UnknownState,
} from "@distilled.cloud/core/oauth";
export type {
  CallbackError,
  CallbackOptions,
  LoginError,
  LoginOptions,
  Token,
  TokenError,
  TokenStoreShape,
  Transaction,
  TransactionStoreShape,
} from "@distilled.cloud/core/oauth";

/** Where `login` keeps a transaction until `callback` takes it back. */
export class TransactionStore
  extends /*@__PURE__*/ Context.Service<TransactionStore, OAuth.TransactionStoreShape>()(
    "DatadogOAuthTransactionStore",
  )
{
  /** In memory: for an app where one process runs both `login` and `callback`. */
  static readonly memory: Layer.Layer<TransactionStore> = /*@__PURE__*/ Layer.sync(
    TransactionStore,
    OAuth.memoryTransactionStore,
  );
}

/** Where users' tokens live between requests, keyed by your own user key. */
export class TokenStore
  extends /*@__PURE__*/ Context.Service<TokenStore, OAuth.TokenStoreShape>()(
    "DatadogOAuthTokenStore",
  ) {}

/** The OAuth client's secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "DatadogOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Datadog client secret is empty" }))
    : Effect.succeed(value);

/** The OAuth client's secret from the Developer Platform. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `DD_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("DD_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "DD_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

// `domain` comes from the redirect's query and picks where the client secret goes.
const DATADOG_SITE = /^(?:[a-z0-9-]+\.)?(?:datadoghq\.com|datadoghq\.eu|ddog-gov\.com)$/;

// The web app of a site with its own subdomain (us3.datadoghq.com) has no `app.` prefix.
const appOrigin = (site: string): string =>
  site.split(".").length === 2 ? `https://app.${site}` : `https://${site}`;

/**
 * The OAuth calls of one Datadog site (`datadoghq.eu`, `us3.datadoghq.com`,
 * ...): the `domain` parameter of Datadog's redirect. `credentials` sends the
 * operations to `https://api.<site>` unless it gets another `apiBaseUrl`.
 * A site that is not a Datadog host fails every call, before any request:
 * `login` with `SdkError`, `callback` with `AuthorizationFailed`, `revoke`
 * with `TokenRequestFailed`, and the `credentials` layer with `ConfigError`.
 */
export const forSite = (site: string) => {
  const valid = DATADOG_SITE.test(site);
  const notASite = `"${site}" is not a Datadog site`;
  const oauth = OAuth.make(
    {
      name: "Datadog",
      authorizationEndpoint: `${appOrigin(site)}/oauth2/v1/authorize`,
      tokenEndpoint: `https://api.${site}/api/v2/oauth2/token`,
      revocationEndpoint: `https://api.${site}/oauth2/v1/revoke`,
      clientAuth: "body",
    },
    { TransactionStore, TokenStore, ClientSecret },
  );

  const login: typeof oauth.login = (options) =>
    valid ? oauth.login(options) : Effect.fail(new SdkError({ message: notASite }));

  const callback: typeof oauth.callback = (url, options) =>
    valid
      ? oauth.callback(url, options)
      : Effect.fail(
          new OAuth.AuthorizationFailed({ message: `The callback's domain ${notASite}` }),
        );

  const revoke: typeof oauth.revoke = (key) =>
    valid ? oauth.revoke(key) : Effect.fail(new OAuth.TokenRequestFailed({ message: notASite }));

  const credentials = (options: {
    readonly key: string;
    readonly apiBaseUrl?: string;
  }): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
    const token = oauth.token(options.key);
    return Layer.unwrap(
      Effect.gen(function* () {
        if (!valid) return yield* new ConfigError({ message: notASite });
        const apiBaseUrl = yield* checkBaseUrl(
          "Datadog apiBaseUrl",
          options.apiBaseUrl ?? apiBaseUrlForSite(site),
        );
        const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
        return Layer.mergeAll(
          Layer.succeed(
            Credentials,
            token.pipe(
              Effect.map((t) => ({ accessToken: t.accessToken, site, apiBaseUrl })),
              Effect.provide(context),
            ),
          ),
          Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
        );
      }),
    );
  };

  return { login, callback, saveToken: oauth.saveToken, revoke, credentials };
};

const us1 = /*@__PURE__*/ forSite(DEFAULT_SITE);

/** Saves a transaction and returns the US1 authorization URL to send the user to. */
export const login = us1.login;

/**
 * Redeems a redirect whose `domain` is `datadoghq.com`. For another
 * `domain`, use `forSite(domain).callback`. Pass the `session` that `login`
 * got.
 */
export const callback = us1.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = us1.saveToken;

/**
 * Signs the US1 user saved under `key` out: revokes their tokens at Datadog
 * and deletes them from the `TokenStore`.
 */
export const revoke = us1.revoke;

/**
 * Datadog credentials for the US1 user saved under `key`. Each call reads
 * the token from the `TokenStore`, refreshes it when it expires (with
 * {@link ClientSecret} when one is provided), and saves the new one. Calls
 * on one layer value share the token and one refresh at a time.
 */
export const credentials = us1.credentials;
