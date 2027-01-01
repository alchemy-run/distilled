/**
 * Claude Platform (Anthropic) credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ apiKey, authToken, apiBaseUrl,
 * version }` per request; the protocol formats the credential and
 * `anthropic-version` headers from it.
 *
 * - `apiKey` is sent as `x-api-key`: a Claude API key, or an Admin API key
 *   for the `organizations` operations.
 * - `authToken` is sent as `Authorization: Bearer` instead, and no
 *   `x-api-key` goes with it: an OAuth access token (`ant auth login`, which
 *   the service-account and federation operations require with the
 *   `org:admin` scope), or a self-hosted environment's key for the worker
 *   endpoints. Those endpoints answer 401 to an API key.
 *
 * The API requires `anthropic-version` on every request. It defaults to the
 * version this package is generated against; an operation's own
 * `anthropic-version` member overrides it for one call.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import { responseStatusOf } from "@distilled.cloud/core/response-status";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { FederationExchangeFailed, FederationTokenRefused } from "./errors.ts";

/** The API root (the spec's `servers` entry; routes carry `/v1`). */
export const DEFAULT_API_BASE_URL = "https://api.anthropic.com";

/** The `anthropic-version` this package is generated against. */
export const DEFAULT_ANTHROPIC_VERSION = "2026-10-21";

export interface Config {
  /** Sent as `x-api-key`. Ignored when `authToken` is set. */
  readonly apiKey: Redacted.Redacted<string>;
  /** Sent as `Authorization: Bearer`, in place of `x-api-key`. */
  readonly authToken?: Redacted.Redacted<string> | undefined;
  readonly apiBaseUrl: string;
  readonly version: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<
    Credentials,
    Effect.Effect<Config, FederationTokenRefused | FederationExchangeFailed>
  >()("AnthropicCredentials") {}

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("ANTHROPIC_API_KEY").pipe(EffectConfig.option),
  authToken: /*@__PURE__*/ EffectConfig.Redacted("ANTHROPIC_AUTH_TOKEN").pipe(EffectConfig.option),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("ANTHROPIC_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
  version: /*@__PURE__*/ EffectConfig.String("ANTHROPIC_VERSION").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_ANTHROPIC_VERSION),
  ),
});

/**
 * Reads ANTHROPIC_API_KEY or ANTHROPIC_AUTH_TOKEN, and optionally
 * ANTHROPIC_BASE_URL and ANTHROPIC_VERSION. With both set, the API key is
 * the credential sent, as in Anthropic's own SDKs and CLI: unset it to use
 * the token.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.flatMap(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () =>
          new ConfigError({
            message: "ANTHROPIC_BASE_URL or ANTHROPIC_VERSION could not be read",
          }),
      ),
    ),
    (config) =>
      Option.isNone(config.apiKey) && Option.isNone(config.authToken)
        ? Effect.fail(
            new ConfigError({
              message: "ANTHROPIC_API_KEY or ANTHROPIC_AUTH_TOKEN environment variable is required",
            }),
          )
        : Effect.map(checkBaseUrl("ANTHROPIC_BASE_URL", config.apiBaseUrl), (apiBaseUrl) =>
            Effect.succeed({
              apiKey: Option.getOrElse(config.apiKey, () => Redacted.make("")),
              authToken: Option.isSome(config.apiKey)
                ? undefined
                : Option.getOrUndefined(config.authToken),
              apiBaseUrl,
              version: config.version,
            } satisfies Config),
          ),
  ),
);

/**
 * Layer from a redacted API key or auth token, plus an optional base URL
 * and API version. Give `authToken` for the operations that take a bearer
 * token; `apiKey` may then be left out.
 */
export const credentials = (config: {
  readonly apiKey?: Redacted.Redacted<string>;
  readonly authToken?: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly version?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Anthropic apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          apiKey: config.apiKey ?? Redacted.make(""),
          authToken: config.authToken,
          apiBaseUrl,
          version: config.version ?? DEFAULT_ANTHROPIC_VERSION,
        }),
    ),
  );

export interface FederationConfig {
  /**
   * Reads the signed OIDC token of the workload: a projected service account
   * token, a CI job's ID token, a Worker's or a Fly Machine's identity token.
   * Read again for every exchange, so a rotating token is always current.
   */
  readonly identityToken: Effect.Effect<Redacted.Redacted<string>, unknown>;
  /** The federation rule the token is checked against (`fdrl_...`). */
  readonly federationRuleId: string;
  /** The organization's UUID. */
  readonly organizationId: string;
  /** The service account to act as (`svac_...`). The rule decides it; a value given must be that account. */
  readonly serviceAccountId?: string;
  /** The workspace to act in (`wrkspc_...`). Required when the rule covers more than one. */
  readonly workspaceId?: string;
  readonly apiBaseUrl?: string;
  readonly version?: string;
}

/** The betas the exchange names, as Anthropic's own SDKs send them. */
const FEDERATION_BETAS = ["oauth-2025-04-20", "oidc-federation-2026-04-01"];

/** The endpoint rejects a longer assertion. */
const MAX_ASSERTION_BYTES = 16 * 1024;

/** A token is exchanged again this long before it expires. */
const TOKEN_REFRESH_WINDOW_MS = 60_000;

interface CachedToken {
  readonly config: Config;
  readonly refreshAt: number;
}

const failed = (reason: string, status?: number, requestId?: string) =>
  new FederationExchangeFailed({
    message: `Anthropic federation token exchange failed: ${reason}`,
    status,
    requestId,
  });

const field = (value: unknown, key: string): unknown =>
  typeof value === "object" && value !== null && key in value
    ? (value as Record<string, unknown>)[key]
    : undefined;

const requestIdOf = (cause: object): string | undefined => {
  const id = field(field(cause, "body"), "request_id");
  return typeof id === "string" ? id : undefined;
};

const reasonOf = (cause: { readonly _tag: string; readonly message: string }): string => {
  const reason = field(field(field(cause, "body"), "error"), "reason");
  const message = cause.message || cause._tag;
  return typeof reason === "string" && reason !== "" ? `${message}: ${reason}` : message;
};

/**
 * Builds the workload identity federation token cache. The returned effect
 * reads the workload's identity token, exchanges it with the
 * `exchangeFederationToken` operation (the RFC 7523 jwt-bearer grant)
 * through the captured `HttpClient` for a short-lived access token, and
 * reuses that until 60 seconds before it expires. Concurrent resolutions of
 * a cold or stale token share one exchange (core `refreshing`). The grant
 * returns no refresh token: the identity token is exchanged again.
 *
 * A token the rule does not accept fails with {@link FederationTokenRefused};
 * anything else with {@link FederationExchangeFailed}.
 */
export const makeFederationCredentials = (
  config: FederationConfig,
): Effect.Effect<
  Effect.Effect<Config, FederationTokenRefused | FederationExchangeFailed>,
  ConfigError,
  HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    const apiBaseUrl = yield* checkBaseUrl(
      "Anthropic apiBaseUrl",
      config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    );
    const version = config.version ?? DEFAULT_ANTHROPIC_VERSION;
    const exchange = Effect.gen(function* () {
      const assertion = yield* config.identityToken.pipe(
        Effect.mapError((cause) =>
          failed(
            `the workload's identity token could not be read${
              cause instanceof Error && cause.message ? `: ${cause.message}` : ""
            }`,
          ),
        ),
      );
      if (Redacted.value(assertion).length > MAX_ASSERTION_BYTES) {
        return yield* failed("the identity token is longer than the 16 KiB the endpoint accepts");
      }
      const Organizations = yield* loadModule(() => import("./services/organizations.ts")).pipe(
        Effect.mapError((cause) => failed(cause.message)),
      );
      return yield* Organizations.exchangeFederationToken({
        anthropicBeta: FEDERATION_BETAS,
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
        federation_rule_id: config.federationRuleId,
        organization_id: config.organizationId,
        ...(config.serviceAccountId === undefined
          ? {}
          : { service_account_id: config.serviceAccountId }),
        ...(config.workspaceId === undefined ? {} : { workspace_id: config.workspaceId }),
      }).pipe(
        Effect.provide(lenient),
        Effect.provideService(
          Credentials,
          Effect.succeed({ apiKey: Redacted.make(""), apiBaseUrl, version }),
        ),
        Effect.provideService(HttpClient.HttpClient, client),
        Effect.mapError((cause) =>
          cause._tag === "Unauthorized"
            ? new FederationTokenRefused({
                message: `Anthropic refused the workload's identity token for federation rule ${config.federationRuleId}: ${reasonOf(cause)}. The rule may not exist, or the token's issuer or claims do not match it`,
                requestId: requestIdOf(cause),
              })
            : failed(reasonOf(cause), responseStatusOf(cause), requestIdOf(cause)),
        ),
      );
    });
    const mint = Effect.map(exchange, (token): CachedToken => ({
      config: {
        apiKey: Redacted.make(""),
        authToken: token.access_token,
        apiBaseUrl,
        version,
      },
      refreshAt: Date.now() + token.expires_in * 1000 - TOKEN_REFRESH_WINDOW_MS,
    }));
    return refreshing(mint, (cached) => cached.refreshAt, {
      onTimeout: (timeoutMs): FederationTokenRefused | FederationExchangeFailed =>
        failed(`no answer after ${timeoutMs / 1000} s`),
    }).pipe(Effect.map((cached) => cached.config));
  });

/**
 * Layer from workload identity federation: the workload's signed OIDC token
 * is exchanged for a short-lived access token on first use and again
 * shortly before it expires. A refused token fails the operation with
 * {@link FederationTokenRefused}; any other failed exchange with
 * {@link FederationExchangeFailed}. Needs an `HttpClient` for the exchange.
 */
export const fromFederation = (
  config: FederationConfig,
): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(Credentials, makeFederationCredentials(config));
