/**
 * RFC 8414 Authorization Server Metadata discovery (with OpenID Connect
 * Discovery 1.0 fallback) and RFC 9728 OAuth 2.0 Protected Resource Metadata
 * discovery.
 *
 * Both run through `@distilled.cloud/core/api` (`API.make`):
 * - Default mode: `OAuth.Discover` / `OAuth.DiscoverResource` with normal-mode
 *   child probe spans (`*.Probe`) for each well-known URL tried (including
 *   fallbacks), without requiring `TelemetryDebug.layer`.
 * - `TelemetryDebug.layer`: per-retry `Attempt` spans, individual Effect HTTP
 *   spans, and debug logs.
 * - `TelemetryMetrics.layer`: `rpc.client.call.duration` under
 *   `OAuth/Discover` and `OAuth/DiscoverResource`.
 */
import * as API from "@distilled.cloud/core/api";
import type { Protocol } from "@distilled.cloud/core/protocol";
import type * as Retries from "@distilled.cloud/core/retry";
import * as S from "@distilled.cloud/core/schema-lite-typed";
import * as Send from "@distilled.cloud/core/send";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import {
  classifyOAuthError,
  DiscoveryError,
  InvalidInput,
  OAuthParseError,
  type OAuthDiscoveryError,
} from "./errors.ts";
import { Retry } from "./retry.ts";
import { withBackgroundSpan } from "./trace.ts";
import { isSecureOAuthUrl, parseOAuthUrl, stripTrailingSlashes } from "./url.ts";

/** Subset of RFC 8414 / OIDC / RFC 7591 / RFC 8628 / RFC 9126 / RFC 9449 metadata fields. */
export interface AuthorizationServerMetadata {
  readonly issuer: string;
  readonly authorization_endpoint?: string;
  readonly token_endpoint?: string;
  readonly revocation_endpoint?: string;
  readonly introspection_endpoint?: string;
  readonly device_authorization_endpoint?: string;
  readonly pushed_authorization_request_endpoint?: string;
  readonly registration_endpoint?: string;
  readonly jwks_uri?: string;
  readonly response_types_supported?: ReadonlyArray<string>;
  readonly grant_types_supported?: ReadonlyArray<string>;
  readonly scopes_supported?: ReadonlyArray<string>;
  readonly token_endpoint_auth_methods_supported?: ReadonlyArray<string>;
  readonly revocation_endpoint_auth_methods_supported?: ReadonlyArray<string>;
  readonly introspection_endpoint_auth_methods_supported?: ReadonlyArray<string>;
  readonly code_challenge_methods_supported?: ReadonlyArray<string>;
  readonly dpop_signing_alg_values_supported?: ReadonlyArray<string>;
  readonly require_pushed_authorization_requests?: boolean;
  /** RFC 9207 §3: authorization server includes `iss` on authorization responses. */
  readonly authorization_response_iss_parameter_supported?: boolean;
  readonly service_documentation?: string;
  readonly [key: string]: unknown;
}

/** RFC 9728 OAuth 2.0 Protected Resource Metadata document. */
export interface ProtectedResourceMetadata {
  readonly resource: string;
  readonly authorization_servers?: ReadonlyArray<string>;
  readonly jwks_uri?: string;
  readonly scopes_supported?: ReadonlyArray<string>;
  readonly bearer_methods_supported?: ReadonlyArray<string>;
  readonly resource_signing_alg_values_supported?: ReadonlyArray<string>;
  readonly resource_documentation?: string;
  readonly dpop_signing_alg_values_supported?: ReadonlyArray<string>;
  readonly dpop_bound_access_tokens_required?: boolean;
  readonly [key: string]: unknown;
}

export interface DiscoverInput {
  /** Authorization server issuer URL (no query or fragment per RFC 8414 §2). */
  readonly issuer: string;
  /**
   * Enforce exact issuer match per RFC 8414 §3.3 (default: `true`).
   * When `false`, trailing-slash differences and same-origin multi-tenant
   * `{tenantid}` placeholders are tolerated.
   */
  readonly strictIssuer?: boolean;
}

export interface DiscoverResourceInput {
  /** Protected resource identifier URL (RFC 9728 §2). */
  readonly resource: string;
  /** Enforce exact `resource` match per RFC 9728 §3.3 (default: `true`). */
  readonly strictResource?: boolean;
}

/**
 * Candidate well-known metadata URLs for `issuer`, ordered per RFC 8414 §3.1
 * with OpenID Connect Discovery 1.0 §4 fallback.
 */
export const wellKnownUrls = (issuer: string): Effect.Effect<ReadonlyArray<string>, InvalidInput> =>
  Effect.map(parseOAuthUrl("issuer", issuer, { forbidQuery: true, rfc: "RFC 8414 §2" }), (url) => {
    const path = stripTrailingSlashes(url.pathname);
    if (path.length === 0) {
      return [
        `${url.origin}/.well-known/oauth-authorization-server`,
        `${url.origin}/.well-known/openid-configuration`,
      ];
    }
    return [
      `${url.origin}/.well-known/oauth-authorization-server${path}`,
      `${url.origin}/.well-known/openid-configuration${path}`,
      `${url.origin}${path}/.well-known/openid-configuration`,
    ];
  });

/**
 * Candidate RFC 9728 §3.1 protected resource metadata URLs for `resource`,
 * trying path insertion first and origin root second when a path is present.
 */
export const protectedResourceUrls = (
  resource: string,
): Effect.Effect<ReadonlyArray<string>, InvalidInput> =>
  Effect.map(
    parseOAuthUrl("resource", resource, { forbidQuery: true, rfc: "RFC 9728 §2" }),
    (url) => {
      const path = stripTrailingSlashes(url.pathname);
      return path.length === 0
        ? [`${url.origin}/.well-known/oauth-protected-resource`]
        : [
            `${url.origin}/.well-known/oauth-protected-resource${path}`,
            `${url.origin}/.well-known/oauth-protected-resource`,
          ];
    },
  );

const isValidHttpUrl = (value: unknown): boolean => {
  if (typeof value !== "string") return false;
  const parsed = URL.parse(value);
  return parsed !== null && isSecureOAuthUrl(parsed) && parsed.hash.length === 0;
};

const ENDPOINT_FIELDS = [
  "authorization_endpoint",
  "token_endpoint",
  "revocation_endpoint",
  "introspection_endpoint",
  "device_authorization_endpoint",
  "pushed_authorization_request_endpoint",
  "registration_endpoint",
  "jwks_uri",
] as const;

const normalizeUrl = (value: string): string => stripTrailingSlashes(value);

/**
 * Relaxed issuer matching (`strictIssuer: false`): tolerates trailing-slash
 * differences (Auth0, Coinbase, Gusto, Mastodon) and single-segment `{...}`
 * multi-tenant placeholders on the same origin (Microsoft Entra `common` ->
 * `{tenantid}`).
 */
const relaxedIssuerMatches = (returned: string, expected: string): boolean => {
  if (normalizeUrl(returned) === normalizeUrl(expected)) return true;
  const r = URL.parse(returned);
  const e = URL.parse(expected);
  if (r === null || e === null || r.origin !== e.origin) return false;
  if (r.search.length > 0 || r.hash.length > 0) return false;
  const rSegs = r.pathname.split("/").filter(Boolean);
  const eSegs = e.pathname.split("/").filter(Boolean);
  if (rSegs.length !== eSegs.length) return false;
  return rSegs.every(
    (seg, i) =>
      seg === eSegs[i] || /^\{[a-z0-9_-]+\}$/i.test(seg) || /^%7B[a-z0-9_-]+%7D$/i.test(seg),
  );
};

/** Validate a parsed JSON object as RFC 8414 Authorization Server Metadata for `expectedIssuer`. */
export const validateMetadata = (
  expectedIssuer: string,
  raw: unknown,
  strictIssuer = true,
): Effect.Effect<AuthorizationServerMetadata, DiscoveryError | OAuthParseError> => {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return Effect.fail(
      new OAuthParseError({
        message: "Authorization server metadata must be a JSON object",
        body: raw,
      }),
    );
  }
  const rec = raw as Record<string, unknown>;
  if (typeof rec.issuer !== "string" || rec.issuer.length === 0) {
    return Effect.fail(
      new DiscoveryError({
        target: expectedIssuer,
        message: "Authorization server metadata is missing a string `issuer` field (RFC 8414 §2)",
      }),
    );
  }
  const issuerMatches = strictIssuer
    ? rec.issuer === expectedIssuer
    : relaxedIssuerMatches(rec.issuer, expectedIssuer);
  if (!issuerMatches) {
    return Effect.fail(
      new DiscoveryError({
        target: expectedIssuer,
        message: `Authorization server metadata issuer "${rec.issuer}" does not match requested issuer "${expectedIssuer}" (RFC 8414 §3.3)`,
      }),
    );
  }
  for (const field of ENDPOINT_FIELDS) {
    const value = rec[field];
    if (value !== undefined && !isValidHttpUrl(value)) {
      return Effect.fail(
        new DiscoveryError({
          target: expectedIssuer,
          message: `Authorization server metadata field \`${field}\` is not an http(s) URL`,
        }),
      );
    }
  }
  return Effect.succeed(rec as AuthorizationServerMetadata);
};

/** Validate a parsed JSON object as RFC 9728 Protected Resource Metadata for `expectedResource`. */
export const validateResourceMetadata = (
  expectedResource: string,
  raw: unknown,
  strictResource = true,
): Effect.Effect<ProtectedResourceMetadata, DiscoveryError | OAuthParseError> => {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return Effect.fail(
      new OAuthParseError({
        message: "Protected resource metadata must be a JSON object",
        body: raw,
      }),
    );
  }
  const rec = raw as Record<string, unknown>;
  if (typeof rec.resource !== "string" || rec.resource.length === 0) {
    return Effect.fail(
      new DiscoveryError({
        target: expectedResource,
        message: "Protected resource metadata is missing a string `resource` field (RFC 9728 §2)",
      }),
    );
  }
  const matches = strictResource
    ? rec.resource === expectedResource
    : normalizeUrl(rec.resource) === normalizeUrl(expectedResource);
  if (!matches) {
    return Effect.fail(
      new DiscoveryError({
        target: expectedResource,
        message: `Protected resource metadata resource "${rec.resource}" does not match requested resource "${expectedResource}" (RFC 9728 §3.3)`,
      }),
    );
  }
  if (rec.authorization_servers !== undefined) {
    if (
      !Array.isArray(rec.authorization_servers) ||
      !rec.authorization_servers.every(isValidHttpUrl)
    ) {
      return Effect.fail(
        new DiscoveryError({
          target: expectedResource,
          message: "Protected resource metadata `authorization_servers` must be http(s) URLs",
        }),
      );
    }
  }
  if (rec.jwks_uri !== undefined && !isValidHttpUrl(rec.jwks_uri)) {
    return Effect.fail(
      new DiscoveryError({
        target: expectedResource,
        message: "Protected resource metadata `jwks_uri` is not an http(s) URL",
      }),
    );
  }
  return Effect.succeed(rec as ProtectedResourceMetadata);
};

const parseJsonObject = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** Probe well-known URLs in order until one returns valid JSON accepted by `validate`. */
const makeProbeProtocol = <Input, Output>(
  label: string,
  probeSpanName: string,
  identifierOf: (input: Input) => string,
  candidatesOf: (input: Input) => Effect.Effect<ReadonlyArray<string>, InvalidInput>,
  validate: (
    input: Input,
    parsed: unknown,
  ) => Effect.Effect<Output, DiscoveryError | OAuthParseError>,
): Protocol<OAuthDiscoveryError, HttpClient.HttpClient> => ({
  encode: () =>
    Effect.fail(new InvalidInput({ member: label, message: `${label} uses protocol.call()` })),
  decode: () =>
    Effect.fail(new InvalidInput({ member: label, message: `${label} uses protocol.call()` })),
  call: (_operation, rawInput) =>
    Effect.withFiber((fiber) => {
      const context = fiber.context as Context.Context<any>;
      const client = Context.get(context, HttpClient.HttpClient);
      const input = rawInput as Input;
      const target = identifierOf(input);
      return Effect.gen(function* () {
        const candidates = yield* candidatesOf(input);
        const tried: string[] = [];
        let lastStatus: number | undefined;
        let lastRetryable: OAuthDiscoveryError | undefined;

        for (const candidateUrl of candidates) {
          tried.push(candidateUrl);
          const request = HttpClientRequest.get(candidateUrl).pipe(
            HttpClientRequest.setHeader("Accept", "application/json"),
          );
          const candidatePath = URL.parse(candidateUrl)?.pathname;
          const response = yield* withBackgroundSpan(
            probeSpanName,
            Effect.withFiber((f) => Send.send(f.context as Context.Context<any>, client, request)),
            {
              ...(candidatePath !== undefined
                ? { attributes: { "url.template": candidatePath } }
                : {}),
              onSuccess: (span, res) => span.attribute("http.response.status_code", res.status),
            },
          );
          if (response.status >= 200 && response.status < 300) {
            const text = yield* response.text;
            const parsed = parseJsonObject(text);
            if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
              // Some servers serve an HTML 200 page or non-object JSON on
              // unknown .well-known paths; try the next candidate before failing.
              lastStatus = response.status;
              continue;
            }
            return yield* validate(input, parsed);
          }

          lastStatus = response.status;
          if (response.status === 408 || response.status === 429 || response.status >= 500) {
            const text = yield* response.text.pipe(
              // Body read failure on a 429/5xx status should not mask the retryable status error.
              Effect.orElseSucceed(() => ""),
            );
            const headers: Record<string, string> = {};
            for (const [k, v] of Object.entries(response.headers)) {
              if (typeof v === "string") headers[k.toLowerCase()] = v;
            }
            const err = classifyOAuthError(response.status, parseJsonObject(text) ?? text, headers);
            if (
              err._tag === "TooManyRequests" ||
              err._tag === "InternalServerError" ||
              err._tag === "BadGateway" ||
              err._tag === "ServiceUnavailable" ||
              err._tag === "GatewayTimeout"
            ) {
              lastRetryable = err;
            }
          }
        }

        if (lastRetryable !== undefined) return yield* Effect.fail(lastRetryable);
        return yield* new DiscoveryError({
          target,
          tried,
          message:
            lastStatus !== undefined
              ? `Could not discover OAuth metadata for ${target} (last HTTP status ${lastStatus})`
              : `Could not discover OAuth metadata for ${target}`,
        });
      });
    }),
});

const DiscoverInputSchema = /*@__PURE__*/ S.Struct({
  issuer: S.String,
  strictIssuer: /*@__PURE__*/ S.optional(S.Boolean),
});

const DiscoverResourceInputSchema = /*@__PURE__*/ S.Struct({
  resource: S.String,
  strictResource: /*@__PURE__*/ S.optional(S.Boolean),
});

/** Build a provider-attributed RFC 8414 / OIDC `discover` operation. */
export const makeDiscoverOperation = (telemetry?: {
  readonly system?: string;
  readonly prefix?: string;
  readonly retry?: Context.Key<any, Retries.Policy>;
}): API.OperationMethod<
  DiscoverInput,
  AuthorizationServerMetadata,
  OAuthDiscoveryError,
  HttpClient.HttpClient
> => {
  const system = telemetry?.system ?? "oauth";
  const prefix = telemetry?.prefix;
  const spanName = prefix !== undefined ? `${prefix}.OAuth.Discover` : "OAuth.Discover";
  return API.make(() => ({
    input: DiscoverInputSchema,
    output: S.Unknown as unknown as S.Schema<AuthorizationServerMetadata>,
    protocol: makeProbeProtocol<DiscoverInput, AuthorizationServerMetadata>(
      "issuer",
      `${spanName}.Probe`,
      (i) => i.issuer,
      (i) => wellKnownUrls(i.issuer),
      (i, parsed) => validateMetadata(i.issuer, parsed, i.strictIssuer ?? true),
    ),
    retry: telemetry?.retry ?? Retry,
    telemetry: { system, propagate: "w3c" },
    span: {
      name: spanName,
      method: "OAuth/Discover",
      kind: "client",
      attributes: { "url.template": "/.well-known/oauth-authorization-server" },
      input: { issuer: [{ name: "oauth.issuer" }] },
    },
  })) as unknown as API.OperationMethod<
    DiscoverInput,
    AuthorizationServerMetadata,
    OAuthDiscoveryError,
    HttpClient.HttpClient
  >;
};

/** Build a provider-attributed RFC 9728 `discoverResource` operation. */
export const makeDiscoverResourceOperation = (telemetry?: {
  readonly system?: string;
  readonly prefix?: string;
  readonly retry?: Context.Key<any, Retries.Policy>;
}): API.OperationMethod<
  DiscoverResourceInput,
  ProtectedResourceMetadata,
  OAuthDiscoveryError,
  HttpClient.HttpClient
> => {
  const system = telemetry?.system ?? "oauth";
  const prefix = telemetry?.prefix;
  const spanName =
    prefix !== undefined ? `${prefix}.OAuth.DiscoverResource` : "OAuth.DiscoverResource";
  return API.make(() => ({
    input: DiscoverResourceInputSchema,
    output: S.Unknown as unknown as S.Schema<ProtectedResourceMetadata>,
    protocol: makeProbeProtocol<DiscoverResourceInput, ProtectedResourceMetadata>(
      "resource",
      `${spanName}.Probe`,
      (i) => i.resource,
      (i) => protectedResourceUrls(i.resource),
      (i, parsed) => validateResourceMetadata(i.resource, parsed, i.strictResource ?? true),
    ),
    retry: telemetry?.retry ?? Retry,
    telemetry: { system, propagate: "w3c" },
    span: {
      name: spanName,
      method: "OAuth/DiscoverResource",
      kind: "client",
      attributes: { "url.template": "/.well-known/oauth-protected-resource" },
      input: { resource: [{ name: "oauth.resource" }] },
    },
  })) as unknown as API.OperationMethod<
    DiscoverResourceInput,
    ProtectedResourceMetadata,
    OAuthDiscoveryError,
    HttpClient.HttpClient
  >;
};

/** Fetch and validate an authorization server's RFC 8414 / OIDC metadata document. */
export const discover: API.OperationMethod<
  DiscoverInput,
  AuthorizationServerMetadata,
  OAuthDiscoveryError,
  HttpClient.HttpClient
> = /*@__PURE__*/ makeDiscoverOperation();

/** Fetch and validate a resource server's RFC 9728 Protected Resource Metadata document. */
export const discoverResource: API.OperationMethod<
  DiscoverResourceInput,
  ProtectedResourceMetadata,
  OAuthDiscoveryError,
  HttpClient.HttpClient
> = /*@__PURE__*/ makeDiscoverResourceOperation();
