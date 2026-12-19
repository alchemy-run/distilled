/**
 * Single DRY wire protocol for all OAuth 2.0 / 2.1 form-encoded, GET-query,
 * and RFC 7591 JSON endpoints, with RFC 6749 §2.3.1 Basic Auth, RFC 7523 JWT
 * assertions, RFC 9449 DPoP nonce caching/retry, and `TelemetryDebug` schemas.
 */
import { toBase64 } from "@distilled.cloud/core/base64";
import type { Checked } from "@distilled.cloud/core/config";
import type { CryptoError } from "@distilled.cloud/core/crypto";
import type { Protocol } from "@distilled.cloud/core/protocol";
import * as S from "@distilled.cloud/core/schema-lite-typed";
import * as Send from "@distilled.cloud/core/send";
import { sensitiveValueSymbol } from "@distilled.cloud/core/sensitive";
import * as Telemetry from "@distilled.cloud/core/telemetry";
import { makeAnnotation } from "@distilled.cloud/core/trait";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpBody from "effect/http/HttpBody";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Redacted from "effect/Redacted";
import {
  classifyOAuthError,
  InvalidInput,
  isInBandOAuthError,
  type OAuthCallError,
  type OAuthParseError,
  SdkError,
  type UseDpopNonce,
} from "./errors.ts";
import { withBackgroundSpan } from "./trace.ts";
import {
  decodeRegistrationResponse,
  JWT_CLIENT_ASSERTION_TYPE,
  resolveClientAuth,
  resolveProviderEndpoint,
  type ClientAuthMethod,
  type ClientRegistrationResponse,
  type DeviceAuthorizationResponse,
  type OAuthClientConfig,
  type PushedAuthorizationResponse,
  type RegisterClientInput,
  type StandaloneRegisterEndpoint,
  type TokenResponse,
} from "./types.ts";

/** Per-layer-value cache of the last server-supplied `DPoP-Nonce` (RFC 9449 §8.2). */
const dpopNonceCache = new WeakMap<OAuthClientConfig, string>();

/** RFC 6749 §2.3.1 / Appendix B `application/x-www-form-urlencoded` encoding for Basic credentials. */
const encodeBasicPart = (value: string): string =>
  new URLSearchParams([["", value]]).toString().slice(1);

export const unwrap = (value: string | Redacted.Redacted<string>): string =>
  Redacted.isRedacted(value) ? Redacted.value(value) : value;

export const requireNonEmpty = (
  member: string,
  value: string | Redacted.Redacted<string> | undefined,
): Effect.Effect<string, InvalidInput> => {
  if (value === undefined) {
    return Effect.fail(new InvalidInput({ member, message: `${member} must not be empty` }));
  }
  const raw = unwrap(value);
  return raw.length > 0
    ? Effect.succeed(raw)
    : Effect.fail(new InvalidInput({ member, message: `${member} must not be empty` }));
};

// ============================================================================
// Schemas (for `TelemetryDebug` automatic redaction)
// ============================================================================

const SensitiveString = /*@__PURE__*/ S.String.pipe(
  /*@__PURE__*/ makeAnnotation(sensitiveValueSymbol, true),
);

export const TokenResponseSchema = /*@__PURE__*/ S.Struct({
  accessToken: SensitiveString,
  tokenType: S.String,
  expiresIn: /*@__PURE__*/ S.optional(S.Number),
  refreshToken: /*@__PURE__*/ S.optional(SensitiveString),
  scope: /*@__PURE__*/ S.optional(S.String),
  idToken: /*@__PURE__*/ S.optional(SensitiveString),
  issuedTokenType: /*@__PURE__*/ S.optional(S.String),
}) as unknown as S.Schema<TokenResponse>;

export const DeviceAuthResponseSchema = /*@__PURE__*/ S.Struct({
  deviceCode: SensitiveString,
  userCode: S.String,
  verificationUri: S.String,
  verificationUriComplete: /*@__PURE__*/ S.optional(S.String),
  expiresIn: S.Number,
  interval: /*@__PURE__*/ S.optional(S.Number),
}) as unknown as S.Schema<DeviceAuthorizationResponse>;

export const ParResponseSchema = /*@__PURE__*/ S.Struct({
  requestUri: S.String,
  expiresIn: S.Number,
  url: /*@__PURE__*/ S.optional(S.String),
  state: /*@__PURE__*/ S.optional(S.String),
  codeVerifier: /*@__PURE__*/ S.optional(SensitiveString),
  codeChallenge: /*@__PURE__*/ S.optional(S.String),
  codeChallengeMethod: /*@__PURE__*/ S.optional(S.String),
}) as unknown as S.Schema<PushedAuthorizationResponse>;

export const RegistrationResponseSchema = /*@__PURE__*/ S.Struct({
  clientId: S.String,
  clientSecret: /*@__PURE__*/ S.optional(SensitiveString),
  clientIdIssuedAt: /*@__PURE__*/ S.optional(S.Number),
  clientSecretExpiresAt: /*@__PURE__*/ S.optional(S.Number),
  registrationAccessToken: /*@__PURE__*/ S.optional(SensitiveString),
  registrationClientUri: /*@__PURE__*/ S.optional(S.String),
  metadata: S.Unknown,
}) as unknown as S.Schema<ClientRegistrationResponse>;

export const SensitiveInputSchema = /*@__PURE__*/ S.Struct({
  code: /*@__PURE__*/ S.optional(SensitiveString),
  codeVerifier: /*@__PURE__*/ S.optional(SensitiveString),
  pkce: /*@__PURE__*/ S.optional(SensitiveString),
  refreshToken: /*@__PURE__*/ S.optional(SensitiveString),
  token: /*@__PURE__*/ S.optional(SensitiveString),
  deviceCode: /*@__PURE__*/ S.optional(SensitiveString),
  subjectToken: /*@__PURE__*/ S.optional(SensitiveString),
  actorToken: /*@__PURE__*/ S.optional(SensitiveString),
  assertion: /*@__PURE__*/ S.optional(SensitiveString),
  initialAccessToken: /*@__PURE__*/ S.optional(SensitiveString),
  redirectUri: /*@__PURE__*/ S.optional(S.String),
  tokenTypeHint: /*@__PURE__*/ S.optional(S.String),
  scopes: /*@__PURE__*/ S.optional(S.Unknown),
});

// ============================================================================
// Wire body & header parsing
// ============================================================================

const parseBody = (text: string, contentType: string | undefined): unknown => {
  const trimmed = text.trim();
  if (trimmed.length === 0) return undefined;
  const ct = (contentType ?? "").toLowerCase();
  if (ct.includes("application/x-www-form-urlencoded")) {
    return Object.fromEntries(new URLSearchParams(trimmed).entries());
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    if (trimmed.includes("=") && !trimmed.startsWith("<")) {
      const params = new URLSearchParams(trimmed);
      if (params.has("access_token") || params.has("error")) {
        return Object.fromEntries(params.entries());
      }
    }
    return text;
  }
};

const readHeaders = (headers: Record<string, string | undefined>): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    if (typeof v === "string") out[k.toLowerCase()] = v;
  }
  return out;
};

const RESERVED_FORM_PARAMS = new Set([
  "grant_type",
  "client_id",
  "client_secret",
  "client_assertion",
  "client_assertion_type",
  "code",
  "code_verifier",
  "refresh_token",
  "token",
  "device_code",
  "subject_token",
  "subject_token_type",
  "actor_token",
  "actor_token_type",
  "assertion",
  "response_type",
  "redirect_uri",
  "code_challenge",
  "code_challenge_method",
  "scope",
  "resource",
  "audience",
]);

const appendExtra = (
  params: URLSearchParams,
  extra: Readonly<Record<string, string | undefined>> | undefined,
): Effect.Effect<void, InvalidInput> => {
  if (extra === undefined) return Effect.void;
  for (const [k, v] of Object.entries(extra)) {
    if (v === undefined) continue;
    if (RESERVED_FORM_PARAMS.has(k)) {
      return Effect.fail(
        new InvalidInput({
          member: "extraParams",
          message: `extraParams must not override reserved OAuth parameter "${k}"`,
        }),
      );
    }
    params.set(k, v);
  }
  return Effect.void;
};

// ============================================================================
// Form / GET endpoint protocol & RFC 7591 JSON registration protocol
// ============================================================================

export interface FormEndpointSpec<ClientRequirements, Output> {
  readonly client: Effect.Effect<Checked<OAuthClientConfig>, never, ClientRequirements>;
  readonly endpointKey: string;
  readonly authMethodsKey: string;
  readonly spanPrefix?: string;
  readonly fixedEndpoint?: string;
  readonly fixedAuthMethods?: ReadonlyArray<ClientAuthMethod>;
  readonly defaultBaseUrl?: string;
  /** HTTP method for the endpoint (default: `"POST"`; `"GET"` sends parameters as query string, e.g. Meta). */
  readonly httpMethod?: "POST" | "GET";
  /** RFC 8628 §3.1: device authorization requests include `client_id` in the form even with Basic auth. */
  readonly clientIdInForm?: boolean;
  /** True when `buildParams` already handled `extraParams` (e.g. PAR via `prepareAuthorizationParams`). */
  readonly skipExtraParams?: boolean;
  /** Populate endpoint-specific form params and optional per-call metadata passed to `decode`. */
  readonly buildParams: (
    client: OAuthClientConfig,
    input: Record<string, unknown>,
    params: URLSearchParams,
  ) => Effect.Effect<unknown, InvalidInput | CryptoError | SdkError>;
  readonly decode: (
    parsed: unknown,
    builtMeta: unknown,
    client: OAuthClientConfig,
  ) => Effect.Effect<Output, OAuthParseError | InvalidInput | SdkError>;
}

export const makeFormEndpointProtocol = <ClientRequirements, Output>(
  spec: FormEndpointSpec<ClientRequirements, Output>,
): Protocol<OAuthCallError, ClientRequirements | HttpClient.HttpClient> => {
  const httpMethod = spec.httpMethod ?? "POST";

  const buildRequest = (
    context: Context.Context<any>,
    client: Checked<OAuthClientConfig>,
    input: Record<string, unknown>,
    dpopNonce?: string,
  ) =>
    Effect.gen(function* () {
      const rawEndpoint = spec.fixedEndpoint ?? (input[spec.endpointKey] as string | undefined);
      if (rawEndpoint === undefined || rawEndpoint.length === 0) {
        return yield* new InvalidInput({
          member: spec.endpointKey,
          message: `${spec.endpointKey} is required`,
        });
      }
      const url = yield* resolveProviderEndpoint(
        rawEndpoint,
        spec.fixedEndpoint !== undefined,
        client.oauthBaseUrl,
        spec.defaultBaseUrl,
      );
      const accepted =
        spec.fixedAuthMethods ?? (input[spec.authMethodsKey] as ReadonlyArray<string> | undefined);
      const method = resolveClientAuth(client, accepted);

      Telemetry.annotate(context, "oauth.client_auth_method", method);

      const params = new URLSearchParams();
      const builtMeta = yield* spec
        .buildParams(client, input, params)
        .pipe(
          Effect.mapError((err) =>
            err._tag === "InvalidInput" || err._tag === "SdkError"
              ? err
              : new SdkError({ message: `OAuth crypto error: ${String(err.cause)}` }),
          ),
        );

      if (method === "private_key_jwt" || method === "client_secret_jwt") {
        if (client.clientAssertion === undefined) {
          return yield* new SdkError({
            message: `clientAuth "${method}" requires clientAssertion in OAuthClient`,
          });
        }
        const jwt = yield* client.clientAssertion({ endpoint: url });
        params.set("client_assertion_type", JWT_CLIENT_ASSERTION_TYPE);
        params.set("client_assertion", Redacted.value(jwt));
      } else if (method === "client_secret_post") {
        params.set("client_id", client.clientId);
        if (client.clientSecret !== undefined) {
          params.set("client_secret", Redacted.value(client.clientSecret));
        }
      } else if (method === "none" || spec.clientIdInForm === true) {
        if (!params.has("client_id")) params.set("client_id", client.clientId);
      }

      if (spec.skipExtraParams !== true) {
        yield* appendExtra(
          params,
          input.extraParams as Readonly<Record<string, string | undefined>> | undefined,
        );
      }

      let request: HttpClientRequest.HttpClientRequest;
      if (httpMethod === "GET") {
        const parsedGet = URL.parse(url);
        if (parsedGet === null) {
          return yield* new InvalidInput({
            member: spec.endpointKey,
            message: `Invalid OAuth endpoint URL "${url}"`,
          });
        }
        for (const [k, v] of params) parsedGet.searchParams.append(k, v);
        request = HttpClientRequest.get(parsedGet.toString()).pipe(
          HttpClientRequest.setHeader("Accept", "application/json"),
        );
      } else {
        request = HttpClientRequest.post(url).pipe(
          HttpClientRequest.setHeader("Accept", "application/json"),
          HttpClientRequest.setHeader("Content-Type", "application/x-www-form-urlencoded"),
          HttpClientRequest.setBody(
            HttpBody.text(params.toString(), "application/x-www-form-urlencoded"),
          ),
        );
      }

      if (method === "client_secret_basic" && client.clientSecret !== undefined) {
        const credentials = `${encodeBasicPart(client.clientId)}:${encodeBasicPart(Redacted.value(client.clientSecret))}`;
        request = HttpClientRequest.setHeader(
          request,
          "Authorization",
          `Basic ${toBase64(credentials)}`,
        );
      }
      if (client.dpop !== undefined) {
        // RFC 9449 §4.2: `htu` omits query and fragment components.
        const parsedHtu = URL.parse(url);
        const htu = parsedHtu !== null ? `${parsedHtu.origin}${parsedHtu.pathname}` : url;
        const proof = yield* client.dpop({
          method: httpMethod,
          url: htu,
          ...(dpopNonce !== undefined ? { nonce: dpopNonce } : {}),
        });
        request = HttpClientRequest.setHeader(request, "DPoP", Redacted.value(proof));
      }
      return { request, builtMeta };
    });

  const decodeResponse = (
    response: {
      readonly status: number;
      readonly headers: unknown;
      readonly text: Effect.Effect<string, any>;
    },
    builtMeta: unknown,
    client: Checked<OAuthClientConfig>,
  ) =>
    Effect.gen(function* () {
      const text = yield* response.text;
      const headers = readHeaders(response.headers as Record<string, string | undefined>);
      // RFC 9449 §8.2: remember fresh `DPoP-Nonce` headers for subsequent calls.
      if (client.dpop !== undefined && headers["dpop-nonce"] && headers["dpop-nonce"].length > 0) {
        dpopNonceCache.set(client, headers["dpop-nonce"]);
      }
      const parsed = parseBody(text, headers["content-type"]);
      if (response.status < 200 || response.status >= 300) {
        return yield* Effect.fail(classifyOAuthError(response.status, parsed, headers));
      }
      if (isInBandOAuthError(parsed)) {
        return yield* Effect.fail(classifyOAuthError(400, parsed, headers));
      }
      return yield* spec.decode(parsed, builtMeta, client);
    });

  const dpopSpanName =
    spec.spanPrefix !== undefined
      ? `${spec.spanPrefix}.OAuth.DpopNonceRetry`
      : "OAuth.DpopNonceRetry";

  return {
    encode: ({ input: rawInput }) =>
      Effect.withFiber((fiber) =>
        Effect.gen(function* () {
          const client = yield* spec.client;
          const { request } = yield* buildRequest(
            fiber.context as Context.Context<any>,
            client,
            (rawInput ?? {}) as Record<string, unknown>,
            client.dpop !== undefined ? dpopNonceCache.get(client) : undefined,
          );
          return request;
        }),
      ),
    decode: ({ response }) =>
      Effect.gen(function* () {
        const client = yield* spec.client;
        return yield* decodeResponse(response, undefined, client);
      }),
    call: (_operation, rawInput) =>
      Effect.withFiber((fiber) => {
        const outerContext = fiber.context as Context.Context<any>;
        const http = Context.get(outerContext, HttpClient.HttpClient);
        const input = (rawInput ?? {}) as Record<string, unknown>;
        return Effect.gen(function* () {
          const client = yield* spec.client;
          const sendOnce = (nonce?: string) =>
            Effect.withFiber((innerFiber) => {
              const ctx = innerFiber.context as Context.Context<any>;
              return Effect.gen(function* () {
                const { request, builtMeta } = yield* buildRequest(ctx, client, input, nonce);
                const response = yield* Send.send(ctx, http, request);
                return yield* decodeResponse(response, builtMeta, client);
              });
            });
          if (client.dpop === undefined) return yield* sendOnce();
          const cachedNonce = dpopNonceCache.get(client);
          // RFC 9449 §8: retry once with the server-supplied `DPoP-Nonce`.
          return yield* sendOnce(cachedNonce).pipe(
            Effect.catchTag("UseDpopNonce", (err: UseDpopNonce) => {
              if (err.dpopNonce === undefined) return Effect.fail(err);
              dpopNonceCache.set(client, err.dpopNonce);
              Telemetry.annotate(outerContext, "oauth.dpop.nonce_retried", true);
              return withBackgroundSpan(dpopSpanName, sendOnce(err.dpopNonce), {
                attributes: { "oauth.dpop.nonce_retry": true },
              });
            }),
          );
        });
      }),
  };
};

/** RFC 7591 JSON registration protocol (no `OAuthClient` layer required). */
export const makeRegistrationProtocol = (
  fixedEndpoint?: string,
  defaultBaseUrl?: string,
): Protocol<OAuthCallError, HttpClient.HttpClient> => ({
  encode: ({ input: rawInput }) =>
    Effect.gen(function* () {
      const input = (rawInput ?? {}) as RegisterClientInput & Partial<StandaloneRegisterEndpoint>;
      const endpoint = fixedEndpoint ?? input.registrationEndpoint;
      if (endpoint === undefined || endpoint.length === 0) {
        return yield* new InvalidInput({
          member: "registrationEndpoint",
          message: "registrationEndpoint is required",
        });
      }
      const url = yield* resolveProviderEndpoint(
        endpoint,
        fixedEndpoint !== undefined,
        input.baseUrl ?? defaultBaseUrl,
        defaultBaseUrl,
      );
      const payload: Record<string, unknown> = {
        ...(input.redirectUris !== undefined ? { redirect_uris: input.redirectUris } : {}),
        ...(input.tokenEndpointAuthMethod !== undefined
          ? { token_endpoint_auth_method: input.tokenEndpointAuthMethod }
          : {}),
        ...(input.grantTypes !== undefined ? { grant_types: input.grantTypes } : {}),
        ...(input.responseTypes !== undefined ? { response_types: input.responseTypes } : {}),
        ...(input.clientName !== undefined ? { client_name: input.clientName } : {}),
        ...(input.clientUri !== undefined ? { client_uri: input.clientUri } : {}),
        ...(input.logoUri !== undefined ? { logo_uri: input.logoUri } : {}),
        ...(input.scope !== undefined ? { scope: input.scope } : {}),
        ...(input.contacts !== undefined ? { contacts: input.contacts } : {}),
        ...(input.tosUri !== undefined ? { tos_uri: input.tosUri } : {}),
        ...(input.policyUri !== undefined ? { policy_uri: input.policyUri } : {}),
        ...(input.jwksUri !== undefined ? { jwks_uri: input.jwksUri } : {}),
        ...(input.jwks !== undefined ? { jwks: input.jwks } : {}),
        ...(input.softwareId !== undefined ? { software_id: input.softwareId } : {}),
        ...(input.softwareVersion !== undefined ? { software_version: input.softwareVersion } : {}),
        ...(input.softwareStatement !== undefined
          ? { software_statement: input.softwareStatement }
          : {}),
        ...input.extraMetadata,
      };
      const serialized = yield* Effect.try({
        try: () => JSON.stringify(payload),
        catch: (cause) =>
          new InvalidInput({
            member: "extraMetadata",
            message: `Could not serialize registration metadata: ${String(cause)}`,
          }),
      });
      let req = HttpClientRequest.post(url).pipe(
        HttpClientRequest.setHeader("Accept", "application/json"),
        HttpClientRequest.setHeader("Content-Type", "application/json"),
        HttpClientRequest.setBody(HttpBody.text(serialized, "application/json")),
      );
      if (input.initialAccessToken !== undefined) {
        const bearer = yield* requireNonEmpty("initialAccessToken", input.initialAccessToken);
        req = HttpClientRequest.setHeader(req, "Authorization", `Bearer ${bearer}`);
      }
      return req;
    }),
  decode: ({ response }) =>
    Effect.gen(function* () {
      const text = yield* response.text;
      const headers = readHeaders(response.headers as Record<string, string | undefined>);
      const parsed = parseBody(text, headers["content-type"]);
      if (response.status < 200 || response.status >= 300) {
        return yield* Effect.fail(classifyOAuthError(response.status, parsed, headers));
      }
      if (isInBandOAuthError(parsed)) {
        return yield* Effect.fail(classifyOAuthError(400, parsed, headers));
      }
      return yield* decodeRegistrationResponse(parsed);
    }),
});
