/**
 * Google / GCP OAuth 2.0 client built on `@distilled.cloud/oauth`.
 *
 * Endpoints, auth methods, and grants come from Google's published OpenID
 * Connect / RFC 8414 metadata at
 * `https://accounts.google.com/.well-known/openid-configuration`.
 */
import * as OAuth from "@distilled.cloud/oauth";
import * as Context from "effect/Context";
import { OAUTH_TOKEN_URL } from "./credential-providers/oauth.ts";
import * as GCPCredentials from "./credentials-service.ts";
import { GCPCredentialsError } from "./errors.ts";
import * as GCPRetry from "./retry.ts";

const SCOPES = ["openid", "email", "profile"] as const;

/**
 * Standard OpenID Connect scopes plus any Google API scope URI
 * (e.g. `"https://www.googleapis.com/auth/cloud-platform"`).
 */
export type Scope = (typeof SCOPES)[number] | (string & {});

const OAUTH_CONFIG = {
  id: "gcp",
  label: "GCP",
  retry: GCPRetry.Retry,
  issuer: "https://accounts.google.com",
  requireIssuer: true,
  authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
  tokenEndpoint: OAUTH_TOKEN_URL,
  revocationEndpoint: "https://oauth2.googleapis.com/revoke",
  deviceAuthorizationEndpoint: "https://oauth2.googleapis.com/device/code",
  tokenEndpointAuthMethods: ["client_secret_post", "client_secret_basic"],
  grantTypes: [
    "authorization_code",
    "refresh_token",
    "urn:ietf:params:oauth:grant-type:device_code",
    "urn:ietf:params:oauth:grant-type:jwt-bearer",
  ],
  scopes: SCOPES,
  env: {
    clientId: "GOOGLE_CLIENT_ID",
    clientSecret: "GOOGLE_CLIENT_SECRET",
    baseUrl: "GOOGLE_OAUTH_BASE_URL",
    redirectUri: "GOOGLE_REDIRECT_URI",
  },
} as const satisfies OAuth.ProviderConfig<Scope>;

/**
 * The app as an OAuth 2.0 client of Google / GCP: its client id and, for a
 * confidential client, its secret.
 */
export class OAuthClient
  extends /*@__PURE__*/ Context.Service<OAuthClient, OAuth.OAuthClientService>()(
    "GCPOAuthClient",
  ) {}

const provider = /*@__PURE__*/ OAuth.makeProvider(OAuthClient, OAUTH_CONFIG);

export const oauthClient = provider.oauthClient;
export const OAuthClientFromEnv = provider.OAuthClientFromEnv;
export const login = provider.login;
export const callback = provider.callback;
export const createAuthorizationUrl = provider.createAuthorizationUrl;
export const exchangeCode = provider.exchangeCode;
export const refreshToken = provider.refreshToken;
export const revokeToken = provider.revokeToken;
export const requestDeviceAuthorization = provider.requestDeviceAuthorization;
export const exchangeDeviceCode = provider.exchangeDeviceCode;
export const pollDeviceToken = provider.pollDeviceToken;
export const exchangeJwtBearer = provider.exchangeJwtBearer;
export const discover = provider.discover;

/**
 * Build a `GCP.Credentials` layer from a user OAuth token (e.g. from `callback()`),
 * serving the fresh access token immediately, automatically refreshing via
 * `refreshToken` with request coalescing (Rule 16), and calling `onRefresh`
 * (with `expiresAt` populated) whenever Google issues a new access token.
 *
 * Uses `GCPOAuth.OAuthClient` from scope (`GCPOAuth.OAuthClientFromEnv` or `GCPOAuth.oauthClient(...)`).
 */
export const credentials = /*@__PURE__*/ OAuth.makeCredentials(provider, {
  credentialsTag: GCPCredentials.Credentials,
  refreshWindowMs: GCPCredentials.REFRESH_WINDOW_MS,
  toCredentials: (token, overrides: GCPCredentials.ProviderOverrides): GCPCredentials.Config => ({
    accessToken: token.accessToken,
    project: overrides.project,
    region: overrides.region,
    quotaProject: overrides.quotaProject,
  }),
  error: ({ message, status, cause }) =>
    new GCPCredentialsError({
      message,
      ...(status !== undefined ? { status } : {}),
      ...(cause !== undefined ? { cause } : {}),
    }),
});

/** Options for {@link credentials}, building an auto-refreshing `GCP.Credentials` layer. */
export type OAuthCredentialsOptions = Parameters<typeof credentials>[0];
