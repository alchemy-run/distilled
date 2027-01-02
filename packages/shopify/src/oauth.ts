/**
 * Shopify credentials for the app itself, with the OAuth 2.0 client credentials grant -- hand-written.
 *
 * An app created in the Dev Dashboard and installed on a store of your
 * organization trades its client ID and secret for an Admin API access token
 * at `POST https://<shop>.myshopify.com/admin/oauth/access_token`, with no
 * merchant interaction. The token lasts 24 hours; {@link appCredentials}
 * keeps it and gets a new one before it expires.
 * https://shopify.dev/docs/apps/build/authentication-authorization/client-credentials-grant
 *
 * @example
 * ```ts
 * import * as ShopifyOAuth from "@distilled.cloud/shopify/OAuth";
 *
 * listWebhooks().pipe(
 *   Effect.provide(GraphQLLive),
 *   Effect.provide(ShopifyOAuth.appCredentials({ shop: "example", clientId, clientSecret })),
 * );
 * ```
 */

import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { type Config, Credentials, normalizeShopDomain } from "./credentials.ts";

export { TokenRequestFailed } from "@distilled.cloud/core/oauth";

class TransactionStore
  extends /*@__PURE__*/ Context.Service<TransactionStore, OAuth.TransactionStoreShape>()(
    "ShopifyOAuthTransactionStore",
  ) {}

class TokenStore
  extends /*@__PURE__*/ Context.Service<TokenStore, OAuth.TokenStoreShape>()(
    "ShopifyOAuthTokenStore",
  ) {}

class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "ShopifyOAuthClientSecret",
  ) {}

const oauthFor = (shop: string) =>
  OAuth.make(
    {
      name: "Shopify",
      authorizationEndpoint: `https://${shop}/admin/oauth/authorize`,
      tokenEndpoint: `https://${shop}/admin/oauth/access_token`,
      // Shopify has no revocation endpoint; this module exports no `revoke`.
      revocationEndpoint: `https://${shop}/admin/oauth/access_token`,
      clientAuth: "body",
      scopeSeparator: ",",
    },
    { TransactionStore, TokenStore, ClientSecret },
  );

/**
 * Shopify Admin API credentials for the app itself on one store: the layer
 * trades the client ID and secret from the Dev Dashboard for an access
 * token, and keeps it until it expires. Calls on one layer value share the
 * token and one token request at a time. A bad shop domain or an empty
 * client ID or secret fails the layer with `ConfigError`; a refused token
 * request fails the call.
 */
export const appCredentials = (options: {
  /** Shop domain (`example.myshopify.com`) or bare subdomain (`example`). */
  readonly shop: string;
  readonly clientId: string;
  readonly clientSecret: Redacted.Redacted<string>;
}): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const shop = yield* normalizeShopDomain(options.shop);
      if (options.clientId.trim() === "" || Redacted.value(options.clientSecret).trim() === "") {
        return yield* new ConfigError({
          message: "The Shopify client ID and client secret must both be set",
        });
      }
      const token = oauthFor(shop).clientCredentials({
        clientId: options.clientId.trim(),
        clientSecret: options.clientSecret,
      });
      const context = yield* Effect.context<HttpClient.HttpClient>();
      return token.pipe(
        Effect.map(
          (t) =>
            ({
              accessToken: t.accessToken,
              shop,
              apiBaseUrl: `https://${shop}`,
            }) as Checked<Config>,
        ),
        Effect.catchTag("InvalidGrant", (e) =>
          Effect.fail(
            new OAuth.TokenRequestFailed({
              message: `Shopify app token request failed: ${e.message}`,
            }),
          ),
        ),
        Effect.provide(context),
      );
    }),
  );
