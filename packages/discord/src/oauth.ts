/**
 * Discord sign-in with OAuth 2.0 (authorization code with PKCE) -- hand-written.
 *
 * A confidential client (a web server) provides {@link secret}; the token
 * requests then authenticate with HTTP Basic. A public client (a CLI or
 * desktop app) provides no secret: Discord redeems a PKCE code without one,
 * and refreshes without one when **Public Client** is on in the Developer
 * Portal. https://discord.com/developers/docs/topics/oauth2
 *
 * @example
 * ```ts
 * import * as DiscordOAuth from "@distilled.cloud/discord/OAuth";
 *
 * // `session`: a random value in a cookie of this browser; `null` in a CLI
 * const url = yield* DiscordOAuth.login({ clientId, redirectUri, scopes: ["identify", "guilds"], session });
 * // ...Discord redirects the user to redirectUri...
 * const token = yield* DiscordOAuth.callback(request.url, { session: request.cookies.oauth });
 * yield* DiscordOAuth.saveToken(userId, token);
 * // any later request:
 * Discord.getMyUser({}).pipe(Effect.provide(DiscordOAuth.credentials({ key: userId })));
 * // sign out:
 * yield* DiscordOAuth.revoke(userId);
 * ```
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as OAuth from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";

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
    "DiscordOAuthTransactionStore",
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
    "DiscordOAuthTokenStore",
  ) {}

/** The app's client secret. Leave it out for a public client. */
export class ClientSecret
  extends /*@__PURE__*/ Context.Service<ClientSecret, Redacted.Redacted<string>>()(
    "DiscordOAuthClientSecret",
  ) {}

const checkSecret = (value: Redacted.Redacted<string>) =>
  Redacted.value(value).trim() === ""
    ? Effect.fail(new ConfigError({ message: "The Discord client secret is empty" }))
    : Effect.succeed(value);

/** The client secret from the Developer Portal's OAuth2 page. An empty secret fails with `ConfigError`. */
export const secret = (value: Redacted.Redacted<string>): Layer.Layer<ClientSecret, ConfigError> =>
  Layer.effect(ClientSecret, checkSecret(value));

/** Reads `DISCORD_CLIENT_SECRET` once, when the layer is built. A missing or empty value fails with `ConfigError`. */
export const secretFromEnv: Layer.Layer<ClientSecret, ConfigError> = /*@__PURE__*/ Layer.effect(
  ClientSecret,
  /*@__PURE__*/ EffectConfig.Redacted("DISCORD_CLIENT_SECRET").pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "DISCORD_CLIENT_SECRET environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(checkSecret),
  ),
);

const oauth = /*@__PURE__*/ OAuth.make(
  {
    name: "Discord",
    authorizationEndpoint: "https://discord.com/oauth2/authorize",
    tokenEndpoint: "https://discord.com/api/oauth2/token",
    revocationEndpoint: "https://discord.com/api/oauth2/token/revoke",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

/**
 * Saves a transaction and returns the Discord authorization URL to send the
 * user to. `extraParams` carries Discord's own parameters, e.g.
 * `{ prompt: "none" }` or, with the `bot` scope, `permissions` and `guild_id`.
 */
export const login = oauth.login;

/** Redeems Discord's redirect (`?code=...&state=...`) for the user's token. Pass the `session` that `login` got. */
export const callback = oauth.callback;

/** Saves a token under `key` in the `TokenStore`, for {@link credentials}. */
export const saveToken = oauth.saveToken;

/**
 * Signs the user saved under `key` out: revokes their tokens at Discord and
 * deletes them from the `TokenStore`.
 */
export const revoke = oauth.revoke;

/**
 * Discord credentials for the user saved under `key`: a `Bearer` token. Each
 * call reads the token from the `TokenStore`, refreshes it when it expires
 * (with {@link ClientSecret} when one is provided), and saves the new one.
 * Calls on one layer value share the token and one refresh at a time.
 */
export const credentials = (options: {
  readonly key: string;
  /** Defaults to `https://discord.com/api/v10`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, TokenStore | HttpClient.HttpClient> => {
  const token = oauth.token(options.key);
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const apiBaseUrl = yield* checkBaseUrl(
        "Discord apiBaseUrl",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      const context = yield* Effect.context<TokenStore | HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ token: t.accessToken, tokenType: "Bearer" as const, apiBaseUrl })),
        Effect.provide(context),
      );
    }),
  );
};

/**
 * Discord credentials for the app's owner, with no sign-in (the client
 * credentials grant): the layer trades the client ID and secret for a
 * `Bearer` token of the user who owns the app, and keeps it until it
 * expires. An app owned by a team gets only `identify` and
 * `applications.commands.update`. An empty ID or secret fails the layer
 * with `ConfigError`.
 * https://discord.com/developers/docs/topics/oauth2#client-credentials-grant
 */
export const appCredentials = (options: {
  readonly clientId: string;
  readonly clientSecret: Redacted.Redacted<string>;
  readonly scopes: ReadonlyArray<string>;
  /** Defaults to `https://discord.com/api/v10`. */
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const apiBaseUrl = yield* checkBaseUrl(
        "Discord apiBaseUrl",
        options.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      );
      if (options.clientId.trim() === "" || Redacted.value(options.clientSecret).trim() === "") {
        return yield* new ConfigError({
          message: "The Discord client ID and client secret must both be set",
        });
      }
      const token = oauth.clientCredentials({
        clientId: options.clientId.trim(),
        clientSecret: options.clientSecret,
        scopes: options.scopes,
      });
      const context = yield* Effect.context<HttpClient.HttpClient>();
      return token.pipe(
        Effect.map((t) => ({ token: t.accessToken, tokenType: "Bearer" as const, apiBaseUrl })),
        Effect.catchTag("InvalidGrant", (e) =>
          Effect.fail(
            new OAuth.TokenRequestFailed({
              message: `Discord app token request failed: ${e.message}`,
            }),
          ),
        ),
        Effect.provide(context),
      );
    }),
  );
