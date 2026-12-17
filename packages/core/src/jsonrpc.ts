/**
 * Typed JSON-RPC 2.0 for generated SDKs, over the peer in `./jsonrpc-peer.ts`.
 * An SDK writes one protocol by hand ({@link jsonRpcProtocol}). Generated
 * code builds each method on it: an operation for the side that sends it, a
 * handler for the side that receives it. An error class maps to a wire error
 * by the `code` of its matcher, in both directions.
 */

import type * as Cause from "effect/Cause";
import type * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import type * as S from "effect/Schema";
import type * as AST from "effect/SchemaAST";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import { resolveNode } from "./annotations.ts";
import * as API from "./api.ts";
import * as Peer from "./jsonrpc-peer.ts";
import { unwrapRedactedDeep } from "./plain-values.ts";
import { type InvalidInput, mapKeys, mapsVerbatim, matchTypedError } from "./protocol-http.ts";
import { type RestParseErrorInfo, validateSuccess } from "./protocol-rest.ts";
import type { CallProtocol, DeclaredError, Operation } from "./protocol.ts";
import { decoderFor, SchemaMismatch, withholdActual } from "./response-validation-strict.ts";
import { type Mode, ResponseValidation } from "./response-validation.ts";
import * as Schema from "./schema-lite-typed.ts";
import { SdkError } from "./sdk-error.ts";
import { holdsSensitive, REDACTED, wrapSensitive } from "./sensitive.ts";
import { type SpanConfig, tagOf } from "./telemetry.ts";
import { getErrorMatchers } from "./trait.ts";

export * from "./jsonrpc-peer.ts";

//#region Protocol

/** What the peer said about a failure no declared error class matched. */
export interface ErrorInfo {
  readonly method: string;
  readonly code: number;
  readonly message: string;
  readonly data: unknown;
}

export interface JsonRpcProtocolOptions<Id, UnknownError, ParseError> {
  /** The context key the SDK's connection is provided under. */
  readonly connection: Context.Key<Id, Peer.Connection>;
  readonly cancellation?: Peer.Cancellation;
  /** The SDK's `Unknown<Sdk>Error`. */
  readonly unknownError: (info: ErrorInfo) => UnknownError;
  /** The SDK's `<Sdk>ParseError`, for a result that fails `core/response-validation`. */
  readonly parseError: (info: RestParseErrorInfo) => ParseError;
  readonly report?: Peer.ConnectOptions["report"];
}

export type JsonRpcRequestError<UnknownError, ParseError> =
  | UnknownError
  | ParseError
  | Peer.ProtocolViolation
  | Peer.TransportClosed
  | InvalidInput
  | SdkError;

export type JsonRpcNotificationError = Peer.TransportClosed | InvalidInput | SdkError;

export interface JsonRpcConnectOptions<R> {
  /** Bound before the first message is read; they may require the connection itself. */
  readonly handlers?: Peer.Handlers<R>;
  readonly flushTimeout?: Peer.ConnectOptions["flushTimeout"];
}

export interface JsonRpcProtocol<Id, UnknownError, ParseError> extends CallProtocol<
  JsonRpcRequestError<UnknownError, ParseError>,
  Id
> {
  readonly notification: CallProtocol<JsonRpcNotificationError, Id>;
  readonly connection: Context.Key<Id, Peer.Connection>;
  readonly connect: <R = never>(
    transport: Peer.Transport,
    options?: JsonRpcConnectOptions<R>,
  ) => Effect.Effect<Peer.Connection, never, Scope.Scope | Exclude<R, Id>>;
  /** {@link Peer.Connection.handle} on the connection in the context. */
  readonly handle: <R>(
    handlers: Peer.Handlers<R>,
  ) => Effect.Effect<void, never, Id | Scope.Scope | R>;
}

const noMethod = /*@__PURE__*/ new SdkError({
  message: "a JSON-RPC operation without a method",
});

const encode = (ast: AST.AST, value: unknown): unknown => {
  const plain = unwrapRedactedDeep(value);
  return mapsVerbatim(ast, "encode") ? plain : mapKeys(ast, plain, "encode");
};

export const jsonRpcProtocol = <Id, UnknownError, ParseError>(
  options: JsonRpcProtocolOptions<Id, UnknownError, ParseError>,
): JsonRpcProtocol<Id, UnknownError, ParseError> => {
  const declared = (
    operation: Operation,
    method: string,
    { code, message, data }: Peer.ErrorResponse,
  ): DeclaredError | UnknownError =>
    matchTypedError(operation.errors, 0, [{ code, message }], {
      body: { code, message, data },
    }) ?? options.unknownError({ method, code, message, data });

  return {
    connection: options.connection,
    call: (operation, input) => {
      const method = operation.config.operationName;
      if (method === undefined) return Effect.fail(noMethod);
      return Effect.flatMap(Effect.service(options.connection), (connection) =>
        Effect.matchEffect(connection.request(method, encode(operation.inputAst, input)), {
          onFailure: (error) =>
            Effect.fail(
              error instanceof Peer.ErrorResponse ? declared(operation, method, error) : error,
            ),
          onSuccess: (result) =>
            validateSuccess(
              operation.outputAst,
              {
                value: mapKeys(operation.outputAst, result, "decode"),
                body: result,
                nonJson: false,
              },
              options.parseError,
            ),
        }),
      );
    },
    notification: {
      call: (operation, input) => {
        const method = operation.config.operationName;
        if (method === undefined) return Effect.fail(noMethod);
        return Effect.flatMap(Effect.service(options.connection), (connection) =>
          connection.notify(method, encode(operation.inputAst, input)),
        );
      },
    },
    connect: (transport, connectOptions) =>
      Peer.connect(transport, {
        cancellation: options.cancellation,
        report: options.report,
        flushTimeout: connectOptions?.flushTimeout,
        setup: (connection) =>
          connectOptions?.handlers === undefined
            ? Effect.void
            : Effect.provideService(
                connection.handle(connectOptions.handlers),
                options.connection,
                connection,
              ),
      }),
    handle: (handlers) =>
      Effect.flatMap(Effect.service(options.connection), (connection) =>
        connection.handle(handlers),
      ),
  };
};

//#endregion

//#region Outbound

type Shared<I extends S.Top, O extends S.Top, PE, PR> = Pick<
  API.CallOperationConfig<I, O, PE, PR>,
  "retry" | "retryPolicy" | "telemetry" | "span"
>;

export interface RequestConfig<
  I extends S.Top,
  O extends S.Top,
  PE,
  PR,
  E extends readonly API.ApiErrorClass[] = readonly API.ApiErrorClass[],
  SE extends readonly API.ApiErrorClass[] = readonly API.ApiErrorClass[],
> extends Shared<I, O, PE, PR> {
  /** The wire method, e.g. `session/prompt`. */
  method: string;
  input: I;
  output: O;
  errors?: E;
  serviceErrors?: SE;
  protocol: CallProtocol<PE, PR>;
}

export interface NotificationConfig<I extends S.Top, PE, PR> extends Shared<
  I,
  typeof Schema.Void,
  PE,
  PR
> {
  method: string;
  input: I;
  protocol: { readonly notification: CallProtocol<PE, PR> };
}

const spanOf = (span: SpanConfig | string | undefined, method: string): SpanConfig =>
  typeof span === "string" ? { op: span, method } : { method, ...span };

/** A request this side sends. Interrupting the call cancels it at the peer. */
export const request = <
  I extends S.Top,
  O extends S.Top,
  PE,
  PR,
  const E extends readonly API.ApiErrorClass[] = readonly [],
  const SE extends readonly API.ApiErrorClass[] = readonly [],
>(
  configFn: () => RequestConfig<I, O, PE, PR, E, SE>,
): API.OperationMethod<S.Schema.Type<I>, S.Schema.Type<O>, API.CallError<E, SE, PE>, PR> =>
  API.makeCall(() => {
    const { method, span, ...config } = configFn();
    return { ...config, operationName: method, span: spanOf(span, method) };
  });

/** A notification this side sends: the call returns once it is queued to be written. */
export const notification = <I extends S.Top, PE, PR>(
  configFn: () => NotificationConfig<I, PE, PR>,
): API.OperationMethod<S.Schema.Type<I>, void, API.CallError<readonly [], readonly [], PE>, PR> =>
  API.makeCall(() => {
    const { method, span, protocol, ...config } = configFn();
    return {
      ...config,
      output: Schema.Void,
      protocol: protocol.notification,
      operationName: method,
      span: spanOf(span, method),
    };
  });

//#endregion

//#region Inbound

declare const failure: unique symbol;

/** A request the other side sends. `E` is what its handler may fail with. */
export interface InboundRequest<I, O, E = never> {
  readonly kind: "request";
  readonly method: string;
  readonly schemas: () => {
    readonly input: S.Codec<I, any>;
    readonly output: S.Codec<O, any>;
  };
  readonly [failure]?: E;
}

/** A notification the other side sends. */
export interface InboundNotification<I> {
  readonly kind: "notification";
  readonly method: string;
  readonly schemas: () => { readonly input: S.Codec<I, any> };
}

const once = <A>(make: () => A): (() => A) => {
  let made: { readonly value: A } | undefined;
  return () => (made ??= { value: make() }).value;
};

export const inboundRequest = <I, O, E = never>(
  method: string,
  schemas: () => { readonly input: S.Codec<I, any>; readonly output: S.Codec<O, any> },
): InboundRequest<I, O, E> => ({ kind: "request", method, schemas: once(schemas) });

export const inboundNotification = <I>(
  method: string,
  schemas: () => { readonly input: S.Codec<I, any> },
): InboundNotification<I> => ({ kind: "notification", method, schemas: once(schemas) });

export type InboundMethods = Readonly<
  Record<string, InboundRequest<any, any, any> | InboundNotification<any>>
>;

/**
 * The implementation of `M`: one function for each method this side
 * answers. A request without one is answered `MethodNotFound`.
 */
export type HandlersOf<M, R = never> = {
  readonly [K in keyof M]?: M[K] extends InboundRequest<infer I, infer O, infer E>
    ? (params: I) => Effect.Effect<O, E, R>
    : M[K] extends InboundNotification<infer I>
      ? (params: I) => Effect.Effect<void, never, R>
      : never;
};

type AnyHandler = (params: any) => Effect.Effect<unknown, unknown, any>;

const decode = (ast: AST.AST, params: unknown, mode: Mode): unknown => {
  const wire = params === undefined && resolveNode(ast)._tag === "Objects" ? {} : params;
  const value = mapKeys(ast, wire, "decode");
  const mismatch = decoderFor(ast, mode === "strict")(value);
  if (mismatch !== undefined) return holdsSensitive(ast) ? withholdActual(mismatch) : mismatch;
  return holdsSensitive(ast) ? wrapSensitive(ast, value) : value;
};

const codeOf = (error: object): number | undefined => {
  const codes = (getErrorMatchers(error.constructor) ?? []).flatMap((matcher) =>
    matcher.code === undefined ? [] : [matcher.code],
  );
  const own = "code" in error ? error.code : undefined;
  return typeof own === "number" &&
    Number.isInteger(own) &&
    (codes.length === 0 || codes.includes(own))
    ? own
    : codes[0];
};

const wireFailure = (method: string, error: unknown): Peer.RequestFailure => {
  if (error instanceof Peer.ErrorResponse) return error;
  if (typeof error === "object" && error !== null) {
    const code = codeOf(error);
    if (code !== undefined && "message" in error && typeof error.message === "string") {
      return new Peer.ErrorResponse({
        code,
        message: error.message,
        ...("data" in error && error.data !== undefined ? { data: error.data } : {}),
      });
    }
  }
  return new Peer.HandlerDefect({
    method,
    message: `the handler of ${method} failed with ${tagOf(error)}, which has no JSON-RPC error code`,
    cause: error,
  });
};

const serveRequest =
  ({ method, schemas }: InboundRequest<any, any, any>, handler: AnyHandler) =>
  (params: unknown): Effect.Effect<unknown, Peer.RequestFailure, any> =>
    Effect.flatMap(ResponseValidation, (mode) => {
      const { input, output } = schemas();
      const decoded = decode(input.ast, params, mode);
      if (decoded instanceof SchemaMismatch) {
        return Effect.fail(
          new Peer.ErrorResponse({
            code: Peer.ErrorCode.InvalidParams,
            message: "Invalid params",
            data: decoded.message,
          }),
        );
      }
      return Effect.matchEffect(handler(decoded), {
        onFailure: (error) => Effect.fail(wireFailure(method, error)),
        onSuccess: (result) => Effect.succeed(encode(output.ast, result)),
      });
    });

const serveNotification =
  ({ method, schemas }: InboundNotification<any>, handler: AnyHandler) =>
  (params: unknown): Effect.Effect<void, Peer.ProtocolViolation | Peer.HandlerDefect, any> =>
    Effect.flatMap(
      ResponseValidation,
      (mode): Effect.Effect<void, Peer.ProtocolViolation | Peer.HandlerDefect, any> => {
        const { input } = schemas();
        const decoded = decode(input.ast, params, mode);
        if (decoded instanceof SchemaMismatch) {
          return Effect.fail(
            new Peer.ProtocolViolation({
              reason: "InvalidParams",
              message: `${method}: ${decoded.message}`,
              received: holdsSensitive(input.ast) ? REDACTED : params,
            }),
          );
        }
        return Effect.asVoid(
          Effect.mapError(
            handler(decoded),
            (error) =>
              new Peer.HandlerDefect({
                method,
                message: `the handler of ${method} failed with ${tagOf(error)}`,
                cause: error,
              }),
          ),
        );
      },
    );

/**
 * Bind an implementation to the methods the other side sends. Params are
 * checked against the method's schema before the handler runs (a request
 * that fails is answered `InvalidParams`), and a failure becomes the wire
 * error of its class.
 */
export function handlers<M extends InboundMethods, R = never>(
  methods: M,
  implementation: HandlersOf<M, R>,
): Peer.Handlers<R>;
export function handlers(
  methods: InboundMethods,
  implementation: Readonly<Record<string, AnyHandler | undefined>>,
): Peer.Handlers<any> {
  const requests = new Map<string, ReturnType<typeof serveRequest>>();
  const notifications = new Map<string, ReturnType<typeof serveNotification>>();
  for (const [name, method] of Object.entries(methods)) {
    const handler = implementation[name];
    if (handler === undefined) continue;
    if (method.kind === "request") requests.set(method.method, serveRequest(method, handler));
    else notifications.set(method.method, serveNotification(method, handler));
  }
  return { requests, notifications };
}

/**
 * Every `method` notification the other side sends from now on, in order,
 * until the scope closes or the connection does. Yield it before the
 * request that starts them.
 */
export const notifications = <I, Id>(
  protocol: { readonly connection: Context.Key<Id, Peer.Connection> },
  method: InboundNotification<I>,
): Effect.Effect<Stream.Stream<I>, never, Id | Scope.Scope> =>
  Effect.gen(function* () {
    const connection = yield* Effect.service(protocol.connection);
    const queue = yield* Effect.acquireRelease(Queue.make<I, Cause.Done>(), Queue.end);
    const enqueue: AnyHandler = (params) => Queue.offer(queue, params);
    yield* connection.handle({
      notifications: new Map([[method.method, serveNotification(method, enqueue)]]),
    });
    yield* Effect.forkScoped(Effect.andThen(connection.closed, Queue.end(queue)));
    return Stream.fromQueue(queue);
  });

//#endregion
