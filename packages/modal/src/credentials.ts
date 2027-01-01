/**
 * Modal credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ tokenId, tokenSecret, apiBaseUrl }`
 * per request; the protocol sends them as `x-modal-token-id` /
 * `x-modal-token-secret` (the same headers the official JS/Go clients use).
 */

import { isThrottling, isTransientError, retryableKey } from "@distilled.cloud/core/category";
import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { GrpcTransport } from "@distilled.cloud/core/grpc-transport";
import * as CloudflareHttp2 from "@distilled.cloud/core/grpc-transport-cloudflare-http2";
import * as NodeHttp2 from "@distilled.cloud/core/grpc-transport-node-http2";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";

/**
 * Modal production control-plane URL.
 *
 * Override with `MODAL_SERVER_URL` (the spelling the official SDKs use) or
 * `MODAL_API_URL`.
 */
export const DEFAULT_API_BASE_URL = "https://api.modal.com";

export interface Config {
  readonly tokenId: Redacted.Redacted<string>;
  readonly tokenSecret: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  /**
   * Sent as `authorization: Bearer <token>` instead of the token pair. Set by
   * {@link withTaskCommandRouter} for a sandbox's task command router.
   */
  readonly bearerToken?: Redacted.Redacted<string>;
  /**
   * Sent as `x-modal-auth-token` with the token pair: the short-lived JWT
   * Modal's V2 sandbox RPCs and input plane need. Set by `withAuthToken`.
   */
  readonly authToken?: Redacted.Redacted<string>;
  /**
   * Call as the Modal container this code runs in: no token pair, client type
   * `CLIENT_TYPE_CONTAINER`. Modal identifies the caller by the socket it
   * calls on. Set by {@link fromContainer}.
   */
  readonly container?: boolean;
}

/**
 * `AuthTokenGet`, the call that fetches the short-lived token Modal wants in
 * `x-modal-auth-token`, failed and no unexpired token was cached. `cause` is
 * that call's own error. It is retryable when its cause is (a 503, a dropped
 * connection), so the operation's retry policy retries it.
 */
export class AuthTokenError
  extends /*@__PURE__*/ Data.TaggedError("ModalAuthTokenError")<{
    readonly message: string;
    readonly cause: unknown;
  }> {}

/** An {@link AuthTokenError} for `cause`, carrying its retryability. */
export const authTokenError = (cause: unknown): AuthTokenError => {
  const error = new AuthTokenError({
    message: `Could not get a Modal auth token: ${
      typeof cause === "object" && cause !== null && "message" in cause
        ? String((cause as { message: unknown }).message)
        : String(cause)
    }`,
    cause,
  });
  return isTransientError(cause)
    ? Object.assign(error, { [retryableKey]: { throttling: isThrottling(cause) } })
    : error;
};

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, AuthTokenError>>()(
    "ModalCredentials",
  ) {}

/** What resolving the credentials can fail with: declared on {@link Credentials}. */
export type CredentialsError = Effect.Error<(typeof Credentials)["Service"]>;

const envConfig = /*@__PURE__*/ EffectConfig.all({
  tokenId: /*@__PURE__*/ EffectConfig.Redacted("MODAL_TOKEN_ID"),
  tokenSecret: /*@__PURE__*/ EffectConfig.Redacted("MODAL_TOKEN_SECRET"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("MODAL_SERVER_URL").pipe(
    /*@__PURE__*/ EffectConfig.orElse(() =>
      EffectConfig.String("MODAL_API_URL").pipe(EffectConfig.withDefault(DEFAULT_API_BASE_URL)),
    ),
  ),
});

/**
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () =>
          new ConfigError({
            message: "MODAL_TOKEN_ID and MODAL_TOKEN_SECRET environment variables are required",
          }),
      ),
    ),
    (config) => credentials(config),
  ),
);

/**
 * The control-plane origin of the operations that send no credentials (the
 * token flow, `oIDCTokenExchange`, `cliCommandSuggest`). Default
 * {@link DEFAULT_API_BASE_URL}; `credentials`, `CredentialsFromEnv` and
 * `anonymous` set it to their `apiBaseUrl`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "ModalApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

const apiBaseUrlLayer = (apiBaseUrl: string) =>
  Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl));

/** Convenience layer from a token pair + optional base URL. */
export const credentials = (config: {
  readonly tokenId: Redacted.Redacted<string>;
  readonly tokenSecret: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(
      checkBaseUrl("Modal apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Layer.mergeAll(
          Layer.succeed(
            Credentials,
            Effect.succeed({
              tokenId: config.tokenId,
              tokenSecret: config.tokenSecret,
              apiBaseUrl,
            }),
          ),
          apiBaseUrlLayer(apiBaseUrl),
        ),
    ),
  );

/** Modal's API socket inside its containers, from `MODAL_SERVER_URL`. */
export const CONTAINER_SOCKET_PREFIX = "unix:";

/**
 * The path of the API socket Modal gives this container, or `undefined`
 * outside one. Modal sets `MODAL_SERVER_URL` to `unix:/run/modal.sock` in
 * every Function, Server and Sandbox container it starts with its client.
 */
export const containerSocket: Effect.Effect<string | undefined> = /*@__PURE__*/ EffectConfig.String(
  "MODAL_SERVER_URL",
).pipe(
  Effect.map((url) =>
    url.startsWith(CONTAINER_SOCKET_PREFIX) ? url.slice(CONTAINER_SOCKET_PREFIX.length) : undefined,
  ),
  Effect.orElseSucceed(() => undefined),
);

/**
 * Call Modal as the container this code runs in, as Modal's own client does
 * there: over the container's API socket (`MODAL_SERVER_URL`), with no token.
 * Modal authorizes each call as the container's App and environment, so no
 * credential is stored or passed in. Calls go over HTTP/2 with `node:http2`.
 *
 * Outside a Modal container it fails with `ConfigError`.
 *
 * @example
 * ```ts
 * const { functionId } = yield* Modal.getFunction({ appName: "inference", objectTag: "embed" }).pipe(
 *   Effect.provide(Modal.fromContainer),
 * );
 * ```
 */
export const fromContainer: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  Effect.gen(function* () {
    const path = yield* containerSocket;
    if (path === undefined) {
      return yield* new ConfigError({
        message: "Not in a Modal container: MODAL_SERVER_URL isn't a unix: socket",
      });
    }
    return Layer.mergeAll(
      Layer.succeed(
        Credentials,
        Effect.succeed({
          tokenId: Redacted.make(""),
          tokenSecret: Redacted.make(""),
          // Only the `:authority`; the socket carries the call.
          apiBaseUrl: "http://localhost",
          container: true,
        } satisfies Config),
      ),
      NodeHttp2.unixLayer(path),
    );
  }),
);

/**
 * The origin for the operations that send no credentials, for a program
 * with no token yet (the browser token flow, which is how `modal token new`
 * gets a token pair). Those operations need no layer at the default origin.
 *
 * @example
 * ```ts
 * const flow = yield* Modal.createTokenFlow({}).pipe(Effect.provide(Modal.anonymous(url)));
 * ```
 */
export const anonymous = (apiBaseUrl: string = DEFAULT_API_BASE_URL): Layer.Layer<never> =>
  apiBaseUrlLayer(apiBaseUrl);

/**
 * Run `effect` against a sandbox's task command router: the
 * `modal.task_command_router.TaskCommandRouter` operations (exec, stdio,
 * filesystem, snapshots, mounts) are served at a per-task URL with a JWT,
 * both returned by `sandboxGetCommandRouterAccess` /
 * `taskGetCommandRouterAccess`. The router speaks only HTTP/2, so `effect`
 * runs with one of core's HTTP/2 gRPC transports: `node:http2`, or on a
 * Cloudflare Worker, HTTP/2 over a `cloudflare:sockets` socket.
 *
 * A server-streaming router call returns a stream that follows its output as
 * it arrives (`taskExecStdioRead({ taskId, execId, offset: 0n, ... })`);
 * bound any call with core's `Deadline`.
 *
 * @example
 * ```ts
 * const access = yield* Modal.sandboxGetCommandRouterAccess({ sandboxId });
 * const exec = yield* Modal.taskExecStart({ taskId, execId, commandArgs: ["ls"] }).pipe(
 *   Modal.withTaskCommandRouter(access),
 * );
 * ```
 */
export const withTaskCommandRouter =
  (access: RouterAccess) =>
  <A, E, R>(
    effect: Effect.Effect<A, E, R>,
  ): Effect.Effect<A, E, Exclude<R, Credentials | HttpClient.HttpClient>> =>
    Effect.flatMap(Effect.serviceOption(Credentials), (outer) =>
      effect.pipe(
        Effect.provideService(GrpcTransport, routerTransport()),
        Effect.provide(FetchHttpClient.layer),
        Effect.provideService(Credentials, routerCredentials(outer, access)),
      ),
    ) as Effect.Effect<A, E, Exclude<R, Credentials | HttpClient.HttpClient>>;

/**
 * {@link withTaskCommandRouter} for a server-streaming router call's stream,
 * which emits each message as it arrives.
 *
 * @example
 * ```ts
 * const stdout = Modal.taskExecStdioRead({
 *   taskId,
 *   execId,
 *   offset: 0n,
 *   fileDescriptor: "TASK_EXEC_STDIO_FILE_DESCRIPTOR_STDOUT",
 * }).pipe(Modal.streamTaskCommandRouter(access));
 * ```
 */
export const streamTaskCommandRouter =
  (access: RouterAccess) =>
  <A, E, R>(
    stream: Stream.Stream<A, E, R>,
  ): Stream.Stream<A, E, Exclude<R, Credentials | HttpClient.HttpClient>> =>
    Stream.unwrap(
      Effect.map(Effect.serviceOption(Credentials), (outer) =>
        stream.pipe(
          Stream.provideService(GrpcTransport, routerTransport()),
          Stream.provide(FetchHttpClient.layer),
          Stream.provideService(Credentials, routerCredentials(outer, access)),
        ),
      ),
    ) as Stream.Stream<A, E, Exclude<R, Credentials | HttpClient.HttpClient>>;

/**
 * A command router serves gRPC over HTTP/2 and nothing else. A Cloudflare
 * Worker has no working `node:http2`, so there the calls go over HTTP/2 on a
 * `cloudflare:sockets` socket.
 */
const routerTransport = (): HttpClient.HttpClient =>
  typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers"
    ? CloudflareHttp2.client
    : NodeHttp2.client;

/** Where a task's command router serves, from `sandboxGetCommandRouterAccess`. */
export interface RouterAccess {
  readonly url: string;
  readonly jwt: Redacted.Redacted<string>;
}

/** The caller's credentials (or none), aimed at the router with its JWT. */
const routerCredentials = (
  outer: Option.Option<Effect.Effect<Config, CredentialsError>>,
  access: RouterAccess,
): Effect.Effect<Config, CredentialsError> =>
  Effect.map(
    Option.isSome(outer)
      ? outer.value
      : Effect.succeed({
          tokenId: Redacted.make(""),
          tokenSecret: Redacted.make(""),
          apiBaseUrl: DEFAULT_API_BASE_URL,
        }),
    (config): Config => ({
      ...config,
      apiBaseUrl: access.url.replace(/\/$/, ""),
      bearerToken: access.jwt,
    }),
  );
