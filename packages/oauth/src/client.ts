/**
 * Generic OAuth 2.0 / 2.1 wire operations across RFC 6749, RFC 7009,
 * RFC 7523, RFC 7591, RFC 7636, RFC 7662, RFC 8628, RFC 8693, RFC 9126 and
 * RFC 9449, built on `@distilled.cloud/core/api`.
 *
 * Every call shares one protocol pipeline:
 * - Default mode: 1 `CLIENT` span per operation, plus normal-mode child spans
 *   for automatic background steps (`OAuth.DpopNonceRetry`,
 *   `OAuth.PollDeviceToken`, `OAuth.TokenRefresh`) so background failures are
 *   visible without `TelemetryDebug.layer`.
 * - `TelemetryDebug.layer`: `Attempt` spans, individual Effect HTTP spans,
 *   `distilled.retry.backoff` spans, caller `code.*` attributes, and redacted
 *   `Effect.logDebug` lines.
 * - `TelemetryMetrics.layer`: `rpc.client.call.duration` histogram keyed by
 *   `rpc.system.name`, `rpc.method`, and `error.type`.
 *
 * Client configuration is validated at layer build time with `ConfigError`
 * (AGENTS.md rule 18); wire calls never fail with `ConfigError`.
 */
import * as API from "@distilled.cloud/core/api";
import type { Checked } from "@distilled.cloud/core/config";
import type * as Retries from "@distilled.cloud/core/retry";
import * as S from "@distilled.cloud/core/schema-lite-typed";
import type * as Telemetry from "@distilled.cloud/core/telemetry";
import type * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import type * as Redacted from "effect/Redacted";
import {
  InvalidInput,
  OAuthParseError,
  SdkError,
  type OAuthCallbackError,
  type OAuthCallError,
  type OAuthLoginError,
} from "./errors.ts";
import { runCallback, runLogin, runPollDeviceToken } from "./flow.ts";
import {
  buildParAuthorizationUrl,
  createAuthorizationUrl,
  formatScopes,
  prepareAuthorizationParams,
  type PreparedAuthorizationParams,
} from "./pkce.ts";
import { Retry } from "./retry.ts";
import type { OAuthTransactionStore } from "./transaction.ts";
import {
  asRecord,
  decodeDeviceAuthorizationResponse,
  decodeIntrospectionResponse,
  decodeTokenResponse,
  GRANT_TYPES,
  OAuthClient,
  optNum,
  optStr,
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
  type OAuthClientConfig,
  type PollDeviceTokenOptions,
  type PushAuthorizationRequestInput,
  type PushedAuthorizationResponse,
  type RefreshTokenInput,
  type RegisterClientInput,
  type RevokeTokenInput,
  type StandaloneDeviceEndpoint,
  type StandaloneIntrospectEndpoint,
  type StandaloneParEndpoint,
  type StandaloneRegisterEndpoint,
  type StandaloneRevokeEndpoint,
  type StandaloneTokenEndpoint,
  type TokenResponse,
  type TokenResponseDecoder,
} from "./types.ts";
import {
  DeviceAuthResponseSchema,
  makeFormEndpointProtocol,
  makeRegistrationProtocol,
  ParResponseSchema,
  RegistrationResponseSchema,
  requireNonEmpty,
  SensitiveInputSchema,
  TokenResponseSchema,
  unwrap,
} from "./wire.ts";

const urlTemplateOf = (endpoint: string | undefined): string | undefined => {
  if (endpoint === undefined) return undefined;
  if (endpoint.startsWith("/")) return endpoint.split("?")[0];
  return URL.parse(endpoint)?.pathname;
};

export interface MakeOperationsOptions<ClientRequirements> {
  readonly client: Effect.Effect<Checked<OAuthClientConfig>, never, ClientRequirements>;
  readonly system?: string;
  readonly prefix?: string;
  readonly retry?: Context.Key<any, Retries.Policy>;
  readonly defaultBaseUrl?: string;
  readonly authorizationEndpoint?: string;
  readonly tokenEndpoint?: string;
  readonly tokenEndpointAuthMethods?: ReadonlyArray<ClientAuthMethod>;
  /** HTTP method for token endpoint requests (default: `"POST"`; `"GET"` for non-RFC providers like Meta). */
  readonly tokenHttpMethod?: "POST" | "GET";
  /** Custom token response decoder for providers with bespoke JSON envelopes (e.g. Slack). */
  readonly decodeTokenResponse?: TokenResponseDecoder;
  readonly revocationEndpoint?: string;
  readonly revocationEndpointAuthMethods?: ReadonlyArray<ClientAuthMethod>;
  readonly introspectionEndpoint?: string;
  readonly introspectionEndpointAuthMethods?: ReadonlyArray<ClientAuthMethod>;
  readonly deviceAuthorizationEndpoint?: string;
  readonly pushedAuthorizationRequestEndpoint?: string;
  readonly registrationEndpoint?: string;
}

/** Build the complete RFC OAuth operation suite bound to a client effect and telemetry identity. */
export const makeOAuthOperations = <ClientRequirements, Scope extends string = string>(
  options: MakeOperationsOptions<ClientRequirements>,
) => {
  const retryTag = options.retry ?? Retry;
  const telemetry: Telemetry.ServiceTelemetry = {
    system: options.system ?? "oauth",
    propagate: "w3c",
  };
  const spanName = (op: string) =>
    options.prefix !== undefined ? `${options.prefix}.OAuth.${op}` : `OAuth.${op}`;
  const tokenTemplate = urlTemplateOf(options.tokenEndpoint);
  const decodeToken = options.decodeTokenResponse ?? decodeTokenResponse;

  const makeTokenOp = <I>(
    op: string,
    grantType: string,
    fill: (
      client: OAuthClientConfig,
      input: Record<string, unknown>,
      params: URLSearchParams,
    ) => Effect.Effect<void, InvalidInput>,
    singleUse = false,
  ) =>
    API.make(() => ({
      input: SensitiveInputSchema,
      output: TokenResponseSchema,
      protocol: makeFormEndpointProtocol<ClientRequirements, TokenResponse>({
        client: options.client,
        endpointKey: "tokenEndpoint",
        authMethodsKey: "tokenEndpointAuthMethods",
        spanPrefix: options.prefix,
        fixedEndpoint: options.tokenEndpoint,
        fixedAuthMethods: options.tokenEndpointAuthMethods,
        defaultBaseUrl: options.defaultBaseUrl,
        httpMethod: options.tokenHttpMethod,
        buildParams: (client, input, params) => {
          params.set("grant_type", grantType);
          return fill(client, input, params);
        },
        decode: (parsed) => decodeToken(parsed),
      }),
      // Single-use grants (codes, rotating refresh tokens, device/JWT assertions)
      // bind to OAuth's own `Retry` tag with `maxAttempts: 1` so provider-wide
      // API retry layers (e.g. `X.Retry.transient`) never replay a code or burn
      // a rotating refresh token family; callers can still opt in via `OAuth.Retry.policy(...)`.
      retry: singleUse ? Retry : retryTag,
      ...(singleUse ? { retryPolicy: { maxAttempts: 1 } } : {}),
      telemetry,
      span: {
        name: spanName(op),
        method: `OAuth/${op}`,
        kind: "client",
        attributes: {
          "oauth.grant_type": grantType,
          ...(tokenTemplate !== undefined ? { "url.template": tokenTemplate } : {}),
        },
      },
    })) as unknown as API.OperationMethod<
      I,
      TokenResponse,
      OAuthCallError,
      ClientRequirements | HttpClient.HttpClient
    >;

  const exchangeCode = makeTokenOp<ExchangeCodeInput>(
    "ExchangeCode",
    GRANT_TYPES.authorizationCode,
    (client, input, params) =>
      Effect.gen(function* () {
        params.set("code", yield* requireNonEmpty("code", input.code as any));
        const redirectUri =
          typeof input.redirectUri === "string" && input.redirectUri.length > 0
            ? input.redirectUri
            : client.redirectUri;
        if (redirectUri !== undefined) {
          params.set("redirect_uri", redirectUri);
        }
        const verifier = input.codeVerifier as string | Redacted.Redacted<string> | undefined;
        if (verifier !== undefined && unwrap(verifier).length > 0) {
          params.set("code_verifier", unwrap(verifier));
        }
      }),
    true,
  );

  const refreshToken = makeTokenOp<RefreshTokenInput<Scope>>(
    "RefreshToken",
    GRANT_TYPES.refreshToken,
    (_client, input, params) =>
      Effect.gen(function* () {
        params.set(
          "refresh_token",
          yield* requireNonEmpty("refreshToken", input.refreshToken as any),
        );
        const scope = formatScopes(input.scopes as ReadonlyArray<string> | string | undefined);
        if (scope !== undefined) params.set("scope", scope);
      }),
    true,
  );

  const clientCredentials = makeTokenOp<ClientCredentialsInput<Scope>>(
    "ClientCredentials",
    GRANT_TYPES.clientCredentials,
    (_client, input, params) => {
      const scope = formatScopes(input.scopes as ReadonlyArray<string> | string | undefined);
      if (scope !== undefined) params.set("scope", scope);
      return Effect.void;
    },
  );

  const exchangeDeviceCode = makeTokenOp<ExchangeDeviceCodeInput>(
    "ExchangeDeviceCode",
    GRANT_TYPES.deviceCode,
    (_client, input, params) =>
      Effect.map(requireNonEmpty("deviceCode", input.deviceCode as any), (code) => {
        params.set("device_code", code);
      }),
    true,
  );

  const exchangeToken = makeTokenOp<ExchangeTokenInput<Scope>>(
    "ExchangeToken",
    GRANT_TYPES.tokenExchange,
    (_client, input, params) =>
      Effect.gen(function* () {
        params.set(
          "subject_token",
          yield* requireNonEmpty("subjectToken", input.subjectToken as any),
        );
        params.set(
          "subject_token_type",
          yield* requireNonEmpty("subjectTokenType", input.subjectTokenType as any),
        );
        const addMulti = (key: string, v: unknown) => {
          if (typeof v === "string" && v.length > 0) params.append(key, v);
          else if (Array.isArray(v)) {
            for (const item of v)
              if (typeof item === "string" && item.length > 0) params.append(key, item);
          }
        };
        addMulti("resource", input.resource);
        addMulti("audience", input.audience);
        const scope = formatScopes(input.scopes as ReadonlyArray<string> | string | undefined);
        if (scope !== undefined) params.set("scope", scope);
        if (typeof input.requestedTokenType === "string" && input.requestedTokenType.length > 0) {
          params.set("requested_token_type", input.requestedTokenType);
        }
        if (input.actorToken !== undefined) {
          params.set("actor_token", yield* requireNonEmpty("actorToken", input.actorToken as any));
          params.set(
            "actor_token_type",
            yield* requireNonEmpty("actorTokenType", input.actorTokenType as any),
          );
        }
      }),
    true,
  );

  const exchangeJwtBearer = makeTokenOp<ExchangeJwtBearerInput<Scope>>(
    "ExchangeJwtBearer",
    GRANT_TYPES.jwtBearer,
    (_client, input, params) =>
      Effect.gen(function* () {
        params.set("assertion", yield* requireNonEmpty("assertion", input.assertion as any));
        const scope = formatScopes(input.scopes as ReadonlyArray<string> | string | undefined);
        if (scope !== undefined) params.set("scope", scope);
      }),
    true,
  );

  const revokeTemplate = urlTemplateOf(options.revocationEndpoint);
  const revokeToken = API.make(() => ({
    input: SensitiveInputSchema,
    output: S.Void,
    protocol: makeFormEndpointProtocol<ClientRequirements, void>({
      client: options.client,
      endpointKey: "revocationEndpoint",
      authMethodsKey: "revocationEndpointAuthMethods",
      spanPrefix: options.prefix,
      fixedEndpoint: options.revocationEndpoint,
      fixedAuthMethods: options.revocationEndpointAuthMethods,
      defaultBaseUrl: options.defaultBaseUrl,
      buildParams: (_client, input, params) =>
        Effect.map(requireNonEmpty("token", input.token as any), (tok) => {
          params.set("token", tok);
          if (typeof input.tokenTypeHint === "string" && input.tokenTypeHint.length > 0) {
            params.set("token_type_hint", input.tokenTypeHint);
          }
        }),
      decode: () => Effect.void,
    }),
    retry: retryTag,
    telemetry,
    span: {
      name: spanName("RevokeToken"),
      method: "OAuth/RevokeToken",
      kind: "client",
      ...(revokeTemplate !== undefined ? { attributes: { "url.template": revokeTemplate } } : {}),
      input: { tokenTypeHint: [{ name: "oauth.token_type_hint" }] },
    },
  })) as unknown as API.OperationMethod<
    RevokeTokenInput,
    void,
    OAuthCallError,
    ClientRequirements | HttpClient.HttpClient
  >;

  const introspectTemplate = urlTemplateOf(options.introspectionEndpoint);
  const introspectToken = API.make(() => ({
    input: SensitiveInputSchema,
    output: S.Unknown as unknown as S.Schema<IntrospectionResponse>,
    protocol: makeFormEndpointProtocol<ClientRequirements, IntrospectionResponse>({
      client: options.client,
      endpointKey: "introspectionEndpoint",
      authMethodsKey: "introspectionEndpointAuthMethods",
      spanPrefix: options.prefix,
      fixedEndpoint: options.introspectionEndpoint,
      fixedAuthMethods: options.introspectionEndpointAuthMethods,
      defaultBaseUrl: options.defaultBaseUrl,
      buildParams: (_client, input, params) =>
        Effect.map(requireNonEmpty("token", input.token as any), (tok) => {
          params.set("token", tok);
          if (typeof input.tokenTypeHint === "string" && input.tokenTypeHint.length > 0) {
            params.set("token_type_hint", input.tokenTypeHint);
          }
        }),
      decode: (parsed) => decodeIntrospectionResponse(parsed),
    }),
    retry: retryTag,
    telemetry,
    span: {
      name: spanName("IntrospectToken"),
      method: "OAuth/IntrospectToken",
      kind: "client",
      ...(introspectTemplate !== undefined
        ? { attributes: { "url.template": introspectTemplate } }
        : {}),
      input: { tokenTypeHint: [{ name: "oauth.token_type_hint" }] },
    },
  })) as unknown as API.OperationMethod<
    IntrospectTokenInput,
    IntrospectionResponse,
    OAuthCallError,
    ClientRequirements | HttpClient.HttpClient
  >;

  const deviceTemplate = urlTemplateOf(options.deviceAuthorizationEndpoint);
  const requestDeviceAuthorization = API.make(() => ({
    input: SensitiveInputSchema,
    output: DeviceAuthResponseSchema,
    protocol: makeFormEndpointProtocol<ClientRequirements, DeviceAuthorizationResponse>({
      client: options.client,
      endpointKey: "deviceAuthorizationEndpoint",
      authMethodsKey: "tokenEndpointAuthMethods",
      spanPrefix: options.prefix,
      fixedEndpoint: options.deviceAuthorizationEndpoint,
      fixedAuthMethods: options.tokenEndpointAuthMethods,
      defaultBaseUrl: options.defaultBaseUrl,
      clientIdInForm: true,
      buildParams: (_client, input, params) => {
        const scope = formatScopes(input.scopes as ReadonlyArray<string> | string | undefined);
        if (scope !== undefined) params.set("scope", scope);
        return Effect.void;
      },
      decode: (parsed) => decodeDeviceAuthorizationResponse(parsed),
    }),
    retry: retryTag,
    telemetry,
    span: {
      name: spanName("RequestDeviceAuthorization"),
      method: "OAuth/RequestDeviceAuthorization",
      kind: "client",
      ...(deviceTemplate !== undefined ? { attributes: { "url.template": deviceTemplate } } : {}),
    },
  })) as unknown as API.OperationMethod<
    DeviceAuthorizationInput<Scope>,
    DeviceAuthorizationResponse,
    OAuthCallError,
    ClientRequirements | HttpClient.HttpClient
  >;

  const parTemplate = urlTemplateOf(options.pushedAuthorizationRequestEndpoint);
  const pushAuthorizationRequest = API.make(() => ({
    input: SensitiveInputSchema,
    output: ParResponseSchema,
    protocol: makeFormEndpointProtocol<ClientRequirements, PushedAuthorizationResponse>({
      client: options.client,
      endpointKey: "pushedAuthorizationRequestEndpoint",
      authMethodsKey: "tokenEndpointAuthMethods",
      spanPrefix: options.prefix,
      fixedEndpoint: options.pushedAuthorizationRequestEndpoint,
      fixedAuthMethods: options.tokenEndpointAuthMethods,
      defaultBaseUrl: options.defaultBaseUrl,
      skipExtraParams: true,
      buildParams: (client, input, params) =>
        Effect.gen(function* () {
          const authInput = input as PushAuthorizationRequestInput;
          const prepared = yield* prepareAuthorizationParams(client.clientId, {
            ...authInput,
            redirectUri: authInput.redirectUri ?? client.redirectUri,
          });
          for (const [k, v] of prepared.params) params.set(k, v);
          const rawAuthEndpoint =
            options.authorizationEndpoint ?? (input.authorizationEndpoint as string | undefined);
          // Validate authorizationEndpoint before hitting the network (fail fast).
          const resolvedAuthEndpoint =
            rawAuthEndpoint !== undefined
              ? yield* resolveProviderEndpoint(
                  rawAuthEndpoint,
                  options.authorizationEndpoint !== undefined,
                  client.oauthBaseUrl,
                  options.defaultBaseUrl,
                )
              : undefined;
          return { prepared, resolvedAuthEndpoint };
        }),
      decode: (parsed, builtMeta, client) =>
        Effect.gen(function* () {
          const rec = yield* asRecord(parsed, "OAuth PAR response", false);
          const requestUri = optStr(rec.request_uri);
          const expiresIn = optNum(rec.expires_in);
          if (requestUri === undefined || expiresIn === undefined) {
            return yield* new OAuthParseError({
              message:
                "OAuth PAR response is missing `request_uri` or `expires_in` (RFC 9126 §2.2)",
              body: parsed,
            });
          }
          if (builtMeta === undefined || typeof builtMeta !== "object" || builtMeta === null) {
            return yield* new SdkError({
              message: "Internal error: PAR request state was missing when decoding response",
            });
          }
          const { prepared, resolvedAuthEndpoint } = builtMeta as {
            readonly prepared: PreparedAuthorizationParams;
            readonly resolvedAuthEndpoint?: string;
          };
          const url =
            resolvedAuthEndpoint !== undefined
              ? yield* buildParAuthorizationUrl(resolvedAuthEndpoint, client.clientId, requestUri)
              : undefined;
          return {
            requestUri,
            expiresIn,
            ...(url !== undefined ? { url } : {}),
            ...(prepared.state !== undefined ? { state: prepared.state } : {}),
            ...(prepared.codeVerifier !== undefined ? { codeVerifier: prepared.codeVerifier } : {}),
            ...(prepared.codeChallenge !== undefined
              ? { codeChallenge: prepared.codeChallenge }
              : {}),
            ...(prepared.codeChallengeMethod !== undefined
              ? { codeChallengeMethod: prepared.codeChallengeMethod }
              : {}),
          };
        }),
    }),
    retry: retryTag,
    telemetry,
    span: {
      name: spanName("PushAuthorizationRequest"),
      method: "OAuth/PushAuthorizationRequest",
      kind: "client",
      ...(parTemplate !== undefined ? { attributes: { "url.template": parTemplate } } : {}),
    },
  })) as unknown as API.OperationMethod<
    PushAuthorizationRequestInput<Scope>,
    PushedAuthorizationResponse,
    OAuthCallError,
    ClientRequirements | HttpClient.HttpClient
  >;

  const registerTemplate = urlTemplateOf(options.registrationEndpoint);
  const registerClient = API.make(() => ({
    input: SensitiveInputSchema,
    output: RegistrationResponseSchema,
    protocol: makeRegistrationProtocol(options.registrationEndpoint, options.defaultBaseUrl),
    retry: Retry,
    retryPolicy: { maxAttempts: 1 },
    telemetry,
    span: {
      name: spanName("RegisterClient"),
      method: "OAuth/RegisterClient",
      kind: "client",
      ...(registerTemplate !== undefined
        ? { attributes: { "url.template": registerTemplate } }
        : {}),
    },
  })) as unknown as API.OperationMethod<
    RegisterClientInput,
    ClientRegistrationResponse,
    OAuthCallError,
    HttpClient.HttpClient
  >;

  return {
    exchangeCode,
    refreshToken,
    clientCredentials,
    exchangeDeviceCode,
    exchangeToken,
    exchangeJwtBearer,
    revokeToken,
    introspectToken,
    requestDeviceAuthorization,
    pushAuthorizationRequest,
    registerClient,
  };
};

// ============================================================================
// Standalone operations bound to the generic `OAuthClient` tag
// ============================================================================

const standalone = /*@__PURE__*/ makeOAuthOperations({
  client: /*@__PURE__*/ Effect.flatten(OAuthClient),
});

/** Standalone RFC 6749 §4.1.3 authorization code exchange. */
export const exchangeCode: API.OperationMethod<
  ExchangeCodeInput & StandaloneTokenEndpoint,
  TokenResponse,
  OAuthCallError,
  OAuthClient | HttpClient.HttpClient
> = standalone.exchangeCode as any;

/** Standalone RFC 6749 §6 refresh token exchange. */
export const refreshToken: API.OperationMethod<
  RefreshTokenInput & StandaloneTokenEndpoint,
  TokenResponse,
  OAuthCallError,
  OAuthClient | HttpClient.HttpClient
> = standalone.refreshToken as any;

/** Standalone RFC 6749 §4.4 client credentials grant. */
export const clientCredentials: API.OperationMethod<
  ClientCredentialsInput & StandaloneTokenEndpoint,
  TokenResponse,
  OAuthCallError,
  OAuthClient | HttpClient.HttpClient
> = standalone.clientCredentials as any;

/** Standalone RFC 8628 §3.4 single device code token poll. */
export const exchangeDeviceCode: API.OperationMethod<
  ExchangeDeviceCodeInput & StandaloneTokenEndpoint,
  TokenResponse,
  OAuthCallError,
  OAuthClient | HttpClient.HttpClient
> = standalone.exchangeDeviceCode as any;

/**
 * Standalone RFC 8628 §3.5 device token polling loop. Honors
 * `authorization_pending`, adds +5 s on `slow_down`, and fails with
 * `ExpiredToken` once `expiresIn` elapses.
 */
export const pollDeviceToken = (
  device: Pick<DeviceAuthorizationResponse, "deviceCode" | "interval" | "expiresIn"> &
    StandaloneTokenEndpoint,
  options?: PollDeviceTokenOptions,
): Effect.Effect<TokenResponse, OAuthCallError, OAuthClient | HttpClient.HttpClient> =>
  runPollDeviceToken(
    () =>
      exchangeDeviceCode({
        deviceCode: device.deviceCode,
        tokenEndpoint: device.tokenEndpoint,
        tokenEndpointAuthMethods: device.tokenEndpointAuthMethods,
      }),
    {
      intervalSeconds: options?.intervalSeconds ?? device.interval ?? 5,
      expiresInSeconds: options?.expiresInSeconds ?? device.expiresIn,
    },
  );

/** Standalone RFC 8693 token exchange. */
export const exchangeToken: API.OperationMethod<
  ExchangeTokenInput & StandaloneTokenEndpoint,
  TokenResponse,
  OAuthCallError,
  OAuthClient | HttpClient.HttpClient
> = standalone.exchangeToken as any;

/** Standalone RFC 7523 §2.1 JWT bearer authorization grant. */
export const exchangeJwtBearer: API.OperationMethod<
  ExchangeJwtBearerInput & StandaloneTokenEndpoint,
  TokenResponse,
  OAuthCallError,
  OAuthClient | HttpClient.HttpClient
> = standalone.exchangeJwtBearer as any;

/** Standalone RFC 7009 token revocation. */
export const revokeToken: API.OperationMethod<
  RevokeTokenInput & StandaloneRevokeEndpoint,
  void,
  OAuthCallError,
  OAuthClient | HttpClient.HttpClient
> = standalone.revokeToken as any;

/** Standalone RFC 7662 token introspection. */
export const introspectToken: API.OperationMethod<
  IntrospectTokenInput & StandaloneIntrospectEndpoint,
  IntrospectionResponse,
  OAuthCallError,
  OAuthClient | HttpClient.HttpClient
> = standalone.introspectToken as any;

/** Standalone RFC 8628 §3.1 device authorization request. */
export const requestDeviceAuthorization: API.OperationMethod<
  DeviceAuthorizationInput & StandaloneDeviceEndpoint,
  DeviceAuthorizationResponse,
  OAuthCallError,
  OAuthClient | HttpClient.HttpClient
> = standalone.requestDeviceAuthorization as any;

/** Standalone RFC 9126 Pushed Authorization Request (PAR). */
export const pushAuthorizationRequest: API.OperationMethod<
  PushAuthorizationRequestInput & StandaloneParEndpoint,
  PushedAuthorizationResponse,
  OAuthCallError,
  OAuthClient | HttpClient.HttpClient
> = standalone.pushAuthorizationRequest as any;

/** Standalone RFC 7591 dynamic client registration. */
export const registerClient: API.OperationMethod<
  RegisterClientInput & StandaloneRegisterEndpoint,
  ClientRegistrationResponse,
  OAuthCallError,
  HttpClient.HttpClient
> = standalone.registerClient as any;

/** Standalone `login()` backed by {@link OAuthClient} and {@link OAuthTransactionStore}. */
export const login = <Scope extends string = string>(
  input: LoginOptions<Scope> & {
    readonly authorizationEndpoint: string;
    /** Optional token endpoint to bind into the transaction (used automatically by `callback()`). */
    readonly tokenEndpoint?: string;
    /** Optional RFC 9207 issuer identifier to bind into the transaction. */
    readonly issuer?: string;
  },
): Effect.Effect<LoginResult, OAuthLoginError, OAuthClient | OAuthTransactionStore> =>
  Effect.flatMap(Effect.flatten(OAuthClient), (client) =>
    Effect.gen(function* () {
      const resolvedAuth = yield* resolveProviderEndpoint(
        input.authorizationEndpoint,
        false,
        client.oauthBaseUrl,
        undefined,
      );
      const resolvedToken =
        input.tokenEndpoint !== undefined
          ? yield* resolveProviderEndpoint(
              input.tokenEndpoint,
              false,
              client.oauthBaseUrl,
              undefined,
            )
          : undefined;
      return yield* runLogin(
        (authInput) =>
          createAuthorizationUrl<Scope>({
            ...authInput,
            redirectUri: authInput.redirectUri ?? client.redirectUri,
            authorizationEndpoint: resolvedAuth,
            clientId: client.clientId,
          }),
        input,
        { issuer: input.issuer, tokenEndpoint: resolvedToken },
      );
    }),
  );

/**
 * Standalone `callback()` backed by {@link OAuthClient} and {@link OAuthTransactionStore}.
 * Uses the `tokenEndpoint` bound in the transaction at `login()` time when omitted.
 */
export const callback = (
  url: string,
  options: CallbackOptions & Partial<StandaloneTokenEndpoint> = {},
): Effect.Effect<
  TokenResponse,
  OAuthCallbackError,
  OAuthClient | OAuthTransactionStore | HttpClient.HttpClient
> =>
  runCallback(
    url,
    (ex, tx) => {
      const tokenEndpoint = tx.tokenEndpoint ?? options.tokenEndpoint;
      if (tokenEndpoint === undefined) {
        return Effect.fail(
          new InvalidInput({
            member: "tokenEndpoint",
            message:
              "Standalone callback() requires `tokenEndpoint` either bound at login() or passed in options",
          }),
        );
      }
      return exchangeCode({
        ...ex,
        tokenEndpoint,
        tokenEndpointAuthMethods: options.tokenEndpointAuthMethods,
      });
    },
    {
      ...options,
      expectedTokenEndpoint: options.tokenEndpoint,
    },
  );
