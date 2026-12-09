/**
 * High-level OAuth 2.0 flows and composable helpers:
 * - `runLogin` / `runCallback` backed by `OAuthTransactionStore`
 * - `runPollDeviceToken` (RFC 8628 §3.5)
 * - `cachedToken` / `refreshingToken` (workerd-safe coalescing, AGENTS.md rule 16)
 * - `makeCredentials` (DRY factory for per-SDK auto-refreshing `Credentials` layers)
 */
import { type Checked, ConfigError } from "@distilled.cloud/core/config";
import type { CryptoError } from "@distilled.cloud/core/crypto";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Clock from "effect/Clock";
import type * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import {
  ExpiredToken,
  InvalidInput,
  SdkError,
  UnknownState,
  type OAuthCallbackError,
  type OAuthCallError,
  type OAuthLoginError,
} from "./errors.ts";
import {
  constantTimeEqual,
  extractCallbackParams,
  validateCallbackParams,
  type AuthorizationParamsInput,
  type AuthorizationUrlResult,
} from "./pkce.ts";
import { withBackgroundSpan } from "./trace.ts";
import {
  DEFAULT_TRANSACTION_TTL_MS,
  OAuthTransactionStore,
  type OAuthTransaction,
} from "./transaction.ts";
import {
  type CachedTokenOptions,
  type CallbackOptions,
  type ExchangeCodeInput,
  type LoginOptions,
  type LoginResult,
  type OAuthClientConfig,
  type OAuthClientService,
  type PollDeviceTokenOptions,
  type RefreshableToken,
  type RefreshedToken,
  type RefreshingTokenOptions,
  type TokenResponse,
} from "./types.ts";

// ============================================================================
// High-level `login` / `callback` helpers backed by `OAuthTransactionStore`
// ============================================================================

const normalizeScopeList = (
  scopes: ReadonlyArray<string> | string | undefined,
): ReadonlyArray<string> | undefined => {
  if (scopes === undefined) return undefined;
  const list =
    typeof scopes === "string"
      ? scopes
          .trim()
          .split(/\s+/)
          .filter((s) => s.length > 0)
      : scopes.filter((s) => s.length > 0);
  return list.length > 0 ? list : undefined;
};

/** Metadata bound to a login transaction for RFC 9207 / multi-server mix-up protection. */
interface LoginTransactionBinding {
  readonly issuer?: string;
  readonly tokenEndpoint?: string;
}

/**
 * Shared implementation of `login()`: builds the authorization URL (with fresh
 * CSRF `state` and PKCE S256), persists the transaction in
 * {@link OAuthTransactionStore}, and returns `{ url, state }`.
 */
export const runLogin = <Scope extends string, R>(
  buildUrl: (
    input: AuthorizationParamsInput<Scope>,
  ) => Effect.Effect<AuthorizationUrlResult, InvalidInput | CryptoError | SdkError, R>,
  options: LoginOptions<Scope> = {},
  binding: LoginTransactionBinding = {},
): Effect.Effect<LoginResult, OAuthLoginError, R | OAuthTransactionStore> =>
  Effect.gen(function* () {
    const store = yield* OAuthTransactionStore;
    const extraParams: Record<string, string | undefined> | undefined =
      options.prompt !== undefined ||
      options.loginHint !== undefined ||
      options.extraParams !== undefined
        ? {
            ...options.extraParams,
            ...(options.prompt !== undefined ? { prompt: options.prompt } : {}),
            ...(options.loginHint !== undefined ? { login_hint: options.loginHint } : {}),
          }
        : undefined;
    const built = yield* buildUrl({
      redirectUri: options.redirectUri,
      scopes: options.scopes,
      pkce: options.pkce,
      extraParams,
    });
    const state = built.state;
    if (state === undefined) {
      return yield* new SdkError({ message: "login() requires a generated OAuth state token" });
    }
    const createdAt = yield* Clock.currentTimeMillis;
    const scopes = normalizeScopeList(options.scopes);
    const tx: OAuthTransaction = {
      state,
      ...(built.codeVerifier !== undefined ? { codeVerifier: built.codeVerifier } : {}),
      ...(built.redirectUri !== undefined ? { redirectUri: built.redirectUri } : {}),
      ...(binding.issuer !== undefined ? { issuer: binding.issuer } : {}),
      ...(binding.tokenEndpoint !== undefined ? { tokenEndpoint: binding.tokenEndpoint } : {}),
      ...(scopes !== undefined ? { scopes } : {}),
      createdAt,
    };
    yield* store.set(state, tx);
    return { url: built.url, state };
  });

/**
 * Shared implementation of `callback()`: validates `expectedState` and
 * atomically consumes the transaction from {@link OAuthTransactionStore}
 * (enforcing TTL and server bindings) BEFORE surfacing `?error=...` or
 * exchanging the authorization code.
 */
export const runCallback = <R>(
  url: string,
  exchange: (
    input: ExchangeCodeInput,
    tx: OAuthTransaction,
  ) => Effect.Effect<TokenResponse, OAuthCallError, R>,
  options: CallbackOptions & { readonly expectedTokenEndpoint?: string } = {},
): Effect.Effect<TokenResponse, OAuthCallbackError, R | OAuthTransactionStore> =>
  Effect.gen(function* () {
    const maxAgeMs = options.maxAgeMs ?? DEFAULT_TRANSACTION_TTL_MS;
    if (!Number.isFinite(maxAgeMs) || maxAgeMs <= 0) {
      return yield* new InvalidInput({
        member: "maxAgeMs",
        message: "Callback maxAgeMs must be a positive finite number",
      });
    }

    const q = yield* extractCallbackParams(url);

    // Verify browser-bound CSRF state before touching the store or surfacing `?error=`.
    if (options.expectedState !== undefined) {
      if (q.state === undefined || !constantTimeEqual(q.state, options.expectedState)) {
        return yield* new InvalidInput({
          member: "state",
          message: "OAuth callback state is missing or does not match expectedState",
        });
      }
    }

    if (q.state === undefined) {
      return yield* new UnknownState({
        message: "OAuth callback url is missing a `state` parameter",
      });
    }

    const store = yield* OAuthTransactionStore;
    const found = yield* store.take(q.state);
    if (Option.isNone(found)) {
      return yield* new UnknownState({
        state: q.state,
        message: "OAuth callback state is unknown, already consumed, or expired",
      });
    }

    const tx = found.value;
    const now = yield* Clock.currentTimeMillis;
    if (now - tx.createdAt > maxAgeMs) {
      return yield* new UnknownState({
        state: q.state,
        message: "OAuth login transaction expired before callback completed",
      });
    }

    // Reject cross-provider / multi-server transaction mix-up.
    if (
      options.expectedTokenEndpoint !== undefined &&
      tx.tokenEndpoint !== undefined &&
      tx.tokenEndpoint !== options.expectedTokenEndpoint
    ) {
      return yield* new InvalidInput({
        member: "tokenEndpoint",
        message: `OAuth callback transaction was created for a different token endpoint ("${tx.tokenEndpoint}")`,
      });
    }

    // Surface `?error=...`, RFC 9207 `iss`, and `code` only after state is verified and consumed.
    const validated = yield* validateCallbackParams(q, {
      expectedIssuer: options.expectedIssuer ?? tx.issuer,
      requireIssuer: options.requireIssuer,
    });

    return yield* exchange(
      {
        code: validated.code,
        codeVerifier: tx.codeVerifier,
        redirectUri: tx.redirectUri,
        extraParams: options.extraParams,
      },
      tx,
    );
  });

// ============================================================================
// RFC 8628 device polling & Rule 16 token caching / auto-refresh
// ============================================================================

/**
 * Poll an RFC 8628 token endpoint until the user approves or denies, or the
 * device code expires. Honors `authorization_pending` and increases the
 * interval by 5 seconds on `slow_down` (RFC 8628 §3.5).
 */
export const runPollDeviceToken = <R>(
  pollOnce: () => Effect.Effect<TokenResponse, OAuthCallError, R>,
  options: PollDeviceTokenOptions & { readonly spanName?: string } = {},
): Effect.Effect<TokenResponse, OAuthCallError, R> =>
  Effect.clockWith((clock) =>
    Effect.suspend(() => {
      let intervalSec = options.intervalSeconds ?? 5;
      if (!Number.isFinite(intervalSec) || intervalSec <= 0) {
        return Effect.fail(
          new InvalidInput({
            member: "intervalSeconds",
            message: "intervalSeconds must be a positive finite number",
          }),
        );
      }
      let polls = 0;
      let slowDowns = 0;
      const deadlineMs =
        options.expiresInSeconds !== undefined
          ? clock.currentTimeMillisUnsafe() + options.expiresInSeconds * 1000
          : Number.POSITIVE_INFINITY;

      const expired = () =>
        Effect.fail(
          new ExpiredToken({
            error: "expired_token",
            message: "Device authorization code expired before the user completed sign-in",
          }),
        );

      const loop = (): Effect.Effect<TokenResponse, OAuthCallError, R> =>
        Effect.suspend(() => {
          const remainingMs = deadlineMs - clock.currentTimeMillisUnsafe();
          if (remainingMs <= 0 || intervalSec * 1000 >= remainingMs) {
            return expired();
          }
          return Effect.sleep(Duration.seconds(intervalSec)).pipe(
            Effect.andThen(
              Effect.suspend(() => {
                if (clock.currentTimeMillisUnsafe() >= deadlineMs) return expired();
                polls += 1;
                return pollOnce();
              }),
            ),
            Effect.catchTag("AuthorizationPending", () => loop()),
            Effect.catchTag("SlowDown", () => {
              slowDowns += 1;
              intervalSec += 5;
              return loop();
            }),
          );
        });

      return withBackgroundSpan(options.spanName ?? "OAuth.PollDeviceToken", loop(), {
        kind: "internal",
        attributes: { "oauth.device.interval_s": intervalSec },
        onEnd: (span) => {
          span.attribute("oauth.device.polls", polls);
          if (slowDowns > 0) span.attribute("oauth.device.slow_downs", slowDowns);
        },
      });
    }),
  );

const computeTokenRefreshAt = (
  expiresAt: number | undefined,
  expiresIn: number | undefined,
  bufferMs: number,
): number | undefined => {
  if (expiresAt !== undefined) {
    return expiresAt - bufferMs;
  }
  if (expiresIn === undefined) return Number.POSITIVE_INFINITY;
  if (expiresIn <= 0) return undefined;
  const ttlMs = expiresIn * 1000;
  return Date.now() + (ttlMs - Math.min(bufferMs, Math.floor(ttlMs / 2)));
};

/**
 * Cache an OAuth token mint with `@distilled.cloud/core/token-cache`'s
 * workerd-safe `refreshing` coalescer (AGENTS.md rule 16).
 */
export const cachedToken = <E, R>(
  mint: Effect.Effect<TokenResponse, E, R>,
  options: CachedTokenOptions<E>,
): Effect.Effect<TokenResponse, E, R> => {
  const windowMs = options.refreshWindowMs ?? 60_000;
  const tracedMint = withBackgroundSpan("OAuth.TokenRefresh", mint, { kind: "internal" });
  return refreshing(
    tracedMint,
    (token) => computeTokenRefreshAt(undefined, token.expiresIn, windowMs),
    options,
  );
};

/**
 * Maintain a user OAuth token with `@distilled.cloud/core/token-cache`'s
 * workerd-safe `refreshing` coalescer (AGENTS.md rule 16):
 * - Serves `initial` immediately with zero network I/O while fresh.
 * - Coalesces concurrent refreshes when stale or expired.
 * - Rotates `refreshToken` when the server issues a new one (preserving the
 *   previous `refreshToken` if omitted, e.g. Google).
 * - Invokes `onRefresh(next)` after every refresh with `expiresAt` populated so
 *   callers can persist it without losing expiry tracking.
 */
export const refreshingToken = <E, R>(
  initial: RefreshableToken,
  refresh: (refreshToken: Redacted.Redacted<string>) => Effect.Effect<TokenResponse, E, R>,
  options: RefreshingTokenOptions<E, R>,
): Effect.Effect<RefreshableToken, E, R> => {
  const windowMs = options.refreshWindowMs ?? 60_000;
  const initialRefreshAt = computeTokenRefreshAt(initial.expiresAt, initial.expiresIn, windowMs);

  interface Entry {
    readonly token: RefreshableToken;
    readonly refreshAt: number | undefined;
  }

  let servedInitial = false;
  let currentRefreshToken = initial.refreshToken;

  const mint: Effect.Effect<Entry, E, R> = Effect.suspend(() => {
    if (!servedInitial && initialRefreshAt !== undefined && Date.now() < initialRefreshAt) {
      servedInitial = true;
      return Effect.succeed<Entry>({ token: initial, refreshAt: initialRefreshAt });
    }
    servedInitial = true;
    const rt = currentRefreshToken;
    if (rt === undefined || Redacted.value(rt).length === 0) {
      return Effect.fail(options.onNoRefreshToken());
    }
    return withBackgroundSpan("OAuth.TokenRefresh", refresh(rt), { kind: "internal" }).pipe(
      Effect.flatMap((next) => {
        if (next.refreshToken !== undefined && Redacted.value(next.refreshToken).length > 0) {
          currentRefreshToken = next.refreshToken;
        }
        const expiresAt =
          next.expiresIn !== undefined && next.expiresIn > 0
            ? Date.now() + next.expiresIn * 1000
            : undefined;
        const updated: RefreshedToken = {
          ...next,
          ...(currentRefreshToken !== undefined ? { refreshToken: currentRefreshToken } : {}),
          ...(expiresAt !== undefined ? { expiresAt } : {}),
        };
        const notify = options.onRefresh !== undefined ? options.onRefresh(updated) : Effect.void;
        return Effect.as(notify, {
          token: updated,
          refreshAt: computeTokenRefreshAt(undefined, next.expiresIn, windowMs),
        });
      }),
    );
  });

  return refreshing(mint, (entry) => entry.refreshAt, options).pipe(
    Effect.map((entry) => entry.token),
  );
};

// ============================================================================
// DRY factory for per-SDK auto-refreshing `Credentials` layers
// ============================================================================

/** Internal metadata registered by `makeProvider` for `makeCredentials`. */
export interface ProviderCredentialsMeta<OAuthClientTag> {
  readonly label: string;
  readonly oauthClientTag: Context.Key<OAuthClientTag, OAuthClientService>;
  readonly refreshToken: (input: {
    readonly refreshToken: Redacted.Redacted<string>;
  }) => Effect.Effect<TokenResponse, OAuthCallError, OAuthClientTag | HttpClient.HttpClient>;
}

const providerMetaRegistry = new WeakMap<object, ProviderCredentialsMeta<any>>();

/** Register a `makeProvider` surface so `makeCredentials(provider, ...)` needs no duplicate config. */
export const registerProviderMeta = <OAuthClientTag>(
  provider: object,
  meta: ProviderCredentialsMeta<OAuthClientTag>,
): void => {
  providerMetaRegistry.set(provider, meta);
};

/** Provider surface accepted by {@link makeCredentials} (any surface created by `makeProvider`). */
export interface OAuthCredentialsProvider<OAuthClientTag> {
  readonly refreshToken: (input: {
    readonly refreshToken: Redacted.Redacted<string>;
  }) => Effect.Effect<TokenResponse, OAuthCallError, OAuthClientTag | HttpClient.HttpClient>;
}

/** Structured error details passed to {@link MakeCredentialsConfig.error}. */
export interface OAuthCredentialsErrorInfo {
  readonly message: string;
  readonly status?: number;
  readonly cause?: unknown;
}

/** Base options shared by every SDK's `OAuth.credentials(...)` layer builder. */
export interface OAuthCredentialsInput {
  /** User OAuth token (from `callback()` or loaded from storage). */
  readonly token: RefreshableToken;
  /** Refresh this many milliseconds before expiry. */
  readonly refreshWindowMs?: number;
  /** Called after every token refresh with the updated/rotated token (including `expiresAt`). */
  readonly onRefresh?: (token: RefreshedToken) => Effect.Effect<void, unknown>;
}

/** Configuration for {@link makeCredentials}. */
export interface MakeCredentialsConfig<
  CredentialsTag,
  CredsConfig,
  CredsError,
  ExtraOptions extends object = {},
  CheckedExtra = ExtraOptions,
> {
  readonly credentialsTag: Context.Key<CredentialsTag, Effect.Effect<CredsConfig, CredsError>>;
  readonly refreshWindowMs?: number;
  /** Validate SDK-specific layer options (e.g. `baseUrl`, `project`) at build time (Rule 18). */
  readonly checkExtra?: (
    options: OAuthCredentialsInput & ExtraOptions,
  ) => Effect.Effect<CheckedExtra, ConfigError>;
  readonly toCredentials: (token: RefreshableToken, extra: CheckedExtra) => CredsConfig;
  /** Construct the SDK's typed credentials error for refresh, timeout, or missing-refresh-token failures. */
  readonly error: (info: OAuthCredentialsErrorInfo) => CredsError;
}

const withFiberHttpClient = <A, E>(
  effect: Effect.Effect<A, E, HttpClient.HttpClient>,
): Effect.Effect<A, E> =>
  Effect.serviceOption(HttpClient.HttpClient).pipe(
    Effect.flatMap((client) =>
      Option.isSome(client)
        ? Effect.provideService(effect, HttpClient.HttpClient, client.value)
        : Effect.provide(effect, FetchHttpClient.layer),
    ),
  );

const extractErrorDetails = (
  label: string,
  cause: unknown,
): { readonly message: string; readonly status?: number } => {
  if (cause !== null && typeof cause === "object") {
    const rec = cause as Record<string, unknown>;
    const detail =
      typeof rec.message === "string" && rec.message.length > 0 ? rec.message : String(cause);
    let status: number | undefined;
    if (typeof rec.status === "number") {
      status = rec.status;
    } else if (rec.response !== null && typeof rec.response === "object") {
      const s = (rec.response as Record<string, unknown>).status;
      if (typeof s === "number") status = s;
    }
    return {
      message: `${label} OAuth token refresh failed: ${detail}`,
      ...(status !== undefined ? { status } : {}),
    };
  }
  return { message: `${label} OAuth token refresh failed: ${String(cause)}` };
};

/**
 * Create a per-SDK `credentials(options)` layer constructor backed by
 * {@link refreshingToken} (Rule 16 coalescing, Rule 18 build-time validation).
 *
 * Uses the `OAuthClient` layer in scope (`OAuthClientFromEnv` / `oauthClient`)
 * and caches per `(clientId, oauthBaseUrl)` on the layer value so separate
 * `Effect.provide` calls share one refresher without cross-app interference.
 */
export function makeCredentials<
  OAuthClientTag,
  CredentialsTag,
  CredsConfig,
  CredsError,
  ExtraOptions extends object = {},
  CheckedExtra = ExtraOptions,
>(
  provider: OAuthCredentialsProvider<OAuthClientTag>,
  config: MakeCredentialsConfig<
    CredentialsTag,
    CredsConfig,
    CredsError,
    ExtraOptions,
    CheckedExtra
  > & {
    readonly checkExtra: (
      options: OAuthCredentialsInput & ExtraOptions,
    ) => Effect.Effect<CheckedExtra, ConfigError>;
  },
): (
  options: OAuthCredentialsInput & ExtraOptions,
) => Layer.Layer<CredentialsTag, ConfigError, OAuthClientTag>;
export function makeCredentials<
  OAuthClientTag,
  CredentialsTag,
  CredsConfig,
  CredsError,
  ExtraOptions extends object = {},
>(
  provider: OAuthCredentialsProvider<OAuthClientTag>,
  config: Omit<
    MakeCredentialsConfig<CredentialsTag, CredsConfig, CredsError, ExtraOptions, ExtraOptions>,
    "checkExtra"
  >,
): (
  options: OAuthCredentialsInput & ExtraOptions,
) => Layer.Layer<CredentialsTag, ConfigError, OAuthClientTag>;
export function makeCredentials<
  OAuthClientTag,
  CredentialsTag,
  CredsConfig,
  CredsError,
  ExtraOptions extends object = {},
  CheckedExtra = ExtraOptions,
>(
  provider: OAuthCredentialsProvider<OAuthClientTag>,
  config: MakeCredentialsConfig<
    CredentialsTag,
    CredsConfig,
    CredsError,
    ExtraOptions,
    CheckedExtra
  >,
): (
  options: OAuthCredentialsInput & ExtraOptions,
) => Layer.Layer<CredentialsTag, ConfigError, OAuthClientTag> {
  return (options: OAuthCredentialsInput & ExtraOptions) => {
    const caches = new Map<
      string,
      Effect.Effect<RefreshableToken, CredsError, HttpClient.HttpClient>
    >();

    const build = Effect.gen(function* () {
      const meta = providerMetaRegistry.get(provider) as
        | ProviderCredentialsMeta<OAuthClientTag>
        | undefined;
      if (meta === undefined) {
        return yield* new ConfigError({
          message: "makeCredentials requires a provider created by makeProvider",
        });
      }
      const extra =
        config.checkExtra !== undefined
          ? yield* config.checkExtra(options)
          : (options as unknown as CheckedExtra);
      const client: Checked<OAuthClientConfig> = yield* Effect.flatten(meta.oauthClientTag);
      const key = `${client.clientId}\0${client.oauthBaseUrl ?? ""}`;
      let getToken = caches.get(key);
      if (getToken === undefined) {
        const toError = (cause: unknown): CredsError => {
          const { message, status } = extractErrorDetails(meta.label, cause);
          return config.error({
            message,
            ...(status !== undefined ? { status } : {}),
            cause,
          });
        };
        getToken = refreshingToken<CredsError, HttpClient.HttpClient>(
          options.token,
          (rt) =>
            meta
              .refreshToken({ refreshToken: rt })
              .pipe(
                Effect.provideService(meta.oauthClientTag, Effect.succeed(client)),
                Effect.mapError(toError),
              ),
          {
            refreshWindowMs: options.refreshWindowMs ?? config.refreshWindowMs,
            ...(options.onRefresh !== undefined
              ? {
                  onRefresh: (next) => options.onRefresh!(next).pipe(Effect.mapError(toError)),
                }
              : {}),
            onTimeout: (ms) =>
              config.error({
                message: `${meta.label} OAuth token refresh timed out after ${ms}ms`,
              }),
            onNoRefreshToken: () =>
              config.error({
                message: `${meta.label} OAuth access token is expired and no refreshToken was provided`,
              }),
          },
        );
        caches.set(key, getToken);
      }
      return withFiberHttpClient(getToken).pipe(
        Effect.map((tok) => config.toCredentials(tok, extra)),
      );
    });

    return Layer.effect(config.credentialsTag, build);
  };
}
