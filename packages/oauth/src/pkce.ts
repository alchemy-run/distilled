/**
 * PKCE (RFC 7636) and OAuth 2.0 / 2.1 authorization URL helpers (including
 * RFC 9126 PAR redirect URLs).
 *
 * Pure local helpers: no network calls, no trace spans, no metrics. Hashing
 * goes through `@distilled.cloud/core/crypto` (`Crypto`) and base64url
 * encoding through `@distilled.cloud/core/base64`.
 */
import { toBase64Url } from "@distilled.cloud/core/base64";
import { Crypto, type CryptoError } from "@distilled.cloud/core/crypto";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import {
  AccessDenied,
  InvalidInput,
  InvalidRequest,
  InvalidScope,
  OAuthError,
  SdkError,
  UnauthorizedClient,
  type OAuthParseCallbackError,
  type OAuthProtocolError,
} from "./errors.ts";
import { hasUrlScheme, parseOAuthUrl } from "./url.ts";

/** A PKCE S256 verifier/challenge pair (RFC 7636). */
export interface PkceChallenge {
  /** High-entropy secret to store in the session and send at token exchange. */
  readonly codeVerifier: Redacted.Redacted<string>;
  /** `BASE64URL(SHA256(ASCII(codeVerifier)))`, sent on the authorization request. */
  readonly codeChallenge: string;
  readonly codeChallengeMethod: "S256";
}

/** Generate an opaque CSRF `state` token (default: 32 random bytes, base64url). */
export const generateState = (byteLength = 32): Effect.Effect<string, SdkError> =>
  Effect.try({
    try: () => {
      const bytes = new Uint8Array(byteLength);
      globalThis.crypto.getRandomValues(bytes);
      return toBase64Url(bytes);
    },
    catch: (cause) =>
      new SdkError({ message: `Cryptographic random generation failed: ${String(cause)}` }),
  });

/** Compute the RFC 7636 S256 `code_challenge` for an existing `code_verifier`. */
export const computeCodeChallenge = (
  codeVerifier: string | Redacted.Redacted<string>,
): Effect.Effect<string, CryptoError> =>
  Effect.gen(function* () {
    const crypto = yield* Crypto;
    const raw = Redacted.isRedacted(codeVerifier) ? Redacted.value(codeVerifier) : codeVerifier;
    const digest = yield* crypto.sha256(raw);
    return toBase64Url(digest);
  });

/** RFC 7636 §4.1 allowed `code_verifier` alphabet and length (43-128 unreserved chars). */
const PKCE_VERIFIER_RE = /^[A-Za-z0-9\-._~]{43,128}$/;

/** Reserved OAuth authorization request parameter names that `extraParams` may not override. */
const RESERVED_AUTH_PARAMS = new Set([
  "response_type",
  "client_id",
  "client_secret",
  "redirect_uri",
  "scope",
  "state",
  "code_challenge",
  "code_challenge_method",
  "request_uri",
  "resource",
  "audience",
]);

/**
 * Generate a PKCE S256 pair (RFC 7636 §4). `byteLength` must be between 32 and
 * 96 inclusive so the base64url verifier is strictly 43-128 characters.
 */
export const generatePkce = (
  byteLength = 32,
): Effect.Effect<PkceChallenge, InvalidInput | CryptoError | SdkError> =>
  Effect.gen(function* () {
    if (!Number.isInteger(byteLength) || byteLength < 32 || byteLength > 96) {
      return yield* new InvalidInput({
        member: "byteLength",
        message: "PKCE byteLength must be an integer between 32 and 96 (RFC 7636 §4.1)",
      });
    }
    const raw = yield* generateState(byteLength);
    const codeChallenge = yield* computeCodeChallenge(raw);
    return {
      codeVerifier: Redacted.make(raw),
      codeChallenge,
      codeChallengeMethod: "S256" as const,
    };
  });

/** Format a scope list or string into an RFC 6749 §3.3 space-delimited scope string. */
export const formatScopes = (
  scopes: ReadonlyArray<string> | string | undefined,
): string | undefined => {
  if (scopes === undefined) return undefined;
  const joined = typeof scopes === "string" ? scopes.trim() : scopes.join(" ").trim();
  return joined.length > 0 ? joined : undefined;
};

export interface AuthorizationParamsInput<Scope extends string = string> {
  /** Registered callback URI (required by OAuth 2.1 and most providers). */
  readonly redirectUri?: string;
  /** Scopes to request (array or space-delimited string). */
  readonly scopes?: ReadonlyArray<Scope> | string;
  /** CSRF state parameter. Generated automatically when omitted; pass `false` to omit. */
  readonly state?: string | false;
  /**
   * PKCE (RFC 7636, S256). Enabled by default per OAuth 2.1: generates a fresh
   * verifier and challenge. Pass an existing verifier to reuse one, or `false`
   * for legacy servers that reject `code_challenge`.
   */
  readonly pkce?: boolean | string | Redacted.Redacted<string>;
  /** OAuth response type. Defaults to `"code"`. */
  readonly responseType?: string;
  /** Additional provider-specific parameters (e.g. `prompt`, `access_type`, `audience`). */
  readonly extraParams?: Readonly<Record<string, string | undefined>>;
}

export interface CreateAuthorizationUrlInput<
  Scope extends string = string,
> extends AuthorizationParamsInput<Scope> {
  readonly authorizationEndpoint: string;
  readonly clientId: string;
}

export interface AuthorizationUrlResult {
  /** Ready-to-redirect authorization URL. */
  readonly url: string;
  /** The `redirect_uri` included in `url`, when present. */
  readonly redirectUri?: string;
  /** The `state` parameter included in `url` (absent only when `state: false`). */
  readonly state?: string;
  /** Secret PKCE verifier to pass to `exchangeCode` (present when PKCE is active). */
  readonly codeVerifier?: Redacted.Redacted<string>;
  /** The S256 `code_challenge` included in `url` (present when PKCE is active). */
  readonly codeChallenge?: string;
  readonly codeChallengeMethod?: "S256";
}

export interface PreparedAuthorizationParams {
  readonly params: ReadonlyArray<readonly [string, string]>;
  readonly state?: string;
  readonly codeVerifier?: Redacted.Redacted<string>;
  readonly codeChallenge?: string;
  readonly codeChallengeMethod?: "S256";
}

/**
 * Prepare OAuth 2.0 / 2.1 authorization request parameters (with PKCE and
 * `state`). Shared by {@link createAuthorizationUrl} and RFC 9126 PAR.
 */
export const prepareAuthorizationParams = <Scope extends string = string>(
  clientId: string,
  input: AuthorizationParamsInput<Scope>,
): Effect.Effect<PreparedAuthorizationParams, InvalidInput | CryptoError | SdkError> =>
  Effect.gen(function* () {
    if (clientId.length === 0) {
      return yield* new InvalidInput({ member: "clientId", message: "clientId must not be empty" });
    }
    if (input.redirectUri !== undefined) {
      const parsedRedirect = URL.parse(input.redirectUri);
      if (parsedRedirect === null) {
        return yield* new InvalidInput({
          member: "redirectUri",
          message: `redirectUri "${input.redirectUri}" is not a valid URL`,
        });
      }
      if (parsedRedirect.hash.length > 0) {
        return yield* new InvalidInput({
          member: "redirectUri",
          message: `redirectUri "${input.redirectUri}" must not contain a fragment (RFC 6749 §3.1.2)`,
        });
      }
    }

    const params: Array<readonly [string, string]> = [
      ["response_type", input.responseType ?? "code"],
      ["client_id", clientId],
    ];
    if (input.redirectUri !== undefined) params.push(["redirect_uri", input.redirectUri]);
    const scope = formatScopes(input.scopes);
    if (scope !== undefined) params.push(["scope", scope]);

    let state: string | undefined;
    if (input.state !== false) {
      if (typeof input.state === "string" && input.state.length === 0) {
        return yield* new InvalidInput({ member: "state", message: "state must not be empty" });
      }
      state = input.state ?? (yield* generateState());
      params.push(["state", state]);
    }

    let codeVerifier: Redacted.Redacted<string> | undefined;
    let codeChallenge: string | undefined;
    let codeChallengeMethod: "S256" | undefined;
    if (input.pkce !== false) {
      if (input.pkce === undefined || input.pkce === true) {
        const pkce = yield* generatePkce();
        codeVerifier = pkce.codeVerifier;
        codeChallenge = pkce.codeChallenge;
        codeChallengeMethod = pkce.codeChallengeMethod;
      } else {
        const rawVerifier = Redacted.isRedacted(input.pkce)
          ? Redacted.value(input.pkce)
          : input.pkce;
        if (!PKCE_VERIFIER_RE.test(rawVerifier)) {
          return yield* new InvalidInput({
            member: "pkce",
            message:
              "PKCE code_verifier must be 43-128 unreserved characters [A-Za-z0-9-._~] (RFC 7636 §4.1)",
          });
        }
        codeVerifier = Redacted.isRedacted(input.pkce) ? input.pkce : Redacted.make(input.pkce);
        codeChallenge = yield* computeCodeChallenge(codeVerifier);
        codeChallengeMethod = "S256";
      }
      params.push(
        ["code_challenge", codeChallenge],
        ["code_challenge_method", codeChallengeMethod],
      );
    }

    if (input.extraParams !== undefined) {
      for (const [key, value] of Object.entries(input.extraParams)) {
        if (value === undefined) continue;
        if (RESERVED_AUTH_PARAMS.has(key)) {
          return yield* new InvalidInput({
            member: "extraParams",
            message: `extraParams must not override reserved OAuth parameter "${key}"`,
          });
        }
        params.push([key, value]);
      }
    }

    return {
      params,
      ...(state !== undefined ? { state } : {}),
      ...(codeVerifier !== undefined ? { codeVerifier } : {}),
      ...(codeChallenge !== undefined ? { codeChallenge } : {}),
      ...(codeChallengeMethod !== undefined ? { codeChallengeMethod } : {}),
    };
  });

/**
 * Build an OAuth 2.0 / 2.1 authorization URL with `state` and PKCE (S256)
 * generated together by default.
 */
export const createAuthorizationUrl = <Scope extends string = string>(
  input: CreateAuthorizationUrlInput<Scope>,
): Effect.Effect<AuthorizationUrlResult, InvalidInput | CryptoError | SdkError> =>
  Effect.gen(function* () {
    const url = yield* parseOAuthUrl("authorizationEndpoint", input.authorizationEndpoint, {
      rfc: "RFC 6749 §3.1",
    });
    const prepared = yield* prepareAuthorizationParams(input.clientId, input);
    for (const [key, value] of prepared.params) url.searchParams.set(key, value);
    return {
      url: url.toString(),
      ...(input.redirectUri !== undefined ? { redirectUri: input.redirectUri } : {}),
      ...(prepared.state !== undefined ? { state: prepared.state } : {}),
      ...(prepared.codeVerifier !== undefined ? { codeVerifier: prepared.codeVerifier } : {}),
      ...(prepared.codeChallenge !== undefined ? { codeChallenge: prepared.codeChallenge } : {}),
      ...(prepared.codeChallengeMethod !== undefined
        ? { codeChallengeMethod: prepared.codeChallengeMethod }
        : {}),
    };
  });

/** Build the front-channel redirect URL for an RFC 9126 Pushed Authorization Request (`request_uri`). */
export const buildParAuthorizationUrl = (
  authorizationEndpoint: string,
  clientId: string,
  requestUri: string,
): Effect.Effect<string, InvalidInput> =>
  Effect.gen(function* () {
    const url = yield* parseOAuthUrl("authorizationEndpoint", authorizationEndpoint, {
      rfc: "RFC 6749 §3.1",
    });
    if (clientId.length === 0) {
      return yield* new InvalidInput({ member: "clientId", message: "clientId must not be empty" });
    }
    if (requestUri.length === 0) {
      return yield* new InvalidInput({
        member: "requestUri",
        message: "requestUri must not be empty",
      });
    }
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("request_uri", requestUri);
    return url.toString();
  });

export const constantTimeEqual = (a: string, b: string): boolean => {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  const len = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < len; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
};

/** RFC 6749 §4.1.2.1 front-channel authorization response error codes. */
const FRONT_CHANNEL_ERRORS = {
  invalid_request: InvalidRequest,
  unauthorized_client: UnauthorizedClient,
  access_denied: AccessDenied,
  invalid_scope: InvalidScope,
} as const;

/** Classify a front-channel authorization callback `?error=...` (RFC 6749 §4.1.2.1). */
export const classifyCallbackError = (
  error: string,
  errorDescription?: string,
  errorUri?: string,
): OAuthProtocolError => {
  const Cls = FRONT_CHANNEL_ERRORS[error as keyof typeof FRONT_CHANNEL_ERRORS] ?? OAuthError;
  return new Cls({
    error,
    ...(errorDescription !== undefined && errorDescription.length > 0 ? { errorDescription } : {}),
    ...(errorUri !== undefined && errorUri.length > 0 ? { errorUri } : {}),
    message: errorDescription && errorDescription.length > 0 ? errorDescription : error,
  });
};

export interface CallbackQueryParams {
  readonly code?: string;
  readonly state?: string;
  readonly iss?: string;
  readonly error?: string;
  readonly errorDescription?: string;
  readonly errorUri?: string;
}

const SINGLE_CALLBACK_KEYS = [
  "code",
  "state",
  "iss",
  "error",
  "error_description",
  "error_uri",
] as const;

/**
 * Extract single-valued OAuth callback parameters from a full URL, relative
 * path (`"/cb?..."`), or raw query string (`"code=..."` / `"?code=..."`),
 * rejecting duplicate protocol parameters per RFC 6749 §3.1.
 */
export const extractCallbackParams = (
  rawUrl: string,
): Effect.Effect<CallbackQueryParams, InvalidInput> => {
  let params: URLSearchParams;
  if (rawUrl.startsWith("/") || hasUrlScheme(rawUrl)) {
    const parsed = URL.parse(rawUrl, "http://localhost");
    if (parsed === null) {
      return Effect.fail(
        new InvalidInput({ member: "url", message: `OAuth callback url "${rawUrl}" is not valid` }),
      );
    }
    params = parsed.searchParams;
  } else {
    const query = (rawUrl.startsWith("?") ? rawUrl.slice(1) : rawUrl).split("#")[0] ?? "";
    if (!query.includes("=")) {
      return Effect.fail(
        new InvalidInput({
          member: "url",
          message: `OAuth callback url "${rawUrl}" has no query parameters`,
        }),
      );
    }
    params = new URLSearchParams(query);
  }

  for (const key of SINGLE_CALLBACK_KEYS) {
    if (params.getAll(key).length > 1) {
      return Effect.fail(
        new InvalidInput({
          member: key,
          message: `OAuth callback url contains duplicate "${key}" parameters (RFC 6749 §3.1)`,
        }),
      );
    }
  }

  const get = (k: string): string | undefined => {
    const v = params.get(k);
    return v !== null && v.length > 0 ? v : undefined;
  };
  return Effect.succeed({
    code: get("code"),
    state: get("state"),
    iss: get("iss"),
    error: get("error"),
    errorDescription: get("error_description"),
    errorUri: get("error_uri"),
  });
};

export interface ParseCallbackOptions {
  /** Expected CSRF `state` from `createAuthorizationUrl` or `login` (constant-time verified when given). */
  readonly expectedState?: string;
  /** Expected RFC 9207 `iss` issuer identifier. */
  readonly expectedIssuer?: string;
  /** Reject callbacks missing `?iss=` when an expected issuer is known (RFC 9207 §2.4). */
  readonly requireIssuer?: boolean;
}

export interface ParsedCallback {
  /** Authorization code extracted from the callback query string, wrapped in `Redacted`. */
  readonly code: Redacted.Redacted<string>;
  /** `state` parameter from the callback, when present. */
  readonly state?: string;
  /** RFC 9207 `iss` parameter from the callback, when present. */
  readonly iss?: string;
}

/**
 * Shared validation of parsed callback query parameters after state verification
 * (used by both {@link parseCallback} and `runCallback`).
 */
export const validateCallbackParams = (
  q: CallbackQueryParams,
  options: Pick<ParseCallbackOptions, "expectedIssuer" | "requireIssuer"> = {},
): Effect.Effect<ParsedCallback, OAuthParseCallbackError> => {
  if (q.error !== undefined) {
    return Effect.fail(classifyCallbackError(q.error, q.errorDescription, q.errorUri));
  }

  if (options.expectedIssuer !== undefined) {
    if (q.iss === undefined && options.requireIssuer === true) {
      return Effect.fail(
        new InvalidInput({
          member: "iss",
          message: `OAuth callback is missing required RFC 9207 \`iss\` parameter (expected "${options.expectedIssuer}")`,
        }),
      );
    }
    if (q.iss !== undefined && q.iss !== options.expectedIssuer) {
      return Effect.fail(
        new InvalidInput({
          member: "iss",
          message: `OAuth callback issuer "${q.iss}" does not match expectedIssuer "${options.expectedIssuer}" (RFC 9207)`,
        }),
      );
    }
  }

  if (q.code === undefined) {
    return Effect.fail(
      new InvalidInput({
        member: "code",
        message: "OAuth callback url is missing a non-empty `code` parameter",
      }),
    );
  }

  return Effect.succeed({
    code: Redacted.make(q.code),
    ...(q.state !== undefined ? { state: q.state } : {}),
    ...(q.iss !== undefined ? { iss: q.iss } : {}),
  });
};

/**
 * Parse and validate an OAuth 2.0 authorization callback URL without coupling
 * to any HTTP server or cookie library:
 * - Rejects duplicate protocol query parameters (RFC 6749 §3.1).
 * - Constant-time checks `expectedState` against `?state=...` when provided.
 * - Maps `?error=...` callbacks (RFC 6749 §4.1.2.1) to typed OAuth errors.
 * - Checks RFC 9207 `?iss=...` against `expectedIssuer` (and requires it when `requireIssuer: true`).
 * - Returns `{ code, state, iss }` with `code` wrapped in `Redacted`.
 */
export const parseCallback = (
  url: string,
  options: ParseCallbackOptions = {},
): Effect.Effect<ParsedCallback, OAuthParseCallbackError> =>
  Effect.gen(function* () {
    const q = yield* extractCallbackParams(url);

    // Check CSRF state before surfacing `?error=...` so forged state-less errors are rejected.
    if (options.expectedState !== undefined) {
      if (q.state === undefined || !constantTimeEqual(q.state, options.expectedState)) {
        return yield* new InvalidInput({
          member: "state",
          message: "OAuth callback state is missing or does not match expectedState",
        });
      }
    }

    return yield* validateCallbackParams(q, options);
  });
