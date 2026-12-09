/**
 * Effect `Context.Service` for storing in-flight OAuth 2.0 authorization
 * transactions (`state`, PKCE `codeVerifier`, `redirectUri`, `issuer`,
 * `tokenEndpoint`, `scopes`, `createdAt`) between `login()` and `callback()`.
 *
 * Distilled never owns an HTTP server or cookies: callers provide a layer
 * backed by whatever matches their runtime (per-request signed cookie,
 * Cloudflare KV/DO, Redis, Postgres, or {@link memoryTransactionStore} for
 * CLIs and tests).
 *
 * Security note (RFC 6749 §10.12): in multi-user web apps, also store the
 * `state` returned by `login()` in an `HttpOnly; SameSite=Lax` cookie and pass
 * it as `callback(url, { expectedState })` (or use a per-request cookie-backed
 * store) to prevent login-CSRF.
 */
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { InvalidInput, type OAuthTransactionStoreError } from "./errors.ts";

/** In-flight OAuth 2.0 authorization transaction created by `login()` and consumed by `callback()`. */
export interface OAuthTransaction {
  readonly state: string;
  readonly codeVerifier?: Redacted.Redacted<string>;
  readonly redirectUri?: string;
  /** Authorization server issuer bound at login (RFC 9207 mix-up protection). */
  readonly issuer?: string;
  /** Token endpoint bound at login (prevents multi-server mix-up). */
  readonly tokenEndpoint?: string;
  readonly scopes?: ReadonlyArray<string>;
  readonly createdAt: number;
}

/**
 * Serialize an {@link OAuthTransaction} to a JSON string (unwrapping
 * `Redacted` `codeVerifier`).
 *
 * Always use this instead of raw `JSON.stringify(tx)` in Redis/KV/cookie
 * stores because `Redacted.toJSON()` serializes `codeVerifier` as `"<redacted>"`.
 */
export const encodeTransaction = (tx: OAuthTransaction): string => {
  const parts: Array<string> = [`"state":${JSON.stringify(String(tx.state))}`];
  if (tx.codeVerifier !== undefined) {
    parts.push(`"codeVerifier":${JSON.stringify(String(Redacted.value(tx.codeVerifier)))}`);
  }
  if (tx.redirectUri !== undefined) {
    parts.push(`"redirectUri":${JSON.stringify(String(tx.redirectUri))}`);
  }
  if (tx.issuer !== undefined) {
    parts.push(`"issuer":${JSON.stringify(String(tx.issuer))}`);
  }
  if (tx.tokenEndpoint !== undefined) {
    parts.push(`"tokenEndpoint":${JSON.stringify(String(tx.tokenEndpoint))}`);
  }
  if (tx.scopes !== undefined) {
    parts.push(`"scopes":[${tx.scopes.map((s) => JSON.stringify(String(s))).join(",")}]`);
  }
  parts.push(`"createdAt":${Number.isFinite(tx.createdAt) ? tx.createdAt : 0}`);
  return `{${parts.join(",")}}`;
};

/** Parse and rehydrate a JSON transaction string (re-wrapping `codeVerifier` in `Redacted`). */
export const decodeTransaction = (json: string): Effect.Effect<OAuthTransaction, InvalidInput> =>
  Effect.try({
    try: (): unknown => JSON.parse(json),
    catch: () =>
      new InvalidInput({
        member: "transaction",
        message: "Serialized OAuthTransaction is not valid JSON",
      }),
  }).pipe(
    Effect.flatMap((raw) => {
      if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
        return Effect.fail(
          new InvalidInput({
            member: "transaction",
            message: "Serialized OAuthTransaction must be a JSON object",
          }),
        );
      }
      const rec = raw as Record<string, unknown>;
      if (typeof rec.state !== "string" || rec.state.length === 0) {
        return Effect.fail(
          new InvalidInput({
            member: "state",
            message: "Serialized OAuthTransaction is missing a non-empty `state`",
          }),
        );
      }
      if (typeof rec.createdAt !== "number" || !Number.isFinite(rec.createdAt)) {
        return Effect.fail(
          new InvalidInput({
            member: "createdAt",
            message: "Serialized OAuthTransaction is missing a finite `createdAt` timestamp",
          }),
        );
      }
      const codeVerifier =
        typeof rec.codeVerifier === "string" && rec.codeVerifier.length > 0
          ? Redacted.make(rec.codeVerifier)
          : undefined;
      const redirectUri = typeof rec.redirectUri === "string" ? rec.redirectUri : undefined;
      const issuer = typeof rec.issuer === "string" ? rec.issuer : undefined;
      const tokenEndpoint = typeof rec.tokenEndpoint === "string" ? rec.tokenEndpoint : undefined;
      const scopes = Array.isArray(rec.scopes)
        ? rec.scopes.filter((s): s is string => typeof s === "string")
        : undefined;
      return Effect.succeed({
        state: rec.state,
        ...(codeVerifier !== undefined ? { codeVerifier } : {}),
        ...(redirectUri !== undefined ? { redirectUri } : {}),
        ...(issuer !== undefined ? { issuer } : {}),
        ...(tokenEndpoint !== undefined ? { tokenEndpoint } : {}),
        ...(scopes !== undefined ? { scopes } : {}),
        createdAt: rec.createdAt,
      });
    }),
  );

/** Minimal two-method store contract for {@link OAuthTransactionStore}. */
export interface OAuthTransactionStoreService {
  /** Persist a new transaction keyed by its CSRF `state`. */
  readonly set: (
    state: string,
    tx: OAuthTransaction,
  ) => Effect.Effect<void, OAuthTransactionStoreError>;
  /** Atomically read and remove the transaction for `state`, or return `Option.none()`. */
  readonly take: (
    state: string,
  ) => Effect.Effect<Option.Option<OAuthTransaction>, OAuthTransactionStoreError>;
}

/** Context service tag for persisting in-flight OAuth 2.0 login transactions. */
export class OAuthTransactionStore
  extends /*@__PURE__*/ Context.Service<OAuthTransactionStore, OAuthTransactionStoreService>()(
    "@distilled.cloud/oauth/OAuthTransactionStore",
  ) {}

/** Default transaction lifetime before `callback()` rejects it with `UnknownState` (10 minutes). */
export const DEFAULT_TRANSACTION_TTL_MS = 10 * 60 * 1000;

/** Default maximum number of pending transactions kept in {@link memoryTransactionStore}. */
const DEFAULT_MAX_TRANSACTIONS = 10_000;

/**
 * In-memory {@link OAuthTransactionStore} layer for CLIs and tests.
 *
 * The backing `Map` is allocated once per `memoryTransactionStore()` call so
 * separate `Effect.provide(Live)` executions (e.g. login then callback) share
 * state. Expired entries are evicted in insertion order and bounded by
 * `maxEntries` (default 10,000).
 */
export const memoryTransactionStore = (options?: {
  readonly ttlMs?: number;
  readonly maxEntries?: number;
}): Layer.Layer<OAuthTransactionStore> => {
  const ttlMs =
    options?.ttlMs !== undefined && Number.isFinite(options.ttlMs) && options.ttlMs > 0
      ? options.ttlMs
      : DEFAULT_TRANSACTION_TTL_MS;
  const maxEntries =
    options?.maxEntries !== undefined &&
    Number.isInteger(options.maxEntries) &&
    options.maxEntries > 0
      ? options.maxEntries
      : DEFAULT_MAX_TRANSACTIONS;
  const store = new Map<string, OAuthTransaction>();
  return Layer.succeed(OAuthTransactionStore, {
    set: (state, tx) =>
      Effect.map(Clock.currentTimeMillis, (now) => {
        // Map preserves insertion order; stop at the first non-expired entry.
        for (const [k, v] of store) {
          if (now - v.createdAt > ttlMs) store.delete(k);
          else break;
        }
        if (store.has(state)) store.delete(state);
        while (store.size >= maxEntries) {
          const oldest = store.keys().next().value;
          if (oldest === undefined) break;
          store.delete(oldest);
        }
        store.set(state, tx);
      }),
    take: (state) =>
      Effect.map(Clock.currentTimeMillis, (now) => {
        const tx = store.get(state);
        if (tx === undefined) return Option.none();
        store.delete(state);
        return now - tx.createdAt > ttlMs ? Option.none() : Option.some(tx);
      }),
  });
};
