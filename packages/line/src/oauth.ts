/**
 * LINE channel access tokens from the client credentials grant --
 * hand-written.
 *
 * The Messaging API acts as the channel (the bot), never as a user, so this
 * module has no sign-in: {@link appCredentials} trades the channel ID and
 * channel secret for a stateless channel access token, keeps it for its 15
 * minutes, and gets a new one when it expires. LINE Login (the user sign-in)
 * issues tokens for the LINE Login API, which this SDK does not wrap.
 * https://developers.line.biz/en/docs/basics/channel-access-token/
 *
 * @example
 * ```ts
 * import * as Line from "@distilled.cloud/line";
 * import * as LineOAuth from "@distilled.cloud/line/OAuth";
 *
 * Line.getBotInfo({}).pipe(
 *   Effect.provide(LineOAuth.appCredentials({ channelId, channelSecret })),
 * );
 * ```
 */

import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { Credentials, DEFAULT_API_BASE_URL, DEFAULT_DATA_BASE_URL } from "./credentials.ts";

export { TokenRequestFailed } from "@distilled.cloud/core/oauth";

class TransactionStore
  extends /*@__PURE__*/ Context.Service<TransactionStore, OAuth.TransactionStoreShape>()(
    "LineOAuthTransactionStore",
  ) {}

class TokenStore
  extends /*@__PURE__*/ Context.Service<TokenStore, OAuth.TokenStoreShape>()(
    "LineOAuthTokenStore",
  ) {}

class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "LineOAuthClientSecret",
  ) {}

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "LINE",
    // Unused: the Messaging API has no user sign-in; these are LINE Login's endpoints.
    authorizationEndpoint: "https://access.line.me/oauth2/v2.1/authorize",
    tokenEndpoint: "https://api.line.me/oauth2/v3/token",
    revocationEndpoint: "https://api.line.me/oauth2/v2.1/revoke",
    clientAuth: "body",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

const origin = (label: string, url: string): Effect.Effect<string, ConfigError> => {
  const checked = originFromConfig(label, url);
  return typeof checked === "string" ? Effect.succeed(checked) : Effect.fail(checked);
};

/**
 * LINE credentials for the channel itself: the layer trades the channel ID
 * and channel secret (from the LINE Developers Console) for a stateless
 * channel access token, shares it between calls, and gets a new one shortly
 * before it expires. An empty ID or secret, or a bad base URL, fails the
 * layer with `ConfigError`; a refused token request fails the call with
 * `TokenRequestFailed`.
 */
export const appCredentials = (options: {
  readonly channelId: string;
  readonly channelSecret: Redacted.Redacted<string>;
  /** API origin. Defaults to `https://api.line.me`. */
  readonly apiBaseUrl?: string;
  /** Data API origin. Defaults to `https://api-data.line.me`. */
  readonly dataBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const apiBaseUrl = yield* origin(
        "LINE API base URL",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      const dataBaseUrl = yield* origin(
        "LINE data API base URL",
        options.dataBaseUrl ?? DEFAULT_DATA_BASE_URL,
      );
      const channelId = options.channelId.trim();
      if (channelId === "" || Redacted.value(options.channelSecret).trim() === "") {
        return yield* new ConfigError({
          message: "The LINE channel ID and channel secret must both be set",
        });
      }
      const token = oauth.clientCredentials({
        clientId: channelId,
        clientSecret: options.channelSecret,
      });
      const context = yield* Effect.context<HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ channelAccessToken: t.accessToken, apiBaseUrl, dataBaseUrl })),
        Effect.catchTag("InvalidGrant", (e) =>
          Effect.fail(
            new OAuth.TokenRequestFailed({
              message: `LINE channel access token request failed: ${e.message}`,
            }),
          ),
        ),
        Effect.provide(context),
      );
    }),
  );
