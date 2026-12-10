/**
 * OAuth 2.0 / 2.1 client configuration, wire types, endpoint resolution, and
 * RFC response decoders shared across `@distilled.cloud/oauth`.
 */
import * as EffectConfig from "@distilled.cloud/core/config";
import { type Checked, ConfigError } from "@distilled.cloud/core/config";
import type { RefreshingOptions } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { InvalidInput, OAuthParseError, type SdkError } from "./errors.ts";
import type { AuthorizationParamsInput, ParseCallbackOptions } from "./pkce.ts";
import { hasUrlScheme, isSecureOAuthUrl, parseOAuthUrl, stripTrailingSlashes } from "./url.ts";

/** RFC 7591 §2 / RFC 6749 §2.3 / RFC 7523 client authentication methods. */
export type ClientAuthMethod =
  | "client_secret_basic"
  | "client_secret_post"
  | "private_key_jwt"
  | "client_secret_jwt"
  | "none";

/** Standard RFC 6749 / 7523 / 8628 / 8693 grant type identifiers. */
export const GRANT_TYPES = {
  authorizationCode: "authorization_code",
  refreshToken: "refresh_token",
  clientCredentials: "client_credentials",
  deviceCode: "urn:ietf:params:oauth:grant-type:device_code",
  tokenExchange: "urn:ietf:params:oauth:grant-type:token-exchange",
  jwtBearer: "urn:ietf:params:oauth:grant-type:jwt-bearer",
} as const;

/** RFC 7523 §2.2 JWT client assertion type URN. */
export const JWT_CLIENT_ASSERTION_TYPE = "urn:ietf:params:oauth:client-assertion-type:jwt-bearer";

/** RFC 8693 §3 standard token type identifiers. */
export const TOKEN_TYPES = {
  accessToken: "urn:ietf:params:oauth:token-type:access_token",
  refreshToken: "urn:ietf:params:oauth:token-type:refresh_token",
  idToken: "urn:ietf:params:oauth:token-type:id_token",
  jwt: "urn:ietf:params:oauth:token-type:jwt",
} as const;

/** Hook invoked per request to sign an RFC 9449 DPoP proof JWT (and re-sign on `DPoP-Nonce`). */
export type DpopProofGenerator = (ctx: {
  readonly method: string;
  readonly url: string;
  readonly nonce?: string;
}) => Effect.Effect<Redacted.Redacted<string>, SdkError>;

/** Hook invoked per request to mint an RFC 7523 §2.2 JWT client assertion. */
export type ClientAssertionGenerator = (ctx: {
  readonly endpoint: string;
}) => Effect.Effect<Redacted.Redacted<string>, SdkError>;

/** Checked runtime configuration of an OAuth 2.0 client. */
export interface OAuthClientConfig {
  readonly clientId: string;
  /** Confidential client secret. Public clients omit it. */
  readonly clientSecret?: Redacted.Redacted<string> | undefined;
  /**
   * RFC 7523 §2.2 client assertion generator for `private_key_jwt` or
   * `client_secret_jwt` authentication.
   */
  readonly clientAssertion?: ClientAssertionGenerator | undefined;
  /**
   * RFC 9449 DPoP proof generator. When set, every token/PAR request carries a
   * `DPoP` header and retries once automatically on `use_dpop_nonce`.
   */
  readonly dpop?: DpopProofGenerator | undefined;
  /** Origin (and optional tenant path, without trailing slash) for relative or overridden OAuth endpoints. */
  readonly oauthBaseUrl?: string | undefined;
  /** Default registered callback URI (used by `login`, `createAuthorizationUrl`, `exchangeCode`, and PAR; per-call wins). */
  readonly redirectUri?: string | undefined;
  /** Explicit client authentication override. */
  readonly clientAuth?: ClientAuthMethod | undefined;
}

interface OAuthClientDefaults {
  readonly label: string;
  readonly oauthBaseUrl?: string | undefined;
  readonly perTenant?: boolean | undefined;
}

/** Requires `oauthBaseUrl` when `Defaults` marks the provider `perTenant: true`. */
export type OAuthClientConfigOf<Defaults extends OAuthClientDefaults> = Defaults extends {
  readonly perTenant: true;
}
  ? OAuthClientConfig & { readonly oauthBaseUrl: string }
  : OAuthClientConfig;

export type OAuthClientService = Effect.Effect<Checked<OAuthClientConfig>>;

/** Generic `OAuthClient` service tag for standalone `@distilled.cloud/oauth` calls. */
export class OAuthClient
  extends /*@__PURE__*/ Context.Service<OAuthClient, OAuthClientService>()(
    "@distilled.cloud/oauth/OAuthClient",
  ) {}

/** Validate an {@link OAuthClientConfig} at layer build time (Rule 18). */
export const checkOAuthClient = (
  label: string,
  config: OAuthClientConfig,
): Effect.Effect<Checked<OAuthClientConfig>, ConfigError> => {
  if (config.clientId.length === 0) {
    return Effect.fail(
      new ConfigError({
        message: `${label} OAuth clientId must not be empty`,
      }),
    );
  }
  if (config.clientSecret !== undefined && Redacted.value(config.clientSecret).length === 0) {
    return Effect.fail(
      new ConfigError({
        message: `${label} OAuth clientSecret must not be empty (omit it for public clients)`,
      }),
    );
  }
  if (
    (config.clientAuth === "client_secret_basic" || config.clientAuth === "client_secret_post") &&
    config.clientSecret === undefined
  ) {
    return Effect.fail(
      new ConfigError({
        message: `${label} OAuth clientAuth "${config.clientAuth}" requires clientSecret`,
      }),
    );
  }
  if (
    (config.clientAuth === "private_key_jwt" || config.clientAuth === "client_secret_jwt") &&
    config.clientAssertion === undefined
  ) {
    return Effect.fail(
      new ConfigError({
        message: `${label} OAuth clientAuth "${config.clientAuth}" requires clientAssertion`,
      }),
    );
  }
  if (config.oauthBaseUrl !== undefined) {
    const parsedBase = URL.parse(config.oauthBaseUrl);
    if (
      parsedBase === null ||
      !isSecureOAuthUrl(parsedBase) ||
      parsedBase.search.length > 0 ||
      parsedBase.hash.length > 0
    ) {
      return Effect.fail(
        new ConfigError({
          message: `${label} OAuth oauthBaseUrl "${config.oauthBaseUrl}" must be an https URL (or loopback http) with no query or fragment`,
        }),
      );
    }
  }
  if (config.redirectUri !== undefined) {
    const parsedRedirect = URL.parse(config.redirectUri);
    if (parsedRedirect === null || parsedRedirect.hash.length > 0) {
      return Effect.fail(
        new ConfigError({
          message: `${label} OAuth redirectUri "${config.redirectUri}" must be a valid URL with no fragment (RFC 6749 §3.1.2)`,
        }),
      );
    }
  }
  const normalized: OAuthClientConfig =
    config.oauthBaseUrl !== undefined
      ? { ...config, oauthBaseUrl: stripTrailingSlashes(config.oauthBaseUrl) }
      : { ...config };
  return Effect.succeed(normalized as Checked<OAuthClientConfig>);
};

const buildClientService = (
  defaults: OAuthClientDefaults,
  input: OAuthClientConfig,
): Effect.Effect<OAuthClientService, ConfigError> => {
  const oauthBaseUrl = input.oauthBaseUrl ?? defaults.oauthBaseUrl;
  if (defaults.perTenant === true && oauthBaseUrl === undefined) {
    return Effect.fail(
      new ConfigError({
        message: `${defaults.label} OAuth oauthBaseUrl is required: every ${defaults.label} customer has a host of their own`,
      }),
    );
  }
  return checkOAuthClient(defaults.label, {
    clientId: input.clientId,
    clientSecret: input.clientSecret,
    clientAssertion: input.clientAssertion,
    dpop: input.dpop,
    oauthBaseUrl,
    redirectUri: input.redirectUri,
    clientAuth: input.clientAuth,
  }).pipe(Effect.map((checked) => Effect.succeed(checked)));
};

/** Build a provider's `oauthClient(config)` layer constructor. */
export const oauthClientLayer =
  <Self, const Defaults extends OAuthClientDefaults>(
    tag: Context.Key<Self, OAuthClientService>,
    defaults: Defaults,
  ) =>
  (input: OAuthClientConfigOf<Defaults>): Layer.Layer<Self, ConfigError> =>
    Layer.effect(tag, buildClientService(defaults, input));

/** Build a provider's `OAuthClientFromEnv` layer (reads and validates env vars at build time). */
export const oauthClientFromEnv = <Self>(
  tag: Context.Key<Self, OAuthClientService>,
  defaults: OAuthClientDefaults & {
    readonly env: {
      readonly clientId: string;
      readonly clientSecret: string;
      readonly baseUrl: string;
      readonly redirectUri?: string;
    };
  },
): Layer.Layer<Self, ConfigError> =>
  Layer.effect(
    tag,
    EffectConfig.all({
      clientId: EffectConfig.String(defaults.env.clientId),
      clientSecret: EffectConfig.Redacted(defaults.env.clientSecret).pipe(
        EffectConfig.withDefault(undefined),
      ),
      oauthBaseUrl:
        defaults.perTenant === true && defaults.oauthBaseUrl === undefined
          ? EffectConfig.String(defaults.env.baseUrl)
          : EffectConfig.String(defaults.env.baseUrl).pipe(
              EffectConfig.withDefault(defaults.oauthBaseUrl),
            ),
      ...(defaults.env.redirectUri !== undefined
        ? {
            redirectUri: EffectConfig.String(defaults.env.redirectUri).pipe(
              EffectConfig.withDefault(undefined),
            ),
          }
        : {}),
    }).pipe(
      Effect.mapError((cause) => {
        const msg = String(cause);
        const missingBaseUrl =
          defaults.perTenant === true &&
          defaults.oauthBaseUrl === undefined &&
          msg.includes(defaults.env.baseUrl);
        return new ConfigError({
          message: missingBaseUrl
            ? `${defaults.env.baseUrl} environment variable is required`
            : `${defaults.env.clientId} environment variable is required`,
          key: missingBaseUrl ? defaults.env.baseUrl : defaults.env.clientId,
        });
      }),
      Effect.flatMap((raw) => {
        // Treat empty env values (e.g. `X_CLIENT_SECRET=""` in CI) as unset.
        const clientSecret =
          raw.clientSecret !== undefined && Redacted.value(raw.clientSecret).length > 0
            ? raw.clientSecret
            : undefined;
        const oauthBaseUrl =
          raw.oauthBaseUrl !== undefined && raw.oauthBaseUrl.trim().length > 0
            ? raw.oauthBaseUrl.trim()
            : defaults.oauthBaseUrl;
        const redirectUri =
          raw.redirectUri !== undefined && raw.redirectUri.trim().length > 0
            ? raw.redirectUri.trim()
            : undefined;
        return buildClientService(defaults, {
          clientId: raw.clientId,
          clientSecret,
          oauthBaseUrl,
          redirectUri,
        });
      }),
    ),
  );

/** Build a standalone {@link OAuthClient} layer. */
export const oauthClient = (input: OAuthClientConfig): Layer.Layer<OAuthClient, ConfigError> =>
  Layer.effect(OAuthClient, buildClientService({ label: "OAuth" }, input));

/** Choose the client authentication method from the client's credentials and server metadata. */
export const resolveClientAuth = (
  client: OAuthClientConfig,
  accepted: ReadonlyArray<string> | undefined,
): ClientAuthMethod => {
  if (client.clientAuth !== undefined) return client.clientAuth;
  if (client.clientAssertion !== undefined) {
    if (accepted === undefined || accepted.includes("private_key_jwt")) return "private_key_jwt";
    if (accepted.includes("client_secret_jwt")) return "client_secret_jwt";
  }
  if (client.clientSecret === undefined) return "none";
  if (accepted === undefined || accepted.includes("client_secret_basic")) {
    return "client_secret_basic";
  }
  if (accepted.includes("client_secret_post")) return "client_secret_post";
  return accepted.includes("none") ? "none" : "client_secret_basic";
};

/** Resolve an absolute or relative endpoint URL against an optional `oauthBaseUrl` override. */
const resolveEndpointUrl = (
  endpoint: string,
  baseUrl: string | undefined,
): Effect.Effect<string, InvalidInput> =>
  Effect.gen(function* () {
    if (hasUrlScheme(endpoint)) {
      const parsed = yield* parseOAuthUrl("endpoint", endpoint, { rfc: "RFC 6749 §3.2" });
      if (baseUrl !== undefined) {
        const parsedBase = yield* parseOAuthUrl("oauthBaseUrl", baseUrl, { forbidQuery: true });
        return `${stripTrailingSlashes(parsedBase.toString())}${parsed.pathname}${parsed.search}`;
      }
      return endpoint;
    }
    if (baseUrl === undefined) {
      return yield* new InvalidInput({
        member: "oauthBaseUrl",
        message: `Relative OAuth endpoint "${endpoint}" requires an oauthBaseUrl`,
      });
    }
    const parsedBase = yield* parseOAuthUrl("oauthBaseUrl", baseUrl, { forbidQuery: true });
    const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
    return `${stripTrailingSlashes(parsedBase.toString())}${path}`;
  });

/**
 * Resolve a provider or standalone endpoint obeying Rule 15 ("call wins over
 * layer"): an explicit absolute endpoint passed on a standalone call is never
 * rewritten by `client.baseUrl`; relative endpoints and overridden provider
 * default endpoints inherit `client.baseUrl`.
 */
export const resolveProviderEndpoint = (
  endpoint: string,
  isFixedEndpoint: boolean,
  clientBaseUrl: string | undefined,
  defaultBaseUrl: string | undefined,
): Effect.Effect<string, InvalidInput> => {
  const normalizedDefault =
    defaultBaseUrl !== undefined ? stripTrailingSlashes(defaultBaseUrl) : undefined;
  const effectiveBaseUrl = !hasUrlScheme(endpoint)
    ? clientBaseUrl
    : isFixedEndpoint && clientBaseUrl !== undefined && clientBaseUrl !== normalizedDefault
      ? clientBaseUrl
      : undefined;
  return resolveEndpointUrl(endpoint, effectiveBaseUrl);
};

// ============================================================================
// Wire response & input types across all supported RFCs
// ============================================================================

/** RFC 6749 §5.1 / RFC 8693 §2.2.1 token response. All token values are `Redacted`. */
export interface TokenResponse {
  readonly accessToken: Redacted.Redacted<string>;
  readonly tokenType: string;
  readonly expiresIn?: number;
  readonly refreshToken?: Redacted.Redacted<string>;
  readonly scope?: string;
  readonly idToken?: Redacted.Redacted<string>;
  /** RFC 8693 §2.2.1 `issued_token_type`. */
  readonly issuedTokenType?: string;
}

/** RFC 7662 §2.2 token introspection response. */
export interface IntrospectionResponse {
  readonly active: boolean;
  readonly scope?: string;
  readonly clientId?: string;
  readonly username?: string;
  readonly tokenType?: string;
  readonly exp?: number;
  readonly iat?: number;
  readonly nbf?: number;
  readonly sub?: string;
  readonly aud?: string | ReadonlyArray<string>;
  readonly iss?: string;
  readonly jti?: string;
  /** Full parsed JSON object for provider-specific claims. */
  readonly claims: Readonly<Record<string, unknown>>;
}

/** RFC 8628 §3.2 device authorization response. */
export interface DeviceAuthorizationResponse {
  readonly deviceCode: Redacted.Redacted<string>;
  readonly userCode: string;
  readonly verificationUri: string;
  readonly verificationUriComplete?: string;
  readonly expiresIn: number;
  readonly interval?: number;
}

/** RFC 9126 §2.2 pushed authorization request response, paired with PKCE/state and redirect URL. */
export interface PushedAuthorizationResponse {
  readonly requestUri: string;
  readonly expiresIn: number;
  /** Ready-to-redirect URL (`authorizationEndpoint?client_id=...&request_uri=...`), when `authorizationEndpoint` is known. */
  readonly url?: string;
  readonly state?: string;
  readonly codeVerifier?: Redacted.Redacted<string>;
  readonly codeChallenge?: string;
  readonly codeChallengeMethod?: "S256";
}

/** RFC 7591 §3.2.1 dynamic client registration response. Secrets are `Redacted`. */
export interface ClientRegistrationResponse {
  readonly clientId: string;
  readonly clientSecret?: Redacted.Redacted<string>;
  readonly clientIdIssuedAt?: number;
  readonly clientSecretExpiresAt?: number;
  readonly registrationAccessToken?: Redacted.Redacted<string>;
  readonly registrationClientUri?: string;
  /** Non-secret metadata fields returned by the authorization server. */
  readonly metadata: Readonly<Record<string, unknown>>;
}

/** Options for starting an OAuth 2.0 login flow via `login()`. */
export interface LoginOptions<Scope extends string = string> {
  readonly scopes?: ReadonlyArray<Scope> | string;
  /** Override `OAuthClient.redirectUri` for this login. */
  readonly redirectUri?: string;
  /** OIDC / OAuth prompt hint (e.g. `"login"`, `"consent"`, `"select_account"`, `"none"`). */
  readonly prompt?: "login" | "consent" | "select_account" | "none" | (string & {});
  /** OIDC `login_hint` parameter (e.g. user email or handle). */
  readonly loginHint?: string;
  /** PKCE S256 (default: `true`). Pass `false` only for legacy servers that reject PKCE. */
  readonly pkce?: boolean;
  /** Additional provider-specific query parameters. */
  readonly extraParams?: Readonly<Record<string, string | undefined>>;
}

/** Return value of `login()`: redirect the user to `url` and bind `state` to their session cookie. */
export interface LoginResult {
  readonly url: string;
  readonly state: string;
}

/** Options for completing an OAuth 2.0 callback via `callback()`. */
export interface CallbackOptions extends ParseCallbackOptions {
  /** Reject transactions older than `maxAgeMs` with `UnknownState` (default: 10 minutes). */
  readonly maxAgeMs?: number;
  /** Additional provider-specific form parameters for the token exchange. */
  readonly extraParams?: Readonly<Record<string, string | undefined>>;
}

/** RFC 6749 §4.1.3 authorization code exchange. */
export interface ExchangeCodeInput {
  readonly code: string | Redacted.Redacted<string>;
  readonly redirectUri?: string;
  readonly codeVerifier?: string | Redacted.Redacted<string>;
  readonly extraParams?: Readonly<Record<string, string | undefined>>;
}

/** RFC 6749 §6 refresh token grant. */
export interface RefreshTokenInput<Scope extends string = string> {
  readonly refreshToken: string | Redacted.Redacted<string>;
  readonly scopes?: ReadonlyArray<Scope> | string;
  readonly extraParams?: Readonly<Record<string, string | undefined>>;
}

/** RFC 6749 §4.4 client credentials grant. */
export interface ClientCredentialsInput<Scope extends string = string> {
  readonly scopes?: ReadonlyArray<Scope> | string;
  readonly extraParams?: Readonly<Record<string, string | undefined>>;
}

/** RFC 7009 token revocation input. */
export interface RevokeTokenInput {
  readonly token: string | Redacted.Redacted<string>;
  readonly tokenTypeHint?: "access_token" | "refresh_token" | (string & {});
  readonly extraParams?: Readonly<Record<string, string | undefined>>;
}

/** RFC 7662 token introspection input. */
export type IntrospectTokenInput = RevokeTokenInput;

/** RFC 8628 §3.1 device authorization request. */
export interface DeviceAuthorizationInput<Scope extends string = string> {
  readonly scopes?: ReadonlyArray<Scope> | string;
  readonly extraParams?: Readonly<Record<string, string | undefined>>;
}

/** RFC 8628 §3.4 device access token request. */
export interface ExchangeDeviceCodeInput {
  readonly deviceCode: string | Redacted.Redacted<string>;
  readonly extraParams?: Readonly<Record<string, string | undefined>>;
}

/** RFC 8693 §2.1 token exchange request. */
export interface ExchangeTokenInput<Scope extends string = string> {
  readonly subjectToken: string | Redacted.Redacted<string>;
  readonly subjectTokenType: string;
  readonly resource?: string | ReadonlyArray<string>;
  readonly audience?: string | ReadonlyArray<string>;
  readonly scopes?: ReadonlyArray<Scope> | string;
  readonly requestedTokenType?: string;
  readonly actorToken?: string | Redacted.Redacted<string>;
  readonly actorTokenType?: string;
  readonly extraParams?: Readonly<Record<string, string | undefined>>;
}

/** RFC 7523 §2.1 JWT bearer authorization grant. */
export interface ExchangeJwtBearerInput<Scope extends string = string> {
  readonly assertion: string | Redacted.Redacted<string>;
  readonly scopes?: ReadonlyArray<Scope> | string;
  readonly extraParams?: Readonly<Record<string, string | undefined>>;
}

/** RFC 9126 Pushed Authorization Request input (same PKCE/state options as `createAuthorizationUrl`). */
export type PushAuthorizationRequestInput<Scope extends string = string> =
  AuthorizationParamsInput<Scope>;

/** RFC 7591 §2 dynamic client registration metadata request. */
export interface RegisterClientInput {
  /** Optional initial access token sent as `Authorization: Bearer <token>` (RFC 7591 §3.1). */
  readonly initialAccessToken?: string | Redacted.Redacted<string>;
  readonly redirectUris?: ReadonlyArray<string>;
  readonly tokenEndpointAuthMethod?: ClientAuthMethod | (string & {});
  readonly grantTypes?: ReadonlyArray<string>;
  readonly responseTypes?: ReadonlyArray<string>;
  readonly clientName?: string;
  readonly clientUri?: string;
  readonly logoUri?: string;
  readonly scope?: string;
  readonly contacts?: ReadonlyArray<string>;
  readonly tosUri?: string;
  readonly policyUri?: string;
  readonly jwksUri?: string;
  readonly jwks?: Readonly<Record<string, unknown>>;
  readonly softwareId?: string;
  readonly softwareVersion?: string;
  readonly softwareStatement?: string;
  /** Tenant origin (required for `perTenant: true` providers with a relative registration endpoint). */
  readonly baseUrl?: string;
  /** Additional RFC 7591 / OIDC registration metadata properties. */
  readonly extraMetadata?: Readonly<Record<string, unknown>>;
}

export interface StandaloneTokenEndpoint {
  readonly tokenEndpoint: string;
  readonly tokenEndpointAuthMethods?: ReadonlyArray<ClientAuthMethod>;
}

export interface StandaloneRevokeEndpoint {
  readonly revocationEndpoint: string;
  readonly revocationEndpointAuthMethods?: ReadonlyArray<ClientAuthMethod>;
}

export interface StandaloneIntrospectEndpoint {
  readonly introspectionEndpoint: string;
  readonly introspectionEndpointAuthMethods?: ReadonlyArray<ClientAuthMethod>;
}

export interface StandaloneDeviceEndpoint {
  readonly deviceAuthorizationEndpoint: string;
  readonly tokenEndpointAuthMethods?: ReadonlyArray<ClientAuthMethod>;
}

export interface StandaloneParEndpoint {
  readonly pushedAuthorizationRequestEndpoint: string;
  readonly authorizationEndpoint?: string;
  readonly tokenEndpointAuthMethods?: ReadonlyArray<ClientAuthMethod>;
}

export interface StandaloneRegisterEndpoint {
  readonly registrationEndpoint: string;
}

/** Custom token response decoder hook for providers with non-standard JSON envelopes (e.g. Slack). */
export type TokenResponseDecoder = (
  body: unknown,
) => Effect.Effect<TokenResponse, OAuthParseError | InvalidInput | SdkError>;

export interface PollDeviceTokenOptions {
  /** Initial polling interval in seconds. Defaults to `device.interval ?? 5` (RFC 8628 §3.2). */
  readonly intervalSeconds?: number;
  /** Maximum lifetime in seconds before failing with `ExpiredToken`. Defaults to `device.expiresIn`. */
  readonly expiresInSeconds?: number;
}

export interface CachedTokenOptions<E> extends RefreshingOptions<E> {
  /** Refresh this many milliseconds before `expiresIn` elapses. Default: 60_000 (60 s). */
  readonly refreshWindowMs?: number;
}

/**
 * User OAuth token accepted by {@link refreshingToken} (any {@link TokenResponse}
 * or saved DB record with `accessToken`, optional `refreshToken`, and `expiresAt`
 * or `expiresIn`).
 */
export interface RefreshableToken {
  readonly accessToken: Redacted.Redacted<string>;
  readonly refreshToken?: Redacted.Redacted<string>;
  /** Epoch milliseconds when `accessToken` expires. Takes precedence over `expiresIn`. */
  readonly expiresAt?: number;
  /** Lifetime in seconds from construction (used when `expiresAt` is omitted). */
  readonly expiresIn?: number;
}

/** Refreshed token passed to `onRefresh` callbacks (includes computed `expiresAt` when `expiresIn` was returned). */
export type RefreshedToken = TokenResponse & { readonly expiresAt?: number };

export interface RefreshingTokenOptions<E, R = never> extends RefreshingOptions<E> {
  /** Refresh this many milliseconds before expiry. Default: 60_000 (60 s). */
  readonly refreshWindowMs?: number;
  /** Invoked after each refresh with the updated token (preserving `refreshToken` if not rotated and carrying `expiresAt`). */
  readonly onRefresh?: (token: RefreshedToken) => Effect.Effect<void, E, R>;
  /** Error produced when the token is stale/expired and has no `refreshToken`. */
  readonly onNoRefreshToken: () => E;
}

// ============================================================================
// Decoders
// ============================================================================

export const optStr = (v: unknown): string | undefined =>
  typeof v === "string" && v.length > 0 ? v : undefined;

export const optNum = (v: unknown): number | undefined => {
  if (typeof v === "number" && Number.isFinite(v) && v >= 0) return v;
  if (typeof v === "string" && /^\d+(?:\.\d+)?$/.test(v.trim())) {
    const n = Number(v.trim());
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return undefined;
};

export const asRecord = (
  body: unknown,
  label: string,
  redactBody: boolean,
): Effect.Effect<Record<string, unknown>, OAuthParseError> =>
  body !== null && typeof body === "object" && !Array.isArray(body)
    ? Effect.succeed(body as Record<string, unknown>)
    : Effect.fail(
        new OAuthParseError({
          message: `${label} must be a JSON object`,
          body: redactBody ? "[REDACTED]" : body,
        }),
      );

/** Decode an RFC 6749 §5.1 / RFC 8693 §2.2.1 token response. */
export const decodeTokenResponse = (body: unknown): Effect.Effect<TokenResponse, OAuthParseError> =>
  Effect.flatMap(asRecord(body, "OAuth token response", true), (rec) => {
    const access = optStr(rec.access_token);
    if (access === undefined) {
      return Effect.fail(
        new OAuthParseError({
          message: "OAuth token response is missing a non-empty `access_token`",
          body: "[REDACTED]",
        }),
      );
    }
    const expiresIn = optNum(rec.expires_in);
    const refresh = optStr(rec.refresh_token);
    const scope = optStr(rec.scope);
    const idToken = optStr(rec.id_token);
    const issuedTokenType = optStr(rec.issued_token_type);
    return Effect.succeed({
      accessToken: Redacted.make(access),
      tokenType: optStr(rec.token_type) ?? "Bearer",
      ...(expiresIn !== undefined ? { expiresIn } : {}),
      ...(refresh !== undefined ? { refreshToken: Redacted.make(refresh) } : {}),
      ...(scope !== undefined ? { scope } : {}),
      ...(idToken !== undefined ? { idToken: Redacted.make(idToken) } : {}),
      ...(issuedTokenType !== undefined ? { issuedTokenType } : {}),
    });
  });

/** Decode an RFC 7662 §2.2 token introspection response. */
export const decodeIntrospectionResponse = (
  body: unknown,
): Effect.Effect<IntrospectionResponse, OAuthParseError> =>
  Effect.flatMap(asRecord(body, "OAuth introspection response", false), (rec) => {
    if (typeof rec.active !== "boolean") {
      return Effect.fail(
        new OAuthParseError({
          message:
            "OAuth introspection response is missing a boolean `active` field (RFC 7662 §2.2)",
          body,
        }),
      );
    }
    const scope = optStr(rec.scope);
    const clientId = optStr(rec.client_id);
    const username = optStr(rec.username);
    const tokenType = optStr(rec.token_type);
    const exp = optNum(rec.exp);
    const iat = optNum(rec.iat);
    const nbf = optNum(rec.nbf);
    const sub = optStr(rec.sub);
    const iss = optStr(rec.iss);
    const jti = optStr(rec.jti);
    const aud =
      typeof rec.aud === "string" ||
      (Array.isArray(rec.aud) && rec.aud.every((v) => typeof v === "string"))
        ? (rec.aud as string | ReadonlyArray<string>)
        : undefined;
    return Effect.succeed({
      active: rec.active,
      ...(scope !== undefined ? { scope } : {}),
      ...(clientId !== undefined ? { clientId } : {}),
      ...(username !== undefined ? { username } : {}),
      ...(tokenType !== undefined ? { tokenType } : {}),
      ...(exp !== undefined ? { exp } : {}),
      ...(iat !== undefined ? { iat } : {}),
      ...(nbf !== undefined ? { nbf } : {}),
      ...(sub !== undefined ? { sub } : {}),
      ...(aud !== undefined ? { aud } : {}),
      ...(iss !== undefined ? { iss } : {}),
      ...(jti !== undefined ? { jti } : {}),
      claims: rec,
    });
  });

/** Decode an RFC 8628 §3.2 device authorization response. */
export const decodeDeviceAuthorizationResponse = (
  body: unknown,
): Effect.Effect<DeviceAuthorizationResponse, OAuthParseError> =>
  Effect.flatMap(asRecord(body, "OAuth device authorization response", true), (rec) => {
    const deviceCode = optStr(rec.device_code);
    const userCode = optStr(rec.user_code);
    const verificationUri = optStr(rec.verification_uri) ?? optStr(rec.verification_url);
    const expiresIn = optNum(rec.expires_in);
    if (
      deviceCode === undefined ||
      userCode === undefined ||
      verificationUri === undefined ||
      expiresIn === undefined
    ) {
      return Effect.fail(
        new OAuthParseError({
          message:
            "OAuth device authorization response is missing required RFC 8628 §3.2 fields (device_code, user_code, verification_uri, expires_in)",
          body: "[REDACTED]",
        }),
      );
    }
    const verificationUriComplete = optStr(rec.verification_uri_complete);
    const interval = optNum(rec.interval);
    return Effect.succeed({
      deviceCode: Redacted.make(deviceCode),
      userCode,
      verificationUri,
      ...(verificationUriComplete !== undefined ? { verificationUriComplete } : {}),
      expiresIn,
      ...(interval !== undefined ? { interval } : {}),
    });
  });

/** Decode an RFC 7591 §3.2.1 dynamic client registration response. */
export const decodeRegistrationResponse = (
  body: unknown,
): Effect.Effect<ClientRegistrationResponse, OAuthParseError> =>
  Effect.flatMap(asRecord(body, "OAuth client registration response", true), (rec) => {
    const clientId = optStr(rec.client_id);
    if (clientId === undefined) {
      return Effect.fail(
        new OAuthParseError({
          message: "OAuth client registration response is missing `client_id` (RFC 7591 §3.2.1)",
          body: "[REDACTED]",
        }),
      );
    }
    const clientSecret = optStr(rec.client_secret);
    const clientIdIssuedAt = optNum(rec.client_id_issued_at);
    const clientSecretExpiresAt = optNum(rec.client_secret_expires_at);
    const registrationAccessToken = optStr(rec.registration_access_token);
    const registrationClientUri = optStr(rec.registration_client_uri);
    const { client_secret: _s, registration_access_token: _t, ...safeMetadata } = rec;
    return Effect.succeed({
      clientId,
      ...(clientSecret !== undefined ? { clientSecret: Redacted.make(clientSecret) } : {}),
      ...(clientIdIssuedAt !== undefined ? { clientIdIssuedAt } : {}),
      ...(clientSecretExpiresAt !== undefined ? { clientSecretExpiresAt } : {}),
      ...(registrationAccessToken !== undefined
        ? { registrationAccessToken: Redacted.make(registrationAccessToken) }
        : {}),
      ...(registrationClientUri !== undefined ? { registrationClientUri } : {}),
      metadata: safeMetadata,
    });
  });
