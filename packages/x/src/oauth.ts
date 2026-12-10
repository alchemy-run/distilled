/**
 * X OAuth 2.0 (PKCE) client built on `@distilled.cloud/oauth`.
 *
 * Endpoints, auth methods, grants, and scopes come from X's published
 * RFC 8414 authorization server metadata at
 * `https://api.x.com/.well-known/oauth-authorization-server`, plus X's
 * documented revocation endpoint `https://api.x.com/2/oauth2/revoke`
 * (https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code).
 */
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as OAuth from "@distilled.cloud/oauth";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as XCredentials from "./credentials.ts";
import { TokenRequestFailed } from "./errors.ts";
import * as XRetry from "./retry.ts";

const SCOPES = [
  "tweet.read",
  "tweet.write",
  "users.read",
  "users.email",
  "follows.read",
  "space.read",
  "mute.read",
  "like.read",
  "list.read",
  "list.write",
  "block.read",
  "block.write",
  "bookmark.read",
  "bookmark.write",
  "dm.read",
  "dm.write",
  "calls.read",
  "calls.write",
  "broadcast.read",
  "broadcast.write",
  "developer.billing.write",
  "developer.write",
  "media",
  "offline.access",
  "ads.read",
  "ads.write",
] as const;

export type Scope = (typeof SCOPES)[number];

const OAUTH_CONFIG = {
  id: "x",
  label: "X",
  retry: XRetry.Retry,
  issuer: "https://api.x.com",
  authorizationEndpoint: "https://x.com/i/oauth2/authorize",
  tokenEndpoint: "https://api.x.com/2/oauth2/token",
  revocationEndpoint: "https://api.x.com/2/oauth2/revoke",
  tokenEndpointAuthMethods: ["none", "client_secret_basic"],
  grantTypes: ["authorization_code", "refresh_token"],
  scopes: SCOPES,
} as const satisfies OAuth.ProviderConfig<Scope>;

/**
 * The app as an OAuth 2.0 client of X: its client id and, for a
 * confidential client, its secret.
 */
export class OAuthClient
  extends /*@__PURE__*/ Context.Service<OAuthClient, OAuth.OAuthClientService>()("XOAuthClient") {}

const provider = /*@__PURE__*/ OAuth.makeProvider(OAuthClient, OAUTH_CONFIG);

export const oauthClient = provider.oauthClient;
export const OAuthClientFromEnv = provider.OAuthClientFromEnv;
export const login = provider.login;
export const callback = provider.callback;
export const createAuthorizationUrl = provider.createAuthorizationUrl;
export const exchangeCode = provider.exchangeCode;
export const refreshToken = provider.refreshToken;
export const revokeToken = provider.revokeToken;
export const discover = provider.discover;

/**
 * Build an `X.Credentials` layer from a user OAuth token (e.g. from `callback()`),
 * automatically refreshing via `refreshToken` with request coalescing (Rule 16)
 * and calling `onRefresh` whenever X rotates the token.
 *
 * Uses `XOAuth.OAuthClient` from scope (`XOAuth.OAuthClientFromEnv` or `XOAuth.oauthClient(...)`).
 */
export const credentials = /*@__PURE__*/ OAuth.makeCredentials(provider, {
  credentialsTag: XCredentials.Credentials,
  checkExtra: (options: { readonly baseUrl?: string }) => {
    const origin = originFromConfig("X base URL", options.baseUrl ?? XCredentials.DEFAULT_BASE_URL);
    return typeof origin === "string" ? Effect.succeed(origin) : Effect.fail(origin);
  },
  toCredentials: (token, baseUrl): XCredentials.Config => ({
    bearerToken: token.accessToken,
    baseUrl,
  }),
  error: ({ message, status }) =>
    new TokenRequestFailed({
      message,
      ...(status !== undefined ? { status } : {}),
    }),
});

/** Options for {@link credentials}, building an auto-refreshing `X.Credentials` layer. */
export type OAuthCredentialsOptions = Parameters<typeof credentials>[0];
