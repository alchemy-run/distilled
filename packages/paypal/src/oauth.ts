/**
 * PayPal credentials for the app itself, with OAuth 2.0 client credentials -- hand-written.
 *
 * Every PayPal REST call authenticates with an access token that the app
 * gets from `POST /v1/oauth2/token` with its client ID and secret (HTTP
 * Basic). {@link appCredentials} gets that token, keeps it until shortly
 * before it expires, and then gets a new one.
 * https://developer.paypal.com/api/rest/authentication/
 *
 * "Log in with PayPal" tokens only call the Identity API's user info
 * endpoint, which this SDK does not cover, so this module has no user
 * sign-in.
 *
 * @example
 * ```ts
 * import * as PaypalOAuth from "@distilled.cloud/paypal/OAuth";
 *
 * CheckoutOrdersV2.ordersCreate(order).pipe(
 *   Effect.provide(PaypalOAuth.appCredentials({ clientId, clientSecret, environment: "sandbox" })),
 * );
 * ```
 */

import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { Credentials, DEFAULT_API_BASE_URL, SANDBOX_API_BASE_URL } from "./credentials.ts";

export { TokenRequestFailed } from "@distilled.cloud/core/oauth";

class TransactionStore
  extends /*@__PURE__*/ Context.Service<TransactionStore, OAuth.TransactionStoreShape>()(
    "PaypalOAuthTransactionStore",
  ) {}

class TokenStore
  extends /*@__PURE__*/ Context.Service<TokenStore, OAuth.TokenStoreShape>()(
    "PaypalOAuthTokenStore",
  ) {}

class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "PaypalOAuthClientSecret",
  ) {}

const hosts = {
  live: { api: DEFAULT_API_BASE_URL, web: "https://www.paypal.com" },
  sandbox: { api: SANDBOX_API_BASE_URL, web: "https://www.sandbox.paypal.com" },
} as const;

const oauthFor = (environment: "live" | "sandbox") =>
  OAuth.make(
    {
      name: "PayPal",
      authorizationEndpoint: `${hosts[environment].web}/signin/authorize`,
      tokenEndpoint: `${hosts[environment].api}/v1/oauth2/token`,
      revocationEndpoint: `${hosts[environment].api}/v1/oauth2/token/terminate`,
    },
    { TransactionStore, TokenStore, ClientSecret },
  );

/**
 * PayPal credentials for the app itself: the layer trades the client ID and
 * secret from the PayPal developer dashboard for an access token, and keeps
 * it until it expires. Calls on one layer value share the token and one
 * token request at a time. An empty client ID or secret fails the layer
 * with `ConfigError`; a refused token request fails the call with
 * `TokenRequestFailed`.
 */
export const appCredentials = (options: {
  readonly clientId: string;
  readonly clientSecret: Redacted.Redacted<string>;
  /** `"sandbox"` uses `api-m.sandbox.paypal.com` for the token and the calls. Defaults to `"live"`. */
  readonly environment?: "live" | "sandbox";
}): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const environment = options.environment ?? "live";
      if (options.clientId.trim() === "" || Redacted.value(options.clientSecret).trim() === "") {
        return yield* new ConfigError({
          message: "The PayPal client ID and client secret must both be set",
        });
      }
      const token = oauthFor(environment).clientCredentials({
        clientId: options.clientId.trim(),
        clientSecret: options.clientSecret,
      });
      const context = yield* Effect.context<HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ apiKey: t.accessToken, apiBaseUrl: hosts[environment].api })),
        Effect.catchTag("InvalidGrant", (e) =>
          Effect.fail(
            new OAuth.TokenRequestFailed({
              message: `PayPal app token request failed: ${e.message}`,
            }),
          ),
        ),
        Effect.provide(context),
      );
    }),
  );
