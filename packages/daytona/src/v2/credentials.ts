/**
 * Daytona credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token, apiBaseUrl, toolboxBaseUrl,
 * sandboxId?, region? }` per request; the protocol sends
 * `Authorization: Bearer <token>` from it. The token is any credential the
 * Daytona v2 API takes as a bearer: a project or organization API key, a
 * platform token, a signed-in user's token, or a sandbox access token
 * (`Sandboxes.mintSandboxAccessToken`).
 *
 * Daytona serves two APIs:
 *
 *   * the v2 API at `apiBaseUrl` (`https://api.daytona.com`);
 *   * each sandbox's toolbox (processes, files, git, computer use, ...) at
 *     `toolboxBaseUrl` followed by the sandbox id. Every toolbox operation
 *     takes an optional `sandboxId`; without one it acts on the
 *     credentials' `sandboxId` (or {@link withSandbox}'s). A toolbox
 *     URL may name the sandbox itself with a `{sandboxId}` (or
 *     `{sandbox_id}`) placeholder in its path, the form Daytona's own SDKs
 *     take.
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}) and fails there with `ConfigError`; no call fails for a
 * malformed value. A toolbox call with no sandbox configured fails with
 * `ConfigError`, the one value only some operations need; a call's own
 * malformed `sandboxId` fails with `InvalidInput`. The JWT layers
 * exchange the sign-in token for a platform token at run time; that request
 * fails the call with {@link TokenRequestFailed}.
 *
 * The environment variables are the ones Daytona's v2 SDKs read:
 * `DAYTONA_API_KEY`, `DAYTONA_JWT_TOKEN` + `DAYTONA_PROJECT_ID`, and
 * `DAYTONA_V2_API_URL` (`DAYTONA_API_URL` belongs to the v0 API).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkLabel } from "@distilled.cloud/core/protocol-http";
import { reveal } from "@distilled.cloud/core/redacted";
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
import { TokenRequestFailed } from "./errors.ts";

/** Daytona Cloud's v2 API. */
export const DEFAULT_API_BASE_URL = "https://api.daytona.com";

/** Daytona Cloud's toolbox proxy; the sandbox id follows it. */
export const DEFAULT_TOOLBOX_BASE_URL = "https://api.daytona.com/toolbox";

export interface Config {
  /** The bearer credential every request carries. */
  readonly token: Redacted.Redacted<string>;
  /** The v2 API root, no trailing slash. */
  readonly apiBaseUrl: string;
  /**
   * The toolbox root, no trailing slash: the sandbox id is appended, or
   * substituted for a `{sandboxId}` / `{sandbox_id}` placeholder in its path.
   */
  readonly toolboxBaseUrl: string;
  /** The sandbox the toolbox services act on. */
  readonly sandboxId?: string;
  /**
   * The region sent as `x-daytona-region` by the operations that take one
   * (the sandbox creates and the sandbox search) when the call sets none.
   */
  readonly region?: string;
  /**
   * `token` is a sandbox access token (`Sandboxes.mintSandboxAccessToken`),
   * set by {@link withSandbox} with a `sandboxToken` and by `withSandboxToken`
   * when it minted one. Only such a token travels in a URL
   * (`Pty.connect`'s `?daytona_token=`).
   */
  readonly isSandboxToken?: boolean;
}

/**
 * The sandbox the current toolbox call names with its own `sandboxId`, set
 * by the protocol while it resolves the call's credentials. A sandbox scope
 * ({@link withSandbox}, `withSandboxToken`) for another sandbox steps
 * aside: its proxy URL and token belong to its own sandbox.
 */
export const CallSandbox = /*@__PURE__*/ Context.Reference<string | undefined>(
  "DaytonaV2CallSandbox",
  { defaultValue: () => undefined },
);

/** Whether the current call names a sandbox other than `sandboxId`. */
export const callTargetsOther = (sandboxId: string): Effect.Effect<boolean> =>
  Effect.map(Effect.context<never>(), (context) => {
    const call = Context.get(context, CallSandbox);
    return call !== undefined && call !== sandboxId;
  });

/**
 * Resolves the current credentials on every request. A layer checks its
 * configuration when it is built, so the effect fails only when the token
 * exchange the JWT layers make at run time fails.
 */
export class Credentials
  extends /*@__PURE__*/ Context.Service<
    Credentials,
    Effect.Effect<Checked<Config>, TokenRequestFailed>
  >()("DaytonaV2Credentials") {}

/**
 * The v2 API root of the operations that send no credentials. Default
 * {@link DEFAULT_API_BASE_URL}; `fromApiKey`, `fromJwt` and
 * `CredentialsFromEnv` set it to their checked `apiBaseUrl`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "DaytonaV2ApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

// ============================================================================
// Checks
// ============================================================================

const SANDBOX_ID_PLACEHOLDERS = ["{sandboxId}", "{sandbox_id}"] as const;

/**
 * The toolbox root for `sandboxId`: the placeholder substituted, or the id
 * appended, as Daytona's SDKs scope a `toolbox_proxy_url` (`Sandbox.ts`
 * `scopedToolboxUrl`). A URL is never taken as already naming the sandbox,
 * so a sandbox called `toolbox` gets `.../toolbox/toolbox`.
 */
export const resolveToolboxBaseUrl = (toolboxBaseUrl: string, sandboxId: string): string => {
  const encoded = encodeURIComponent(sandboxId.toWellFormed());
  if (SANDBOX_ID_PLACEHOLDERS.some((p) => toolboxBaseUrl.includes(p))) {
    return SANDBOX_ID_PLACEHOLDERS.reduce((url, p) => url.split(p).join(encoded), toolboxBaseUrl);
  }
  return `${toolboxBaseUrl}/${encoded}`;
};

const invalid = (message: string) => Effect.fail(new ConfigError({ message }));

/**
 * An http(s) URL with a host and no query or fragment, as a base URL: the
 * trailing `/` removed, any path kept. `{...}` placeholders may appear in the
 * path only, and only when `placeholders` allows them.
 */
const baseUrl = (
  name: string,
  value: string,
  placeholders: boolean,
): Effect.Effect<string, ConfigError> => {
  const trimmed = value.trim();
  const schemeEnd = trimmed.indexOf("://");
  const rest = schemeEnd >= 0 ? trimmed.slice(schemeEnd + 3) : trimmed;
  const authorityEnd = rest.search(/[/?#]/);
  const authority = authorityEnd >= 0 ? rest.slice(0, authorityEnd) : rest;
  const afterAuthority = authorityEnd >= 0 ? rest.slice(authorityEnd) : "";
  if (/[?#]/.test(afterAuthority)) {
    return invalid(`${name} must not have a query or fragment: ${trimmed}`);
  }
  if (/[{}]/.test(authority) || /[{}]/.test(trimmed.slice(0, Math.max(schemeEnd, 0)))) {
    return invalid(`${name} may hold a {sandboxId} placeholder in its path only: ${trimmed}`);
  }
  if (!placeholders && /[{}]/.test(afterAuthority)) {
    return invalid(`${name} must not hold a placeholder: ${trimmed}`);
  }
  // Parse with the placeholders masked: WHATWG `URL` would encode the braces.
  const masked = trimmed.replace(/\{[^{}/]*\}/g, "placeholder");
  if (/[{}]/.test(masked)) {
    return invalid(`${name} has an unbalanced placeholder: ${trimmed}`);
  }
  if (!URL.canParse(masked)) return invalid(`${name} is not a URL: ${trimmed}`);
  const url = new URL(masked);
  if ((url.protocol !== "https:" && url.protocol !== "http:") || url.hostname === "") {
    return invalid(`${name} must be an http(s) URL with a host: ${trimmed}`);
  }
  return Effect.succeed(trimmed.replace(/\/+$/, ""));
};

const checkToken = (
  name: string,
  token: Redacted.Redacted<string>,
): Effect.Effect<Redacted.Redacted<string>, ConfigError> =>
  Redacted.value(token).trim() === "" ? invalid(`Daytona ${name} is empty`) : Effect.succeed(token);

/** Whether `value` holds a C0 control character or DEL. */
const hasControl = (value: string): boolean =>
  Array.from(value).some((c) => c.charCodeAt(0) < 0x20 || c.charCodeAt(0) === 0x7f);

/**
 * A sandbox id goes into the toolbox URL's path as one segment: not blank,
 * no `/`, `?`, `#` or control character, and none of what core's
 * `checkLabel` refuses (`.`, `..`, a lone UTF-16 surrogate).
 */
const checkSandboxId = (sandboxId: string | undefined): Effect.Effect<void, ConfigError> => {
  if (sandboxId === undefined) return Effect.void;
  const message = `Daytona sandboxId must be one non-empty path segment, got ${JSON.stringify(String(sandboxId))}`;
  return sandboxId.trim() === "" || /[/?#]/.test(sandboxId) || hasControl(sandboxId)
    ? invalid(message)
    : checkLabel("sandboxId", sandboxId).pipe(Effect.mapError(() => new ConfigError({ message })));
};

/** A region goes into the `x-daytona-region` header. */
const checkRegion = (region: string | undefined): Effect.Effect<void, ConfigError> =>
  region === undefined || /^[\x21-\x7e]+$/.test(region)
    ? Effect.void
    : invalid(
        `Daytona region must be a non-empty header value, got ${JSON.stringify(String(region))}`,
      );

/**
 * Check `config`: fails with `ConfigError` for an empty token, an API or
 * toolbox URL that is not an http(s) URL (or holds a placeholder outside the
 * toolbox URL's path), a sandbox id that is not one path segment, or a
 * region that cannot be a header value. Base URLs lose their trailing `/`.
 * For a `Credentials` layer of your own, for example one that rotates keys.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> =>
  Effect.gen(function* () {
    const token = yield* checkToken("token", config.token);
    const apiBaseUrl = yield* baseUrl("Daytona apiBaseUrl", config.apiBaseUrl, false);
    const toolboxBaseUrl = yield* baseUrl("Daytona toolboxBaseUrl", config.toolboxBaseUrl, true);
    yield* checkSandboxId(config.sandboxId);
    yield* checkRegion(config.region);
    const checked: Config = {
      token,
      apiBaseUrl,
      toolboxBaseUrl,
      ...(config.sandboxId !== undefined ? { sandboxId: config.sandboxId } : {}),
      ...(config.region !== undefined ? { region: config.region } : {}),
      ...(config.isSandboxToken !== undefined ? { isSandboxToken: config.isSandboxToken } : {}),
    };
    // The one place that says a Config is checked.
    return checked as Checked<Config>;
  });

/** Where the requests go, as every layer takes it. */
export interface Endpoints {
  /** The v2 API root. Default {@link DEFAULT_API_BASE_URL}. */
  readonly apiBaseUrl?: string;
  /** The toolbox root. Default `<apiBaseUrl>/toolbox`. */
  readonly toolboxBaseUrl?: string;
  /** The sandbox the toolbox services act on. */
  readonly sandboxId?: string;
  /** The default `x-daytona-region` of the sandbox creates and search. */
  readonly region?: string;
}

const layerOf = (
  endpoints: Endpoints,
  credentials: Effect.Effect<Checked<Config>, TokenRequestFailed>,
): Effect.Effect<Layer.Layer<Credentials>, ConfigError> =>
  Effect.map(
    baseUrl("Daytona apiBaseUrl", endpoints.apiBaseUrl ?? DEFAULT_API_BASE_URL, false),
    (apiBaseUrl) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, credentials),
        Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
      ),
  );

const configOf = (token: Redacted.Redacted<string>, endpoints: Endpoints): Config => {
  const apiBaseUrl = endpoints.apiBaseUrl ?? DEFAULT_API_BASE_URL;
  return {
    token,
    apiBaseUrl,
    toolboxBaseUrl: endpoints.toolboxBaseUrl ?? `${apiBaseUrl.trim().replace(/\/+$/, "")}/toolbox`,
    ...(endpoints.sandboxId !== undefined ? { sandboxId: endpoints.sandboxId } : {}),
    ...(endpoints.region !== undefined ? { region: endpoints.region } : {}),
  };
};

// ============================================================================
// Bearer credential
// ============================================================================

export interface ApiKeyConfig extends Endpoints {
  /**
   * A project or organization API key, a platform token, or a sandbox
   * access token: any bearer credential the API takes.
   */
  readonly apiKey: Redacted.Redacted<string>;
}

/** A layer from a bearer credential, checked when the layer is built. */
export const fromApiKey = (config: ApiKeyConfig): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.flatMap(check(configOf(config.apiKey, config)), (checked) =>
      layerOf(config, Effect.succeed(checked)),
    ),
  );

/** Alias of {@link fromApiKey}. */
export const credentials = fromApiKey;

// ============================================================================
// JWT token exchange
// ============================================================================

export interface JwtConfig extends Endpoints {
  /** A signed-in user's token (OIDC JWT), exchanged for a platform token. */
  readonly jwtToken: Redacted.Redacted<string>;
  /**
   * The project the platform token is scoped to. The exchange asks for the
   * `daytona:api` audience, the only one the API operations accept.
   */
  readonly projectId: string;
}

const TOKEN_EXCHANGE_GRANT_TYPE = "urn:ietf:params:oauth:grant-type:token-exchange";
const JWT_TOKEN_TYPE = "urn:ietf:params:oauth:token-type:jwt";

/** Exchange again this long before the platform token expires. */
const TOKEN_REFRESH_WINDOW_MS = 30_000;

/**
 * How long a platform token is reused: until 30 seconds before
 * `expires_in`, but at least half its lifetime, so a short-lived token is
 * not exchanged on every call.
 */
const reuseFor = (expiresInSeconds: number): number => {
  const lifetimeMs = expiresInSeconds * 1000;
  return Math.max(lifetimeMs - TOKEN_REFRESH_WINDOW_MS, lifetimeMs / 2);
};

/**
 * Builds the JWT token-exchange cache. The configuration is checked here,
 * once. The returned effect calls `Auth.exchangeToken`
 * (`POST <apiBaseUrl>/auth/token`) through the captured `HttpClient` on first
 * use, reuses the platform token until shortly
 * before it expires, and concurrent resolutions of a cold or stale token
 * share one exchange (core `refreshing`). A failed exchange fails the
 * returned effect with {@link TokenRequestFailed} and is not cached.
 */
export const makeJwtCredentials = (
  config: JwtConfig,
): Effect.Effect<
  Effect.Effect<Checked<Config>, TokenRequestFailed>,
  ConfigError,
  HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    // The sign-in token stands in for the platform token while checking.
    const base = yield* check(configOf(config.jwtToken, config));
    if (config.projectId.trim() === "") {
      return yield* new ConfigError({ message: "Daytona JWT credentials need a projectId" });
    }
    const url = `${base.apiBaseUrl}/auth/token`;
    const mint = Effect.suspend(() => {
      const failed = (reason: string, status?: number) =>
        new TokenRequestFailed({
          message: `Daytona token exchange at ${url} failed: ${reason}`,
          ...(status !== undefined ? { status } : {}),
        });
      return loadModule(() => import("./token-operation.ts")).pipe(
        Effect.flatMap(({ exchangeToken }) =>
          exchangeToken({
            grant_type: TOKEN_EXCHANGE_GRANT_TYPE,
            // `subject_token` must match the bearer token on the request.
            subject_token: config.jwtToken,
            subject_token_type: JWT_TOKEN_TYPE,
            project_id: config.projectId,
            audience: "daytona:api",
          }).pipe(
            Effect.provide(lenient),
            Effect.provideService(Credentials, Effect.succeed(base)),
            Effect.provideService(HttpClient.HttpClient, client),
          ),
        ),
        Effect.mapError((cause) => failed(cause.message || cause._tag, responseStatusOf(cause))),
        Effect.flatMap((issued) => {
          const token = reveal(issued?.access_token);
          if (typeof token !== "string" || typeof issued.expires_in !== "number") {
            return Effect.fail(failed("the response has no access_token and expires_in"));
          }
          return Effect.succeed({
            // The exchanged token replaces the sign-in token; the rest was checked.
            config: { ...base, token: Redacted.make(token) },
            refreshAt: Date.now() + reuseFor(issued.expires_in),
          });
        }),
      );
    });
    return refreshing(mint, (cached) => cached.refreshAt, {
      onTimeout: (timeoutMs) =>
        new TokenRequestFailed({
          message: `Daytona token exchange timed out after ${timeoutMs / 1000} s`,
        }),
    }).pipe(Effect.map((cached) => cached.config));
  });

/**
 * A layer from a signed-in user's token, exchanged for a platform token
 * scoped to `projectId` on first use and again shortly before it expires.
 * The configuration is checked when the layer is built.
 */
export const fromJwt = (
  config: JwtConfig,
): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(
    Effect.flatMap(makeJwtCredentials(config), (credentials) => layerOf(config, credentials)),
  );

// ============================================================================
// Environment
// ============================================================================

/** A trimmed variable; blank counts as unset. */
const optionalString = (name: string) =>
  EffectConfig.option(EffectConfig.String(name)).pipe(
    EffectConfig.map((value: Option.Option<string>) =>
      Option.filter(
        Option.map(value, (v) => v.trim()),
        (v) => v !== "",
      ),
    ),
  );

/** A trimmed secret; blank counts as unset. */
const optionalSecret = (name: string) =>
  EffectConfig.option(EffectConfig.Redacted(name)).pipe(
    EffectConfig.map((value: Option.Option<Redacted.Redacted<string>>) =>
      Option.filter(
        Option.map(value, (v) => Redacted.make(Redacted.value(v).trim())),
        (v) => Redacted.value(v) !== "",
      ),
    ),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ optionalSecret("DAYTONA_API_KEY"),
  jwtToken: /*@__PURE__*/ optionalSecret("DAYTONA_JWT_TOKEN"),
  projectId: /*@__PURE__*/ optionalString("DAYTONA_PROJECT_ID"),
  apiBaseUrl: /*@__PURE__*/ optionalString("DAYTONA_V2_API_URL"),
  toolboxBaseUrl: /*@__PURE__*/ optionalString("DAYTONA_TOOLBOX_URL"),
  sandboxId: /*@__PURE__*/ optionalString("DAYTONA_SANDBOX_ID"),
  region: /*@__PURE__*/ optionalString("DAYTONA_REGION"),
});

/**
 * Reads `DAYTONA_API_KEY`, or `DAYTONA_JWT_TOKEN` with `DAYTONA_PROJECT_ID`,
 * and `DAYTONA_V2_API_URL`, `DAYTONA_TOOLBOX_URL`, `DAYTONA_SANDBOX_ID` and
 * `DAYTONA_REGION`, through `@distilled.cloud/core/config`, so a provided
 * `ConfigProvider` supplies them. Values are trimmed, and a blank one counts
 * as unset. They are read, and checked, once: when the layer is built. Both
 * credentials, a JWT without a project, or no credential fails the layer
 * with `ConfigError`. The JWT token cache belongs to the layer.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =
  /*@__PURE__*/ Layer.unwrap(
    /*@__PURE__*/ Effect.gen(function* () {
      const env = yield* envConfig.pipe(
        Effect.mapError(
          (cause) =>
            new ConfigError({ message: `Failed to read Daytona configuration: ${cause.message}` }),
        ),
      );
      const endpoints: Endpoints = {
        apiBaseUrl: Option.getOrUndefined(env.apiBaseUrl),
        toolboxBaseUrl: Option.getOrUndefined(env.toolboxBaseUrl),
        sandboxId: Option.getOrUndefined(env.sandboxId),
        region: Option.getOrUndefined(env.region),
      };
      const apiKey = Option.getOrUndefined(env.apiKey);
      const jwtToken = Option.getOrUndefined(env.jwtToken);
      if (apiKey !== undefined && jwtToken !== undefined) {
        return yield* new ConfigError({
          message: "DAYTONA_API_KEY and DAYTONA_JWT_TOKEN cannot both be set",
        });
      }
      if (apiKey !== undefined) {
        const checked = yield* check(configOf(apiKey, withoutUndefined(endpoints)));
        return yield* layerOf(endpoints, Effect.succeed(checked));
      }
      if (jwtToken !== undefined) {
        const projectId = Option.getOrUndefined(env.projectId);
        if (projectId === undefined) {
          return yield* new ConfigError({
            message: "DAYTONA_JWT_TOKEN requires DAYTONA_PROJECT_ID",
          });
        }
        const credentials = yield* makeJwtCredentials({
          jwtToken,
          projectId,
          ...withoutUndefined(endpoints),
        });
        return yield* layerOf(endpoints, credentials);
      }
      return yield* new ConfigError({
        message: "DAYTONA_API_KEY, or DAYTONA_JWT_TOKEN and DAYTONA_PROJECT_ID, is required",
      });
    }),
  );

/** `endpoints` without its unset members, so defaults apply. */
const withoutUndefined = (endpoints: Endpoints): Endpoints =>
  Object.fromEntries(Object.entries(endpoints).filter(([, v]) => v !== undefined)) as Endpoints;

// ============================================================================
// Sandbox scope
// ============================================================================

export interface SandboxScope {
  /** The sandbox the toolbox services act on. */
  readonly sandboxId: string;
  /**
   * The sandbox's toolbox URL (`toolbox_proxy_url` on the sandbox), in place
   * of the credentials' `toolboxBaseUrl`.
   */
  readonly toolboxProxyUrl?: string;
  /**
   * A sandbox access token (`Sandboxes.mintSandboxAccessToken`), sent in
   * place of the credentials' token.
   */
  readonly sandboxToken?: Redacted.Redacted<string>;
}

/**
 * Scope the `Credentials` below it to one sandbox: the toolbox services act
 * on `sandboxId`, through `toolboxProxyUrl` and with `sandboxToken` when
 * given. The scope is checked when the layer is built; every request
 * resolves the outer credentials (a JWT exchange stays theirs) and applies
 * it.
 *
 * @example
 * ```ts
 * Files.listFiles({ path: "/home" }).pipe(
 *   Effect.provide(
 *     Credentials.withSandbox({
 *       sandboxId: sandbox.id,
 *       toolboxProxyUrl: sandbox.toolbox_proxy_url,
 *       // A sandbox access token, e.g. `Sandboxes.mintSandboxAccessToken`'s.
 *       sandboxToken: Redacted.isRedacted(minted.access_token)
 *         ? minted.access_token
 *         : Redacted.make(minted.access_token),
 *     }),
 *   ),
 * );
 * ```
 */
export const withSandbox = (
  scope: SandboxScope,
): Layer.Layer<Credentials, ConfigError, Credentials> =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const outer = yield* Credentials;
      const checked = yield* checkSandboxScope(scope);
      return Effect.flatMap(callTargetsOther(checked.sandboxId), (other) =>
        other ? outer : Effect.map(outer, (config) => applySandboxScope(config, checked)),
      );
    }),
  );

/** A {@link SandboxScope} whose values {@link checkSandboxScope} checked. */
export interface CheckedSandboxScope {
  readonly sandboxId: string;
  readonly toolboxBaseUrl?: string;
  readonly token?: Redacted.Redacted<string>;
}

/**
 * Check `scope` as {@link withSandbox} does: the sandbox id is one path
 * segment, the toolbox URL an http(s) URL, the token non-empty. Fails with
 * `ConfigError`. For a sandbox-scoped `Credentials` layer of your own.
 */
export const checkSandboxScope = (
  scope: SandboxScope,
): Effect.Effect<CheckedSandboxScope, ConfigError> =>
  Effect.gen(function* () {
    yield* checkSandboxId(scope.sandboxId);
    const toolboxBaseUrl =
      scope.toolboxProxyUrl === undefined
        ? undefined
        : yield* baseUrl("Daytona toolboxProxyUrl", scope.toolboxProxyUrl, true);
    const token =
      scope.sandboxToken === undefined
        ? undefined
        : yield* checkToken("sandboxToken", scope.sandboxToken);
    return {
      sandboxId: scope.sandboxId,
      ...(toolboxBaseUrl !== undefined ? { toolboxBaseUrl } : {}),
      ...(token !== undefined ? { token } : {}),
    };
  });

/** `config` scoped to the checked sandbox: its id, toolbox URL and token when set. */
export const applySandboxScope = (
  config: Checked<Config>,
  scope: CheckedSandboxScope,
): Checked<Config> =>
  // Each value was checked: the outer ones by `check`, the scope's by `checkSandboxScope`.
  ({
    ...config,
    sandboxId: scope.sandboxId,
    ...(scope.toolboxBaseUrl !== undefined ? { toolboxBaseUrl: scope.toolboxBaseUrl } : {}),
    // A scope's token is a sandbox access token; without one the outer token's kind stays.
    ...(scope.token !== undefined ? { token: scope.token, isSandboxToken: true } : {}),
  }) as Checked<Config>;
