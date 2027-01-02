/**
 * OAuth 2.0 sign-in with the authorization code grant and PKCE, shared by
 * the SDKs' `OAuth` modules.
 *
 * An SDK calls {@link make} with its provider's endpoints and its own three
 * services, and exports what it returns:
 *
 * - `login`: creates `state` and a PKCE verifier, saves them in the
 *   `TransactionStore`, and returns the authorization URL.
 * - `callback`: reads `code` and `state` from the callback URL, takes the
 *   transaction back, and redeems the code for a {@link Token}.
 * - `token`: the current access token of a key in the `TokenStore`,
 *   refreshed and saved back when it expires.
 * - `revoke`: signs a key out: revokes its tokens at the provider and
 *   deletes them from the `TokenStore`.
 * - `clientCredentials`: a token for the app itself, with no user
 *   (RFC 6749 §4.4), cached until it expires.
 * - `deviceLogin` and `awaitDeviceLogin`: sign-in on a device without a
 *   browser (RFC 8628). The first returns a code and a URL to show the
 *   user; the second polls until the user approves on another device.
 *
 * The app owns the HTTP server, the redirect and both stores, so the same
 * calls serve a web server (confidential client, with a `ClientSecret`) and
 * an app on the user's machine (public client, with a loopback redirect and
 * no secret). RFC 6749 §4.1, RFC 7636, RFC 8252.
 */

import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { toBase64Url } from "./base64.ts";
import * as Category from "./category.ts";
import { Crypto, hex } from "./crypto.ts";
import * as Schema from "./schema-lite-typed.ts";
import { SdkError } from "./sdk-error.ts";
import { refreshing } from "./token-cache.ts";

/** The provider's authorization server. */
export interface Provider {
  /** Used in error messages, e.g. `"X"`. */
  readonly name: string;
  /**
   * The authorization server's issuer identifier. `callback` refuses a
   * redirect whose `iss` differs (RFC 9207), so a code from another server
   * never reaches this token endpoint.
   */
  readonly issuer?: string;
  /**
   * `true` when the server always sends `iss` on its redirect (its metadata
   * has `authorization_response_iss_parameter_supported`): `callback` then
   * also refuses a redirect without one.
   */
  readonly requireIss?: boolean;
  readonly authorizationEndpoint: string;
  readonly tokenEndpoint: string;
  /** RFC 7009. Without one, `revoke` only deletes the stored token. */
  readonly revocationEndpoint?: string;
  /**
   * How the token requests authenticate a confidential client: HTTP Basic
   * (`client_secret_basic`, the default) or `client_id` and `client_secret`
   * in the form body (`client_secret_post`).
   */
  readonly clientAuth?: "basic" | "body";
  /** Joins scopes in the authorization URL and splits them in token responses. Defaults to a space. */
  readonly scopeSeparator?: string;
  /** Where `clientCredentials` asks for a token. Defaults to `tokenEndpoint`. */
  readonly clientCredentialsEndpoint?: string;
  /** RFC 8628. `deviceLogin` fails with `SdkError` for a provider without one. */
  readonly deviceAuthorizationEndpoint?: string;
  /** `json` sends token, device and revoke requests as a JSON body. Defaults to a form body. */
  readonly requestBody?: "form" | "json";
  /**
   * Reads the error of a token response that is not shaped like RFC 6749 §5.2
   * (`{ error, error_description }`). A defined result fails the request,
   * even on a 2xx; `undefined` falls back to the RFC shape.
   */
  readonly readError?: (
    status: number,
    body: Readonly<Record<string, unknown>>,
  ) => { readonly code?: string; readonly message?: string } | undefined;
  /** Error codes besides `invalid_grant` that mean the code or refresh token is dead. */
  readonly invalidGrantCodes?: ReadonlyArray<string>;
  /** String fields of the token response to keep in `Token.extra`, e.g. Questrade's `api_server`. */
  readonly extraFields?: ReadonlyArray<string>;
  /**
   * Returns the part of a token response shaped like RFC 6749 §5.1, for a
   * provider that nests it or names a field differently (Slack's
   * `authed_user`). Defaults to the whole body.
   */
  readonly readToken?: (body: Readonly<Record<string, unknown>>) => Record<string, unknown>;
  /** The name of the client ID parameter in the URL and every request body. Defaults to `client_id`. */
  readonly clientIdParam?: string;
  /** `false` sends no PKCE challenge or verifier, for a provider that refuses PKCE. Defaults to `true`. */
  readonly pkce?: boolean;
  /** How the PKCE challenge encodes its SHA-256. Defaults to `base64url` (RFC 7636). */
  readonly codeChallengeEncoding?: "base64url" | "hex";
  /** Parameters every token request sends, e.g. Shopify's `expiring: "1"`. */
  readonly tokenParams?: Readonly<Record<string, string>>;
}

/** What `login` saves until the callback arrives. */
export interface Transaction {
  readonly state: string;
  readonly codeVerifier: Redacted.Redacted<string>;
  readonly clientId: string;
  readonly redirectUri: string;
  readonly scopes: ReadonlyArray<string>;
  /** SHA-256 of the `session` that `login` got, base64url. */
  readonly sessionHash?: string;
  /** `LoginOptions.tokenParams`, sent again with the code and on every refresh. */
  readonly tokenParams?: Readonly<Record<string, string>>;
  /** Epoch milliseconds. */
  readonly createdAt: number;
}

/** A user's tokens, as `callback` returns them and the `TokenStore` keeps them. */
export interface Token {
  readonly clientId: string;
  readonly accessToken: Redacted.Redacted<string>;
  readonly refreshToken?: Redacted.Redacted<string>;
  /** Epoch milliseconds; absent when the provider did not say. */
  readonly expiresAt?: number;
  readonly scopes: ReadonlyArray<string>;
  /** The token response's fields named in `Provider.extraFields`. A refresh keeps the old ones it doesn't resend. */
  readonly extra?: Readonly<Record<string, string>>;
  /** Parameters this token's refresh requests send again, from `LoginOptions.tokenParams`. */
  readonly tokenParams?: Readonly<Record<string, string>>;
}

/** The store failed to read or write. Store implementations fail with it. */
export class StoreError
  extends /*@__PURE__*/ Schema.TaggedError<StoreError>()("StoreError", {
    message: Schema.String,
    cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }) {}

/** The user refused access (`error=access_denied` on the callback). */
export class AccessDenied
  extends /*@__PURE__*/ Schema.TaggedError<AccessDenied>()("AccessDenied", {
    message: Schema.String,
  }).pipe(Category.withAuthError) {}

/** The callback carries another `error`, or no `code`. */
export class AuthorizationFailed
  extends /*@__PURE__*/ Schema.TaggedError<AuthorizationFailed>()("AuthorizationFailed", {
    message: Schema.String,
    error: /*@__PURE__*/ Schema.optional(Schema.String),
  }).pipe(Category.withBadRequestError) {}

/** The callback's `state` matches no transaction of this browser: unknown, expired, already used, or forged. */
export class UnknownState
  extends /*@__PURE__*/ Schema.TaggedError<UnknownState>()("UnknownState", {
    message: Schema.String,
  }).pipe(Category.withBadRequestError) {}

/** The redirect's `iss` is not this provider's issuer, or is missing where the provider always sends it (RFC 9207). */
export class IssuerMismatch
  extends /*@__PURE__*/ Schema.TaggedError<IssuerMismatch>()("IssuerMismatch", {
    message: Schema.String,
  }).pipe(Category.withBadRequestError) {}

/** The code or refresh token is invalid, expired, revoked or already used (`invalid_grant`). */
export class InvalidGrant
  extends /*@__PURE__*/ Schema.TaggedError<InvalidGrant>()("InvalidGrant", {
    message: Schema.String,
  }).pipe(Category.withAuthError) {}

/** The token endpoint refused the request or could not be reached. */
export class TokenRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<TokenRequestFailed>()("TokenRequestFailed", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
    code: /*@__PURE__*/ Schema.optional(Schema.String),
  }).pipe(Category.withAuthError) {}

/** The key has no token, or its refresh token no longer works: send the user to `login`. */
export class SignInRequired
  extends /*@__PURE__*/ Schema.TaggedError<SignInRequired>()("SignInRequired", {
    message: Schema.String,
  }).pipe(Category.withAuthError) {}

/** The user did not approve the device login in time (`expired_token`): start it again. */
export class DeviceCodeExpired
  extends /*@__PURE__*/ Schema.TaggedError<DeviceCodeExpired>()("DeviceCodeExpired", {
    message: Schema.String,
  }).pipe(Category.withAuthError) {}

/** What `deviceLogin` returns: show `userCode` and `verificationUri` to the user. */
export interface DeviceLogin {
  readonly clientId: string;
  readonly scopes: ReadonlyArray<string>;
  readonly deviceCode: Redacted.Redacted<string>;
  readonly userCode: string;
  readonly verificationUri: string;
  /** `verificationUri` with the code filled in, for a QR code or a link. */
  readonly verificationUriComplete?: string;
  /** Epoch milliseconds. */
  readonly expiresAt: number;
  /** Seconds between polls. */
  readonly interval: number;
  readonly tokenParams?: Readonly<Record<string, string>>;
}

export type DeviceLoginError = TokenRequestFailed | SdkError;
export type AwaitDeviceLoginError =
  | AccessDenied
  | DeviceCodeExpired
  | InvalidGrant
  | TokenRequestFailed;

export type LoginError = StoreError | SdkError;
export type CallbackError =
  | SdkError
  | AccessDenied
  | AuthorizationFailed
  | UnknownState
  | IssuerMismatch
  | InvalidGrant
  | TokenRequestFailed
  | StoreError;
export type TokenError = SignInRequired | TokenRequestFailed | StoreError;

export interface TransactionStoreShape {
  /** `ttl` is how long the callback is accepted: the store can drop the transaction after it. */
  readonly set: (
    state: string,
    transaction: Transaction,
    ttl: Duration.Duration,
  ) => Effect.Effect<void, StoreError>;
  /** Reads and deletes: a transaction works once. */
  readonly take: (state: string) => Effect.Effect<Option.Option<Transaction>, StoreError>;
}

export interface TokenStoreShape {
  readonly get: (key: string) => Effect.Effect<Option.Option<Token>, StoreError>;
  readonly set: (key: string, token: Token) => Effect.Effect<void, StoreError>;
  readonly delete: (key: string) => Effect.Effect<void, StoreError>;
}

/** How long after `login` the callback is accepted. `login` passes it to the store's `set`. */
export const TRANSACTION_TTL: Duration.Duration = /*@__PURE__*/ Duration.minutes(10);

const expired = (transaction: Transaction): boolean =>
  Date.now() - transaction.createdAt > Duration.toMillis(TRANSACTION_TTL);

/** A transaction store in memory, for an app where one process sees both halves. */
export const memoryTransactionStore = (): TransactionStoreShape => {
  const transactions = new Map<
    string,
    { readonly transaction: Transaction; readonly expiresAt: number }
  >();
  return {
    set: (state, transaction, ttl) =>
      Effect.sync(() => {
        const now = Date.now();
        for (const [key, old] of transactions) {
          if (old.expiresAt <= now) transactions.delete(key);
        }
        transactions.set(state, { transaction, expiresAt: now + Duration.toMillis(ttl) });
      }),
    take: (state) =>
      Effect.sync(() => {
        const entry = transactions.get(state);
        transactions.delete(state);
        return entry !== undefined && Date.now() < entry.expiresAt
          ? Option.some(entry.transaction)
          : Option.none();
      }),
  };
};

export interface LoginOptions {
  readonly clientId: string;
  /** Must match a callback URL registered with the provider, character for character. */
  readonly redirectUri: string;
  readonly scopes: ReadonlyArray<string>;
  /**
   * A secret only this user's browser holds: a random cookie value or the session ID.
   * `callback` requires the same value, so an attacker can't finish their own login in a
   * victim's browser (login CSRF, RFC 6749 §10.12). `null` only where no other person
   * can start the login: a CLI or desktop app.
   */
  readonly session: string | null;
  /** More query parameters for the authorization URL, e.g. Google's `access_type: "offline"`. */
  readonly extraParams?: Readonly<Record<string, string>>;
  /** Parameters the code exchange and every later refresh send, e.g. Whop's `company_id`. */
  readonly tokenParams?: Readonly<Record<string, string>>;
}

export interface CallbackOptions {
  /** The `session` of the browser that sent the callback. Required unless `login` got `null`. */
  readonly session?: string | undefined;
}

/** Refresh this long before the access token expires. */
const REFRESH_BEFORE_EXPIRY_MS = 60_000;

const randomToken = (bytes: number): string =>
  toBase64Url(crypto.getRandomValues(new Uint8Array(bytes)));

const fresh = (token: Token): boolean =>
  token.expiresAt === undefined || Date.now() < token.expiresAt - REFRESH_BEFORE_EXPIRY_MS;

const sameSecret = (
  a: Redacted.Redacted<string> | undefined,
  b: Redacted.Redacted<string> | undefined,
) => a !== undefined && b !== undefined && Redacted.value(a) === Redacted.value(b);

const queryOf = (url: string): URLSearchParams => {
  const start = url.indexOf("?");
  if (start === -1) return new URLSearchParams();
  const end = url.indexOf("#", start);
  return new URLSearchParams(url.slice(start + 1, end === -1 ? undefined : end));
};

const field = (body: Record<string, unknown>, name: string): string | undefined =>
  typeof body[name] === "string" ? (body[name] as string) : undefined;

/**
 * The OAuth calls for one provider. `TransactionStore` and `TokenStore` are
 * the SDK's own services; `ClientSecret` is optional: without it the token
 * requests send only `client_id`, as a public client does.
 */
export const make = <TS, KS, CS>(
  provider: Provider,
  services: {
    readonly TransactionStore: Context.Key<TS, TransactionStoreShape>;
    readonly TokenStore: Context.Key<KS, TokenStoreShape>;
    readonly ClientSecret: Context.Key<CS, Redacted.Redacted<string>>;
  },
) => {
  const separator = provider.scopeSeparator ?? " ";
  const clientIdParam = provider.clientIdParam ?? "client_id";
  const pkce = provider.pkce !== false;
  const failed = (message: string, status?: number, code?: string) =>
    new TokenRequestFailed({
      message: `${provider.name} token request failed: ${message}`,
      ...(status !== undefined ? { status } : {}),
      ...(code !== undefined ? { code } : {}),
    });

  const post = (
    endpoint: string,
    clientId: string,
    params: Record<string, string>,
    clientSecret?: Redacted.Redacted<string>,
  ): Effect.Effect<
    { readonly status: number; readonly body: Record<string, unknown> },
    InvalidGrant | TokenRequestFailed,
    HttpClient.HttpClient
  > =>
    Effect.gen(function* () {
      const client = yield* HttpClient.HttpClient;
      const secret =
        clientSecret !== undefined
          ? Option.some(clientSecret)
          : yield* Effect.serviceOption(services.ClientSecret);
      const secretValue = Option.getOrUndefined(secret);
      const basic = secretValue !== undefined && provider.clientAuth !== "body";
      const form: Record<string, string> =
        basic && clientSecret !== undefined ? params : { ...params, [clientIdParam]: clientId };
      if (secretValue !== undefined && !basic) form.client_secret = Redacted.value(secretValue);
      const request = HttpClientRequest.post(endpoint).pipe(
        HttpClientRequest.acceptJson,
        basic ? HttpClientRequest.basicAuth(clientId, secretValue) : (r) => r,
      );
      const withBody =
        provider.requestBody === "json"
          ? yield* HttpClientRequest.bodyJson(request, form).pipe(
              Effect.mapError(() => failed("the request body could not be encoded as JSON")),
            )
          : HttpClientRequest.bodyUrlParams(request, form);
      const response = yield* client
        .execute(withBody)
        .pipe(Effect.mapError((cause) => failed(cause.message)));
      const json = yield* response.json.pipe(
        Effect.mapError(() => failed("the response is not JSON", response.status)),
      );
      const body: Record<string, unknown> =
        json !== null && typeof json === "object" ? (json as Record<string, unknown>) : {};
      const error = field(body, "error");
      const failure =
        provider.readError?.(response.status, body) ??
        (response.status < 200 || response.status >= 300 || error !== undefined
          ? { code: error, message: field(body, "error_description") }
          : undefined);
      if (failure !== undefined) {
        const code = failure.code;
        const message = failure.message ?? code ?? `HTTP ${response.status}`;
        return yield* code === "invalid_grant" ||
        (code !== undefined && provider.invalidGrantCodes?.includes(code) === true)
          ? new InvalidGrant({ message })
          : failed(message, response.status, code);
      }
      return { status: response.status, body };
    });

  const tokenRequest = (
    clientId: string,
    params: Record<string, string>,
    previous: {
      readonly scopes: ReadonlyArray<string>;
      readonly refreshToken?: Redacted.Redacted<string>;
      readonly extra?: Readonly<Record<string, string>>;
      readonly tokenParams?: Readonly<Record<string, string>>;
    },
    endpoint: string = provider.tokenEndpoint,
    clientSecret?: Redacted.Redacted<string>,
  ): Effect.Effect<Token, InvalidGrant | TokenRequestFailed, HttpClient.HttpClient> =>
    Effect.gen(function* () {
      const response = yield* post(
        endpoint,
        clientId,
        { ...provider.tokenParams, ...previous.tokenParams, ...params },
        clientSecret,
      );
      const body = provider.readToken?.(response.body) ?? response.body;
      const accessToken = field(body, "access_token");
      if (accessToken === undefined || accessToken === "") {
        return yield* failed("the response has no access_token", response.status);
      }
      const refreshToken = field(body, "refresh_token");
      const scope = field(body, "scope");
      const expiresIn = typeof body.expires_in === "number" ? body.expires_in : undefined;
      const next = refreshToken !== undefined ? Redacted.make(refreshToken) : previous.refreshToken;
      const extra: Record<string, string> = { ...previous.extra };
      for (const name of provider.extraFields ?? []) {
        const value = field(body, name) ?? field(response.body, name);
        if (value !== undefined) extra[name] = value;
      }
      return {
        clientId,
        accessToken: Redacted.make(accessToken),
        ...(next !== undefined ? { refreshToken: next } : {}),
        ...(expiresIn !== undefined ? { expiresAt: Date.now() + expiresIn * 1000 } : {}),
        scopes:
          scope !== undefined ? scope.split(separator).filter((s) => s !== "") : previous.scopes,
        ...(Object.keys(extra).length > 0 ? { extra } : {}),
        ...(previous.tokenParams !== undefined ? { tokenParams: previous.tokenParams } : {}),
      };
    });

  const sha256 = (
    value: string,
    what: string,
    encode: (bytes: Uint8Array) => string = toBase64Url,
  ): Effect.Effect<string, SdkError> =>
    Effect.flatMap(Crypto, (crypto) => crypto.sha256(value)).pipe(
      Effect.map(encode),
      Effect.mapError(() => new SdkError({ message: `SHA-256 of ${what} failed` })),
    );

  /** Creates `state` and the PKCE verifier, saves the transaction, and returns the URL to send the user to. */
  const login = (options: LoginOptions): Effect.Effect<string, LoginError, TS> =>
    Effect.gen(function* () {
      const store = yield* services.TransactionStore;
      const state = randomToken(16);
      const verifier = randomToken(32);
      const digest = yield* sha256(
        verifier,
        "the PKCE verifier",
        provider.codeChallengeEncoding === "hex" ? hex : toBase64Url,
      );
      const sessionHash =
        options.session === null ? undefined : yield* sha256(options.session, "the session");
      const transaction: Transaction = {
        state,
        codeVerifier: Redacted.make(verifier),
        clientId: options.clientId,
        redirectUri: options.redirectUri,
        scopes: options.scopes,
        ...(sessionHash !== undefined ? { sessionHash } : {}),
        ...(options.tokenParams !== undefined ? { tokenParams: options.tokenParams } : {}),
        createdAt: Date.now(),
      };
      yield* store.set(state, transaction, TRANSACTION_TTL);
      const query = new URLSearchParams({
        response_type: "code",
        [clientIdParam]: options.clientId,
        redirect_uri: options.redirectUri,
        scope: options.scopes.join(separator),
        state,
        ...(pkce ? { code_challenge: digest, code_challenge_method: "S256" } : {}),
        ...options.extraParams,
      });
      return `${provider.authorizationEndpoint}?${query.toString()}`;
    });

  /**
   * Redeems the callback URL (absolute, or the path and query an HTTP server
   * sees) for a token. The transaction is taken before anything else, so a
   * callback URL works once, and only for {@link TRANSACTION_TTL} after
   * `login`, in the browser whose `session` `login` got.
   */
  const callback = (
    url: string,
    options?: CallbackOptions,
  ): Effect.Effect<Token, CallbackError, TS | HttpClient.HttpClient> =>
    Effect.gen(function* () {
      const params = queryOf(url);
      const state = params.get("state");
      if (state === null) {
        return yield* new UnknownState({ message: "The callback URL has no state" });
      }
      const store = yield* services.TransactionStore;
      const transaction = yield* store.take(state);
      if (Option.isNone(transaction)) {
        return yield* new UnknownState({
          message: "The callback's state matches no login: it is unknown, expired or already used",
        });
      }
      const tx = transaction.value;
      if (expired(tx)) {
        return yield* new UnknownState({ message: "The login expired: start it again" });
      }
      const sessionHash =
        options?.session === undefined ? undefined : yield* sha256(options.session, "the session");
      if (sessionHash !== tx.sessionHash) {
        return yield* new UnknownState({
          message: "The callback comes from another browser session than the login",
        });
      }
      const iss = params.get("iss");
      if (
        iss === null
          ? provider.requireIss === true
          : provider.issuer !== undefined && iss !== provider.issuer
      ) {
        return yield* new IssuerMismatch({
          message:
            iss === null
              ? `The callback has no iss, and ${provider.name} always sends one`
              : `The callback comes from ${iss}, not ${provider.name} (${provider.issuer})`,
        });
      }
      const error = params.get("error");
      if (error !== null) {
        const message = params.get("error_description") ?? error;
        return yield* error === "access_denied"
          ? new AccessDenied({ message })
          : new AuthorizationFailed({ message, error });
      }
      const code = params.get("code");
      if (code === null || code === "") {
        return yield* new AuthorizationFailed({ message: "The callback URL has no code" });
      }
      return yield* tokenRequest(
        tx.clientId,
        {
          grant_type: "authorization_code",
          code,
          redirect_uri: tx.redirectUri,
          ...(pkce ? { code_verifier: Redacted.value(tx.codeVerifier) } : {}),
        },
        {
          scopes: tx.scopes,
          ...(tx.tokenParams !== undefined ? { tokenParams: tx.tokenParams } : {}),
        },
      );
    });

  /** Saves a token under `key`, for `token(key)` to read. */
  const saveToken = (key: string, token: Token): Effect.Effect<void, StoreError, KS> =>
    Effect.flatMap(services.TokenStore, (store) => store.set(key, token));

  /**
   * The current token of `key`. Calls on one returned effect share its cache
   * and one refresh at a time (core `refreshing`). A refresh token that
   * another request already used fails with `invalid_grant`; the store is
   * then read again, and the token that request saved is used.
   *
   * With `scope`, the token is for that one API (Entra ID's
   * `https://storage.azure.com/.default`): the refresh token of `key` is
   * traded for it, the stored token keeps its own access token, and only a
   * new refresh token is saved back.
   */
  const token = (
    key: string,
    options?: { readonly scope?: string },
  ): Effect.Effect<Token, TokenError, KS | HttpClient.HttpClient> => {
    const scope = options?.scope;
    const signIn = () =>
      new SignInRequired({
        message: `No usable ${provider.name} token for this key: sign in again`,
      });
    const mint = Effect.gen(function* () {
      const store = yield* services.TokenStore;
      const stored = yield* store.get(key);
      if (Option.isNone(stored)) return yield* signIn();
      const current = stored.value;
      if (scope === undefined && fresh(current)) return current;
      if (current.refreshToken === undefined) return yield* signIn();
      const refresh = (from: Token, refreshToken: Redacted.Redacted<string>) =>
        tokenRequest(
          from.clientId,
          {
            grant_type: "refresh_token",
            refresh_token: Redacted.value(refreshToken),
            ...(scope !== undefined ? { scope } : {}),
          },
          scope === undefined ? from : { ...from, scopes: [scope] },
        ).pipe(
          Effect.tap((next) =>
            store.set(
              key,
              scope === undefined
                ? next
                : { ...from, refreshToken: next.refreshToken ?? refreshToken },
            ),
          ),
        );
      return yield* refresh(current, current.refreshToken).pipe(
        Effect.catchTag("InvalidGrant", () =>
          Effect.flatMap(store.get(key), (latest) => {
            if (
              Option.isNone(latest) ||
              latest.value.refreshToken === undefined ||
              sameSecret(latest.value.refreshToken, current.refreshToken)
            ) {
              return Effect.fail(signIn());
            }
            if (scope === undefined) {
              return fresh(latest.value) ? Effect.succeed(latest.value) : Effect.fail(signIn());
            }
            return refresh(latest.value, latest.value.refreshToken).pipe(
              Effect.catchTag("InvalidGrant", () => Effect.fail(signIn())),
            );
          }),
        ),
      );
    });
    return refreshing(
      mint,
      (t) => (t.expiresAt === undefined ? Infinity : t.expiresAt - REFRESH_BEFORE_EXPIRY_MS),
      { onTimeout: (ms) => failed(`timed out after ${ms / 1000} s`) },
    );
  };

  /**
   * Signs `key` out: revokes its refresh token and its access token at the
   * provider, then deletes them from the `TokenStore`. A key with no token
   * succeeds. When the provider can't be reached the token stays in the
   * store, so the call can run again. A provider without a revocation
   * endpoint only deletes the stored token.
   */
  const revoke = (
    key: string,
  ): Effect.Effect<void, TokenRequestFailed | StoreError, KS | HttpClient.HttpClient> =>
    Effect.gen(function* () {
      const store = yield* services.TokenStore;
      const stored = yield* store.get(key);
      if (Option.isNone(stored)) return;
      const current = stored.value;
      const endpoint = provider.revocationEndpoint;
      if (endpoint === undefined) return yield* store.delete(key);
      const revokeOne = (token: Redacted.Redacted<string>, hint: string) =>
        post(endpoint, current.clientId, {
          token: Redacted.value(token),
          token_type_hint: hint,
        }).pipe(Effect.catchTag("InvalidGrant", () => Effect.void));
      if (current.refreshToken !== undefined) {
        yield* revokeOne(current.refreshToken, "refresh_token");
      }
      yield* revokeOne(current.accessToken, "access_token");
      yield* store.delete(key);
    });

  /**
   * A token for the app itself, with no user (the client credentials grant).
   * Calls on one returned effect share the token until it expires, and one
   * request at a time (core `refreshing`).
   */
  const clientCredentials = (options: {
    readonly clientId: string;
    readonly clientSecret: Redacted.Redacted<string>;
    readonly scopes?: ReadonlyArray<string>;
    /** More token request parameters, e.g. Auth0's `audience`. */
    readonly tokenParams?: Readonly<Record<string, string>>;
  }): Effect.Effect<Token, InvalidGrant | TokenRequestFailed, HttpClient.HttpClient> => {
    const scopes = options.scopes ?? [];
    const mint = tokenRequest(
      options.clientId,
      {
        grant_type: "client_credentials",
        ...(scopes.length > 0 ? { scope: scopes.join(separator) } : {}),
      },
      {
        scopes,
        ...(options.tokenParams !== undefined ? { tokenParams: options.tokenParams } : {}),
      },
      provider.clientCredentialsEndpoint ?? provider.tokenEndpoint,
      options.clientSecret,
    );
    return refreshing(
      mint,
      (t) => (t.expiresAt === undefined ? Infinity : t.expiresAt - REFRESH_BEFORE_EXPIRY_MS),
      { onTimeout: (ms) => failed(`timed out after ${ms / 1000} s`) },
    );
  };

  /**
   * Starts a sign-in on a device without a browser. Show the user
   * `userCode` and `verificationUri`, then call `awaitDeviceLogin`.
   */
  const deviceLogin = (options: {
    readonly clientId: string;
    readonly scopes: ReadonlyArray<string>;
    /** More device authorization parameters, e.g. Auth0's `audience`. */
    readonly extraParams?: Readonly<Record<string, string>>;
    /** Parameters every poll sends. */
    readonly tokenParams?: Readonly<Record<string, string>>;
  }): Effect.Effect<DeviceLogin, DeviceLoginError, HttpClient.HttpClient> =>
    Effect.gen(function* () {
      const endpoint = provider.deviceAuthorizationEndpoint;
      if (endpoint === undefined) {
        return yield* new SdkError({ message: `${provider.name} has no device login` });
      }
      const response = yield* post(endpoint, options.clientId, {
        scope: options.scopes.join(separator),
        ...options.extraParams,
      }).pipe(Effect.catchTag("InvalidGrant", (e) => Effect.fail(failed(e.message))));
      const body = response.body;
      const deviceCode = field(body, "device_code");
      const userCode = field(body, "user_code");
      const verificationUri = field(body, "verification_uri") ?? field(body, "verification_url");
      const expiresIn = typeof body.expires_in === "number" ? body.expires_in : undefined;
      if (
        deviceCode === undefined ||
        userCode === undefined ||
        verificationUri === undefined ||
        expiresIn === undefined
      ) {
        return yield* failed(
          "the device authorization response lacks device_code, user_code, verification_uri or expires_in",
          response.status,
        );
      }
      const complete = field(body, "verification_uri_complete");
      const now = yield* Clock.currentTimeMillis;
      return {
        clientId: options.clientId,
        scopes: options.scopes,
        deviceCode: Redacted.make(deviceCode),
        userCode,
        verificationUri,
        ...(complete !== undefined ? { verificationUriComplete: complete } : {}),
        expiresAt: now + expiresIn * 1000,
        interval: typeof body.interval === "number" ? body.interval : 5,
        ...(options.tokenParams !== undefined ? { tokenParams: options.tokenParams } : {}),
      };
    });

  /** Polls the token endpoint until the user approves the device login, refuses it, or it expires. */
  const awaitDeviceLogin = (
    device: DeviceLogin,
  ): Effect.Effect<Token, AwaitDeviceLoginError, HttpClient.HttpClient> => {
    const expiredLogin = () =>
      new DeviceCodeExpired({ message: "The device login expired: start it again" });
    const poll = (
      interval: number,
    ): Effect.Effect<Token, AwaitDeviceLoginError, HttpClient.HttpClient> =>
      Effect.gen(function* () {
        yield* Effect.sleep(Duration.seconds(interval));
        if ((yield* Clock.currentTimeMillis) >= device.expiresAt) return yield* expiredLogin();
        return yield* tokenRequest(
          device.clientId,
          {
            grant_type: "urn:ietf:params:oauth:grant-type:device_code",
            device_code: Redacted.value(device.deviceCode),
          },
          {
            scopes: device.scopes,
            ...(device.tokenParams !== undefined ? { tokenParams: device.tokenParams } : {}),
          },
        ).pipe(
          Effect.catchTag("TokenRequestFailed", (e) => {
            switch (e.code) {
              case "authorization_pending":
                return poll(interval);
              case "slow_down":
                return poll(interval + 5);
              case "access_denied":
                return Effect.fail(new AccessDenied({ message: e.message }));
              case "expired_token":
                return Effect.fail(expiredLogin());
              default:
                return Effect.fail(e);
            }
          }),
        );
      });
    return poll(device.interval);
  };

  return {
    login,
    callback,
    saveToken,
    token,
    revoke,
    clientCredentials,
    deviceLogin,
    awaitDeviceLogin,
  };
};
