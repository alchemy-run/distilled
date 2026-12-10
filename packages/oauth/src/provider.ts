/**
 * Provider factory for per-SDK root `src/oauth.ts` modules.
 *
 * Each SDK declares its nominal `OAuthClient` service class and passes its
 * provider metadata (endpoints, auth methods, grants, scopes, env vars) to
 * {@link makeProvider}. Only the operations supported by the provider's
 * configured endpoints and grants appear on the returned surface.
 */
import type * as API from "@distilled.cloud/core/api";
import type { ConfigError } from "@distilled.cloud/core/config";
import type { CryptoError } from "@distilled.cloud/core/crypto";
import type * as Retries from "@distilled.cloud/core/retry";
import type * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import type * as Layer from "effect/Layer";
import { makeOAuthOperations } from "./client.ts";
import {
  makeDiscoverOperation,
  makeDiscoverResourceOperation,
  type AuthorizationServerMetadata,
  type DiscoverInput,
  type DiscoverResourceInput,
  type ProtectedResourceMetadata,
} from "./discovery.ts";
import {
  InvalidInput,
  type OAuthCallbackError,
  type OAuthCallError,
  type OAuthDiscoveryError,
  type OAuthLoginError,
  type SdkError,
} from "./errors.ts";
import { registerProviderMeta, runCallback, runLogin, runPollDeviceToken } from "./flow.ts";
import {
  createAuthorizationUrl,
  type AuthorizationUrlResult,
  type CreateAuthorizationUrlInput,
} from "./pkce.ts";
import type { OAuthTransactionStore } from "./transaction.ts";
import {
  GRANT_TYPES,
  oauthClientFromEnv,
  oauthClientLayer,
  resolveProviderEndpoint,
  type CallbackOptions,
  type ClientAuthMethod,
  type ClientCredentialsInput,
  type ClientRegistrationResponse,
  type DeviceAuthorizationInput,
  type DeviceAuthorizationResponse,
  type ExchangeCodeInput,
  type ExchangeDeviceCodeInput,
  type ExchangeJwtBearerInput,
  type ExchangeTokenInput,
  type IntrospectionResponse,
  type IntrospectTokenInput,
  type LoginOptions,
  type LoginResult,
  type OAuthClientConfigOf,
  type OAuthClientService,
  type PollDeviceTokenOptions,
  type PushAuthorizationRequestInput,
  type PushedAuthorizationResponse,
  type RefreshTokenInput,
  type RegisterClientInput,
  type RevokeTokenInput,
  type TokenResponse,
  type TokenResponseDecoder,
} from "./types.ts";
import { stripTrailingSlashes } from "./url.ts";

/** Pure data configuration describing one provider's OAuth 2.0 server. */
export interface ProviderConfig<Scope extends string = string> {
  /** Package slug, e.g. `"x"`. */
  readonly id: string;
  /** Human-readable provider name for error messages and tags, e.g. `"X"`. */
  readonly label: string;
  /** Telemetry `rpc.system.name` (defaults to `${id}-api`). */
  readonly system?: string;
  /** Telemetry span prefix (defaults to `label`, e.g. `"X"` -> `X.OAuth.ExchangeCode`). */
  readonly prefix?: string;
  /** Provider's own Retry service tag (defaults to `@distilled.cloud/oauth`'s `Retry`). */
  readonly retry?: Context.Key<any, Retries.Policy>;
  /** RFC 8414 issuer identifier, when published. */
  readonly issuer?: string;
  /**
   * Require RFC 9207 `?iss=` on authorization callbacks (set `true` when the
   * provider advertises `authorization_response_iss_parameter_supported: true`).
   */
  readonly requireIssuer?: boolean;
  /** RFC 9728 protected resource URL, when published. */
  readonly resource?: string;
  /** Authorization endpoint URL (or path relative to `baseUrl` for per-tenant providers). */
  readonly authorizationEndpoint?: string;
  /** Token endpoint URL (or path relative to `baseUrl` for per-tenant providers). */
  readonly tokenEndpoint: string;
  /** HTTP method for token endpoint requests (default: `"POST"`; `"GET"` for non-RFC providers like Meta). */
  readonly tokenHttpMethod?: "POST" | "GET";
  /** Custom token response decoder for providers with bespoke JSON envelopes (e.g. Slack). */
  readonly decodeTokenResponse?: TokenResponseDecoder;
  /** RFC 7009 revocation endpoint URL (or relative path), when supported. */
  readonly revocationEndpoint?: string;
  /** RFC 7662 introspection endpoint URL (or relative path), when supported. */
  readonly introspectionEndpoint?: string;
  /** RFC 8628 device authorization endpoint URL (or relative path), when supported. */
  readonly deviceAuthorizationEndpoint?: string;
  /** RFC 9126 Pushed Authorization Request endpoint URL (or relative path), when supported. */
  readonly pushedAuthorizationRequestEndpoint?: string;
  /** RFC 7591 dynamic client registration endpoint URL, when supported. */
  readonly registrationEndpoint?: string;
  /** Default origin of the OAuth server (omitted when `perTenant` is `true`). */
  readonly baseUrl?: string;
  /** `true` when every customer has their own host (e.g. Okta, Auth0). */
  readonly perTenant?: boolean;
  readonly tokenEndpointAuthMethods?: ReadonlyArray<ClientAuthMethod>;
  readonly revocationEndpointAuthMethods?: ReadonlyArray<ClientAuthMethod>;
  readonly introspectionEndpointAuthMethods?: ReadonlyArray<ClientAuthMethod>;
  readonly grantTypes?: ReadonlyArray<string>;
  readonly scopes?: ReadonlyArray<Scope>;
  readonly env?: {
    readonly clientId: string;
    readonly clientSecret: string;
    readonly baseUrl: string;
    readonly redirectUri?: string;
  };
}

export type ProviderAuthorizationUrlInput<Scope extends string> = Omit<
  CreateAuthorizationUrlInput<Scope>,
  "authorizationEndpoint" | "clientId"
>;

type WhenEndpoint<Config, Key extends string, Surface> =
  Config extends Record<Key, string> ? Surface : {};

type WhenGrant<
  Config,
  Grant extends string,
  Surface,
  DefaultWhenUnset extends boolean = false,
> = Config extends { readonly grantTypes: ReadonlyArray<infer G> }
  ? Grant extends G
    ? Surface
    : {}
  : DefaultWhenUnset extends true
    ? Surface
    : {};

/** Full typed surface returned by {@link makeProvider}. */
export type ProviderSurface<
  Self,
  Config extends ProviderConfig<Scope>,
  Scope extends string = Config extends ProviderConfig<infer S> ? S : string,
> = {
  readonly oauthClient: (input: OAuthClientConfigOf<Config>) => Layer.Layer<Self, ConfigError>;
  readonly OAuthClientFromEnv: Layer.Layer<Self, ConfigError>;
  readonly exchangeCode: API.OperationMethod<
    ExchangeCodeInput,
    TokenResponse,
    OAuthCallError,
    Self | HttpClient.HttpClient
  >;
  readonly callback: (
    url: string,
    options?: CallbackOptions,
  ) => Effect.Effect<
    TokenResponse,
    OAuthCallbackError,
    Self | OAuthTransactionStore | HttpClient.HttpClient
  >;
  readonly refreshToken: API.OperationMethod<
    RefreshTokenInput<Scope>,
    TokenResponse,
    OAuthCallError,
    Self | HttpClient.HttpClient
  >;
} & WhenEndpoint<
  Config,
  "issuer",
  {
    readonly discover: (
      input?: Partial<DiscoverInput>,
    ) => Effect.Effect<AuthorizationServerMetadata, OAuthDiscoveryError, HttpClient.HttpClient>;
  }
> &
  WhenEndpoint<
    Config,
    "resource",
    {
      readonly discoverResource: (
        input?: Partial<DiscoverResourceInput>,
      ) => Effect.Effect<ProtectedResourceMetadata, OAuthDiscoveryError, HttpClient.HttpClient>;
    }
  > &
  WhenEndpoint<
    Config,
    "authorizationEndpoint",
    {
      readonly createAuthorizationUrl: (
        input?: ProviderAuthorizationUrlInput<Scope>,
      ) => Effect.Effect<AuthorizationUrlResult, InvalidInput | CryptoError | SdkError, Self>;
      readonly login: (
        options?: LoginOptions<Scope>,
      ) => Effect.Effect<LoginResult, OAuthLoginError, Self | OAuthTransactionStore>;
    }
  > &
  WhenGrant<
    Config,
    typeof GRANT_TYPES.clientCredentials,
    {
      readonly clientCredentials: API.OperationMethod<
        ClientCredentialsInput<Scope>,
        TokenResponse,
        OAuthCallError,
        Self | HttpClient.HttpClient
      >;
    },
    true
  > &
  WhenGrant<
    Config,
    typeof GRANT_TYPES.tokenExchange,
    {
      readonly exchangeToken: API.OperationMethod<
        ExchangeTokenInput<Scope>,
        TokenResponse,
        OAuthCallError,
        Self | HttpClient.HttpClient
      >;
    }
  > &
  WhenGrant<
    Config,
    typeof GRANT_TYPES.jwtBearer,
    {
      readonly exchangeJwtBearer: API.OperationMethod<
        ExchangeJwtBearerInput<Scope>,
        TokenResponse,
        OAuthCallError,
        Self | HttpClient.HttpClient
      >;
    }
  > &
  WhenEndpoint<
    Config,
    "revocationEndpoint",
    {
      readonly revokeToken: API.OperationMethod<
        RevokeTokenInput,
        void,
        OAuthCallError,
        Self | HttpClient.HttpClient
      >;
    }
  > &
  WhenEndpoint<
    Config,
    "introspectionEndpoint",
    {
      readonly introspectToken: API.OperationMethod<
        IntrospectTokenInput,
        IntrospectionResponse,
        OAuthCallError,
        Self | HttpClient.HttpClient
      >;
    }
  > &
  WhenEndpoint<
    Config,
    "deviceAuthorizationEndpoint",
    {
      readonly requestDeviceAuthorization: API.OperationMethod<
        DeviceAuthorizationInput<Scope>,
        DeviceAuthorizationResponse,
        OAuthCallError,
        Self | HttpClient.HttpClient
      >;
      readonly exchangeDeviceCode: API.OperationMethod<
        ExchangeDeviceCodeInput,
        TokenResponse,
        OAuthCallError,
        Self | HttpClient.HttpClient
      >;
      readonly pollDeviceToken: (
        device: Pick<DeviceAuthorizationResponse, "deviceCode" | "interval" | "expiresIn">,
        options?: PollDeviceTokenOptions,
      ) => Effect.Effect<TokenResponse, OAuthCallError, Self | HttpClient.HttpClient>;
    }
  > &
  WhenEndpoint<
    Config,
    "pushedAuthorizationRequestEndpoint",
    {
      readonly pushAuthorizationRequest: API.OperationMethod<
        PushAuthorizationRequestInput<Scope>,
        PushedAuthorizationResponse,
        OAuthCallError,
        Self | HttpClient.HttpClient
      >;
    }
  > &
  WhenEndpoint<
    Config,
    "registrationEndpoint",
    {
      readonly registerClient: API.OperationMethod<
        RegisterClientInput,
        ClientRegistrationResponse,
        OAuthCallError,
        HttpClient.HttpClient
      >;
    }
  >;

/** Create a provider-bound OAuth surface for a nominal `OAuthClient` service tag and metadata. */
export const makeProvider = <
  Self,
  const Config extends ProviderConfig<Scope>,
  const Scope extends string = Config extends ProviderConfig<infer S> ? S : string,
>(
  tag: Context.Key<Self, OAuthClientService>,
  config: Config,
): ProviderSurface<Self, Config, Scope> => {
  const slug = config.id.replace(/[^a-z0-9]+/gi, "_").toUpperCase();
  const env = config.env ?? {
    clientId: `${slug}_CLIENT_ID`,
    clientSecret: `${slug}_CLIENT_SECRET`,
    baseUrl: `${slug}_OAUTH_BASE_URL`,
    redirectUri: `${slug}_REDIRECT_URI`,
  };
  const rawDefaultBase =
    config.baseUrl ??
    (config.perTenant === true ? undefined : URL.parse(config.tokenEndpoint)?.origin);
  const defaultBaseUrl =
    rawDefaultBase !== undefined ? stripTrailingSlashes(rawDefaultBase) : undefined;

  const defaults = {
    label: config.label,
    ...(defaultBaseUrl !== undefined ? { oauthBaseUrl: defaultBaseUrl } : {}),
    ...(config.perTenant === true ? { perTenant: true as const } : {}),
    env,
  };

  const clientEffect = Effect.flatten(tag);
  const system = config.system ?? `${config.id}-api`;
  const prefix = config.prefix ?? config.label;
  const retry = config.retry;

  const ops = makeOAuthOperations<Self, Scope>({
    client: clientEffect,
    system,
    prefix,
    retry,
    defaultBaseUrl,
    authorizationEndpoint: config.authorizationEndpoint,
    tokenEndpoint: config.tokenEndpoint,
    tokenEndpointAuthMethods: config.tokenEndpointAuthMethods,
    tokenHttpMethod: config.tokenHttpMethod,
    decodeTokenResponse: config.decodeTokenResponse,
    revocationEndpoint: config.revocationEndpoint,
    revocationEndpointAuthMethods: config.revocationEndpointAuthMethods,
    introspectionEndpoint: config.introspectionEndpoint,
    introspectionEndpointAuthMethods: config.introspectionEndpointAuthMethods,
    deviceAuthorizationEndpoint: config.deviceAuthorizationEndpoint,
    pushedAuthorizationRequestEndpoint: config.pushedAuthorizationRequestEndpoint,
    registrationEndpoint: config.registrationEndpoint,
  });

  const discoverOp = makeDiscoverOperation({ system, prefix, retry });
  const discoverResourceOp = makeDiscoverResourceOperation({ system, prefix, retry });

  const buildAuthUrl = (
    input: ProviderAuthorizationUrlInput<Scope> = {},
  ): Effect.Effect<AuthorizationUrlResult, InvalidInput | CryptoError | SdkError, Self> =>
    Effect.gen(function* () {
      const client = yield* clientEffect;
      const endpoint = config.authorizationEndpoint;
      if (endpoint === undefined) {
        return yield* new InvalidInput({
          member: "authorizationEndpoint",
          message: `${config.label} does not configure an authorizationEndpoint`,
        });
      }
      const resolved = yield* resolveProviderEndpoint(
        endpoint,
        true,
        client.oauthBaseUrl,
        defaultBaseUrl,
      );
      return yield* createAuthorizationUrl<Scope>({
        ...input,
        redirectUri: input.redirectUri ?? client.redirectUri,
        authorizationEndpoint: resolved,
        clientId: client.clientId,
      });
    });

  const login = (
    options?: LoginOptions<Scope>,
  ): Effect.Effect<LoginResult, OAuthLoginError, Self | OAuthTransactionStore> =>
    Effect.gen(function* () {
      const client = yield* clientEffect;
      const authEndpoint = config.authorizationEndpoint;
      if (authEndpoint === undefined) {
        return yield* new InvalidInput({
          member: "authorizationEndpoint",
          message: `${config.label} does not configure an authorizationEndpoint`,
        });
      }
      const resolvedAuth = yield* resolveProviderEndpoint(
        authEndpoint,
        true,
        client.oauthBaseUrl,
        defaultBaseUrl,
      );
      const resolvedToken = yield* resolveProviderEndpoint(
        config.tokenEndpoint,
        true,
        client.oauthBaseUrl,
        defaultBaseUrl,
      );
      return yield* runLogin(
        (authInput) =>
          createAuthorizationUrl<Scope>({
            ...authInput,
            redirectUri: authInput.redirectUri ?? client.redirectUri,
            authorizationEndpoint: resolvedAuth,
            clientId: client.clientId,
          }),
        options,
        { issuer: config.issuer, tokenEndpoint: resolvedToken },
      );
    });

  const callback = (
    url: string,
    options?: CallbackOptions,
  ): Effect.Effect<
    TokenResponse,
    OAuthCallbackError,
    Self | OAuthTransactionStore | HttpClient.HttpClient
  > =>
    Effect.flatMap(clientEffect, (client) =>
      Effect.flatMap(
        resolveProviderEndpoint(config.tokenEndpoint, true, client.oauthBaseUrl, defaultBaseUrl),
        (resolvedToken) =>
          runCallback(url, (ex) => ops.exchangeCode(ex), {
            ...options,
            expectedIssuer: options?.expectedIssuer ?? config.issuer,
            requireIssuer: options?.requireIssuer ?? config.requireIssuer,
            expectedTokenEndpoint: resolvedToken,
          }),
      ),
    );

  const discover = (
    input?: Partial<DiscoverInput>,
  ): Effect.Effect<AuthorizationServerMetadata, OAuthDiscoveryError, HttpClient.HttpClient> => {
    const issuer = input?.issuer ?? config.issuer;
    if (issuer === undefined) {
      return Effect.fail(
        new InvalidInput({
          member: "issuer",
          message: `${config.label} does not configure an issuer; pass { issuer } explicitly`,
        }),
      );
    }
    return discoverOp({
      issuer,
      ...(input?.strictIssuer !== undefined ? { strictIssuer: input.strictIssuer } : {}),
    });
  };

  const discoverResource = (
    input?: Partial<DiscoverResourceInput>,
  ): Effect.Effect<ProtectedResourceMetadata, OAuthDiscoveryError, HttpClient.HttpClient> => {
    const resource = input?.resource ?? config.resource;
    if (resource === undefined) {
      return Effect.fail(
        new InvalidInput({
          member: "resource",
          message: `${config.label} does not configure a resource URL; pass { resource } explicitly`,
        }),
      );
    }
    return discoverResourceOp({
      resource,
      ...(input?.strictResource !== undefined ? { strictResource: input.strictResource } : {}),
    });
  };

  const hasGrant = (grant: string, defaultWhenUnset = false) =>
    config.grantTypes === undefined ? defaultWhenUnset : config.grantTypes.includes(grant);

  const pollDevice = (
    device: Pick<DeviceAuthorizationResponse, "deviceCode" | "interval" | "expiresIn">,
    options?: PollDeviceTokenOptions,
  ) =>
    runPollDeviceToken(() => ops.exchangeDeviceCode({ deviceCode: device.deviceCode }), {
      intervalSeconds: options?.intervalSeconds ?? device.interval ?? 5,
      expiresInSeconds: options?.expiresInSeconds ?? device.expiresIn,
      spanName: `${prefix}.OAuth.PollDeviceToken`,
    });

  const surface = {
    oauthClient: oauthClientLayer(tag, defaults),
    OAuthClientFromEnv: oauthClientFromEnv(tag, defaults),
    exchangeCode: ops.exchangeCode,
    callback,
    refreshToken: ops.refreshToken,
    ...(config.issuer !== undefined ? { discover } : {}),
    ...(config.resource !== undefined ? { discoverResource } : {}),
    ...(config.authorizationEndpoint !== undefined
      ? { createAuthorizationUrl: buildAuthUrl, login }
      : {}),
    ...(hasGrant(GRANT_TYPES.clientCredentials, true)
      ? { clientCredentials: ops.clientCredentials }
      : {}),
    ...(hasGrant(GRANT_TYPES.tokenExchange) ? { exchangeToken: ops.exchangeToken } : {}),
    ...(hasGrant(GRANT_TYPES.jwtBearer) ? { exchangeJwtBearer: ops.exchangeJwtBearer } : {}),
    ...(config.revocationEndpoint !== undefined ? { revokeToken: ops.revokeToken } : {}),
    ...(config.introspectionEndpoint !== undefined ? { introspectToken: ops.introspectToken } : {}),
    ...(config.deviceAuthorizationEndpoint !== undefined
      ? {
          requestDeviceAuthorization: ops.requestDeviceAuthorization,
          exchangeDeviceCode: ops.exchangeDeviceCode,
          pollDeviceToken: pollDevice,
        }
      : {}),
    ...(config.pushedAuthorizationRequestEndpoint !== undefined
      ? { pushAuthorizationRequest: ops.pushAuthorizationRequest }
      : {}),
    ...(config.registrationEndpoint !== undefined ? { registerClient: ops.registerClient } : {}),
  };

  registerProviderMeta(surface, {
    label: config.label,
    oauthClientTag: tag,
    refreshToken: ops.refreshToken,
  });

  return surface as unknown as ProviderSurface<Self, Config, Scope>;
};
