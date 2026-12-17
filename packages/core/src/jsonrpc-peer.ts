/**
 * A JSON-RPC 2.0 peer: both sides of one connection, over a transport it is
 * handed. It sends requests and notifications, answers the other side's
 * requests, and never starts a process or opens a connection itself.
 *
 * One message is one JSON object. A JSON array (a batch) is refused. Request
 * ids are strings or integers. Nothing here names a method: the method that
 * cancels a request, and the error a cancelled request answers with, are
 * {@link Cancellation} options. `core/jsonrpc` types the methods on top.
 */

import * as Arr from "effect/Array";
import * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as FiberSet from "effect/FiberSet";
import * as Formatter from "effect/Formatter";
import * as Option from "effect/Option";
import * as Pull from "effect/Pull";
import * as Queue from "effect/Queue";
import type * as Scope from "effect/Scope";
import * as Sink from "effect/Sink";
import type * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import * as Category from "./category.ts";
import * as MaxMessageBytes from "./max-message-bytes.ts";
import { InvalidInput } from "./protocol-http.ts";
import * as Schema from "./schema-lite-typed.ts";

//#region Wire

export type RequestId = string | number;

export interface ErrorObject {
  readonly code: number;
  readonly message: string;
  readonly data?: unknown;
}

/** The codes JSON-RPC 2.0 itself defines. */
export const ErrorCode = {
  ParseError: -32700,
  InvalidRequest: -32600,
  MethodNotFound: -32601,
  InvalidParams: -32602,
  InternalError: -32603,
} as const;

/** The connection ended: the peer closed it, the transport failed, or its scope closed. */
export class TransportClosed
  extends /*@__PURE__*/ Schema.TaggedError<TransportClosed>()("JsonRpcTransportClosed", {
    message: Schema.String,
    cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }).pipe(Category.withNetworkError) {}

/** The peer answered a request with an error. */
export class ErrorResponse
  extends /*@__PURE__*/ Schema.TaggedError<ErrorResponse>()("JsonRpcErrorResponse", {
    code: Schema.Number,
    message: Schema.String,
    data: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }) {}

/**
 * A message that is not JSON-RPC 2.0: `ParseError` (not JSON), `Batch` (a
 * JSON array), `InvalidMessage` (no request, notification or response),
 * `InvalidParams` (a notification's params do not match its schema),
 * `TooLarge` (over the transport's `maxMessageBytes`), and `Rejected` (the
 * peer refused a message this side sent, with a null id).
 */
export class ProtocolViolation
  extends /*@__PURE__*/ Schema.TaggedError<ProtocolViolation>()("JsonRpcProtocolViolation", {
    reason: /*@__PURE__*/ Schema.Literals([
      "ParseError",
      "Batch",
      "InvalidMessage",
      "InvalidParams",
      "TooLarge",
      "Rejected",
    ]),
    message: Schema.String,
    received: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }).pipe(Category.withParseError) {}

/** A handler failed with something that is no JSON-RPC error; the peer is told `InternalError`. */
export class HandlerDefect
  extends /*@__PURE__*/ Schema.TaggedError<HandlerDefect>()("JsonRpcHandlerDefect", {
    method: Schema.String,
    message: Schema.String,
    cause: Schema.Unknown,
  }) {}

export const methodNotFound = (method: string): ErrorResponse =>
  new ErrorResponse({ code: ErrorCode.MethodNotFound, message: `Method not found: ${method}` });

//#endregion

//#region Transport

/** One message per element, without its framing. */
export interface Transport {
  /** Ends, or fails, when the peer or the transport closes. */
  readonly incoming: Stream.Stream<string, TransportClosed>;
  /** Writes every message of `outgoing` in order, and closes the write side when it ends. */
  readonly send: (outgoing: Stream.Stream<string>) => Effect.Effect<void, TransportClosed>;
}

const encoder = /*@__PURE__*/ new TextEncoder();
const decoder = /*@__PURE__*/ new TextDecoder();
const newline = 0x0a;

const nonEmpty = (line: string): boolean => line.trim().length > 0;

const closedBy =
  (message: string) =>
  (cause: unknown): TransportClosed =>
    new TransportClosed({ message, cause });

/**
 * The largest message a transport reads, in bytes: this option, else the
 * `MaxMessageBytes` layer, else 16 MiB (core/max-message-bytes). A larger
 * one closes the connection, because the request it answers would
 * otherwise wait for ever.
 */
export interface FramingOptions {
  readonly maxMessageBytes?: number | undefined;
}

interface PartialLine {
  parts: Array<Uint8Array>;
  size: number;
}

const tooLarge = (limit: number): ProtocolViolation =>
  new ProtocolViolation({
    reason: "TooLarge",
    message: `a message is larger than ${limit} bytes`,
  });

const lineOf = (partial: PartialLine, end: Uint8Array): string => {
  if (partial.size === 0) return decoder.decode(end);
  const line = new Uint8Array(partial.size + end.length);
  let offset = 0;
  for (const part of partial.parts) {
    line.set(part, offset);
    offset += part.length;
  }
  line.set(end, offset);
  partial.parts = [];
  partial.size = 0;
  return decoder.decode(line);
};

const framesOf = (
  partial: PartialLine,
  chunk: Uint8Array | string,
  limit: number,
): ReadonlyArray<string | ProtocolViolation> => {
  if (typeof chunk === "string") {
    if (chunk.length * 3 > limit && encoder.encode(chunk).length > limit) return [tooLarge(limit)];
    return nonEmpty(chunk) ? [chunk] : [];
  }
  const frames: Array<string | ProtocolViolation> = [];
  let start = 0;
  let end = chunk.indexOf(newline, start);
  while (end !== -1) {
    const piece = chunk.subarray(start, end);
    if (partial.size + piece.length > limit) return [...frames, tooLarge(limit)];
    const line = lineOf(partial, piece);
    if (nonEmpty(line)) frames.push(line);
    start = end + 1;
    end = chunk.indexOf(newline, start);
  }
  const rest = chunk.subarray(start);
  if (partial.size + rest.length > limit) return [...frames, tooLarge(limit)];
  if (rest.length > 0) {
    partial.parts.push(rest.slice());
    partial.size += rest.length;
  }
  return frames;
};

const framed = (
  chunks: Stream.Stream<Uint8Array | string, TransportClosed>,
  options: FramingOptions | undefined,
): Stream.Stream<string, TransportClosed> =>
  Stream.transformPull(chunks, (pull) =>
    Effect.flatMap(Effect.context<never>(), (context) => {
      const limit = MaxMessageBytes.resolve(context, { maxMessageBytes: options?.maxMessageBytes });
      if (typeof limit !== "number") {
        return Effect.fail(new TransportClosed({ message: limit.invalid }));
      }
      const partial: PartialLine = { parts: [], size: 0 };
      let violation: ProtocolViolation | undefined;
      let ended = false;
      const linesOf = (chunk: ReadonlyArray<Uint8Array | string>): ReadonlyArray<string> => {
        const lines: Array<string> = [];
        for (const piece of chunk) {
          for (const frame of framesOf(partial, piece, limit)) {
            if (typeof frame !== "string") {
              violation = frame;
              return lines;
            }
            lines.push(frame);
          }
        }
        return lines;
      };
      const next = Pull.catchDone(Effect.map(pull, linesOf), () =>
        Effect.sync(() => {
          ended = true;
          return partial.size === 0 ? [] : [lineOf(partial, new Uint8Array())].filter(nonEmpty);
        }),
      );
      const read: Pull.Pull<Arr.NonEmptyReadonlyArray<string>, TransportClosed> = Effect.suspend(
        () =>
          violation !== undefined
            ? Effect.fail(
                new TransportClosed({
                  message: `the peer sent a message larger than ${limit} bytes`,
                  cause: violation,
                }),
              )
            : ended
              ? Cause.done()
              : Effect.flatMap(next, (lines) =>
                  Arr.isReadonlyArrayNonEmpty(lines) ? Effect.succeed(lines) : read,
                ),
      );
      return Effect.succeed(read);
    }),
  );

/**
 * Newline-delimited JSON over a byte stream and a byte sink: the stdio of a
 * process the caller started, this process's own (`effect/Stdio`), or Node
 * streams through `NodeStream.fromReadable` and `NodeSink.fromWritable`.
 */
export const fromStreams = <ReadError, WriteError>(
  streams: {
    readonly readable: Stream.Stream<Uint8Array, ReadError>;
    readonly writable: Sink.Sink<unknown, Uint8Array, unknown, WriteError>;
  } & FramingOptions,
): Transport => ({
  incoming: framed(
    Stream.mapError(streams.readable, closedBy("the transport could not be read")),
    streams,
  ),
  send: (outgoing) =>
    outgoing.pipe(
      Stream.map((message) => encoder.encode(`${message}\n`)),
      Stream.run(streams.writable),
      Effect.mapError(closedBy("the transport could not be written")),
      Effect.asVoid,
    ),
});

/** {@link fromStreams} over web streams. */
export const fromWebStreams = (
  streams: {
    readonly readable: ReadableStream<Uint8Array>;
    readonly writable: WritableStream<Uint8Array>;
  } & FramingOptions,
): Transport =>
  fromStreams({
    readable: Stream.fromReadableStream({
      evaluate: () => streams.readable,
      onError: (cause) => cause,
    }),
    writable: Sink.fromWritableStream({
      evaluate: () => streams.writable,
      onError: (cause) => cause,
    }),
    maxMessageBytes: streams.maxMessageBytes,
  });

/**
 * A transport over an Effect `Socket`. A text frame is one message, and
 * bytes are newline-delimited JSON. The socket opens when the connection
 * starts to read and closes with it.
 */
export const fromSocket = (socket: Socket.Socket, options?: FramingOptions): Transport => ({
  incoming: framed(
    Stream.unwrap(
      Effect.map(socket.reader, (reader) =>
        Stream.flattenArray(Stream.fromEffectRepeat(reader.pull)),
      ),
    ).pipe(Stream.mapError(closedBy("the socket closed"))),
    options,
  ),
  send: (outgoing) =>
    Effect.scoped(
      Effect.flatMap(socket.writer, (writer) =>
        Stream.runForEach(outgoing, (message) => writer.write(`${message}\n`)),
      ),
    ).pipe(Effect.mapError(closedBy("the socket could not be written"))),
});

/** Two transports joined in memory: what one sends, the other receives. */
export const memoryPair: Effect.Effect<readonly [Transport, Transport]> = /*@__PURE__*/ Effect.gen(
  function* () {
    const leftToRight = yield* Queue.make<string, Cause.Done>();
    const rightToLeft = yield* Queue.make<string, Cause.Done>();
    const end = (
      inbox: Queue.Queue<string, Cause.Done>,
      outbox: Queue.Queue<string, Cause.Done>,
    ): Transport => ({
      incoming: Stream.fromQueue(inbox),
      send: (outgoing) =>
        Effect.ensuring(
          Stream.runForEach(outgoing, (message) => Queue.offer(outbox, message)),
          Queue.end(outbox),
        ),
    });
    return [end(rightToLeft, leftToRight), end(leftToRight, rightToLeft)] as const;
  },
);

//#endregion

//#region Connection

/** How one side cancels a request it sent. */
export interface Cancellation {
  /** The notification that cancels a request. */
  readonly method: string;
  readonly params: (id: RequestId) => unknown;
  readonly requestId: (params: unknown) => RequestId | undefined;
  /** What a request cancelled by the peer is answered with. */
  readonly error: ErrorObject;
}

export type RequestFailure = ErrorResponse | HandlerDefect;

/**
 * What a connection does with the other side's messages. A request runs in
 * its own fiber, so requests run concurrently and without a limit;
 * notifications run one at a time, in the order they arrived. Of two
 * handlers for one method, the one bound last answers.
 */
export interface Handlers<R = never> {
  readonly requests?: ReadonlyMap<
    string,
    (params: unknown) => Effect.Effect<unknown, RequestFailure, R>
  >;
  readonly notifications?: ReadonlyMap<
    string,
    (params: unknown) => Effect.Effect<void, ProtocolViolation | HandlerDefect, R>
  >;
  /** A request whose method has no handler. Without it, the answer is `MethodNotFound`. */
  readonly unhandledRequest?: (
    method: string,
    params: unknown,
  ) => Effect.Effect<unknown, RequestFailure, R>;
  /** A notification whose method has no handler. Without it, it is dropped. */
  readonly unhandledNotification?: (
    method: string,
    params: unknown,
  ) => Effect.Effect<void, ProtocolViolation | HandlerDefect, R>;
}

export type RequestError = ErrorResponse | ProtocolViolation | TransportClosed | InvalidInput;

export interface Connection {
  /**
   * `params` is an object, an array, or nothing. Interrupting the call sends
   * the {@link Cancellation} notification.
   */
  readonly request: (method: string, params: unknown) => Effect.Effect<unknown, RequestError>;
  readonly notify: (
    method: string,
    params: unknown,
  ) => Effect.Effect<void, TransportClosed | InvalidInput>;
  /** Adds handlers until the scope closes. They run in the context of this call. */
  readonly handle: <R>(handlers: Handlers<R>) => Effect.Effect<void, never, Scope.Scope | R>;
  /** Why the transport ended, once it has and every notification read before that was handled. */
  readonly closed: Effect.Effect<TransportClosed>;
}

export interface ConnectOptions<R = never> {
  readonly cancellation?: Cancellation | undefined;
  /**
   * Binds handlers before the first message is read. Nothing is read or
   * written until it returns, so a request it waits for never completes.
   */
  readonly setup?: ((connection: Connection) => Effect.Effect<void, never, R>) | undefined;
  /** What the peer got wrong, and what a handler failed with. Logged as a warning by default. */
  readonly report?:
    | ((problem: ProtocolViolation | HandlerDefect) => Effect.Effect<void>)
    | undefined;
  /**
   * How long a closing scope waits for the messages already sent to be
   * written.
   * @default "5 seconds"
   */
  readonly flushTimeout?: Duration.Input | undefined;
}

type BoundRequest = (params: unknown) => Effect.Effect<unknown, RequestFailure>;
type BoundNotification = (
  params: unknown,
) => Effect.Effect<void, ProtocolViolation | HandlerDefect>;
type BoundUnhandledRequest = (
  method: string,
  params: unknown,
) => Effect.Effect<unknown, RequestFailure>;
type BoundUnhandledNotification = (
  method: string,
  params: unknown,
) => Effect.Effect<void, ProtocolViolation | HandlerDefect>;

interface InboundNotification {
  readonly method: string;
  readonly params: unknown;
}

interface Serving {
  cancelled: boolean;
  fiber: Fiber.Fiber<unknown, unknown> | undefined;
}

interface Unserializable {
  readonly reason: string;
}

const noJsonValue: Unserializable = { reason: "JSON has no value for it" };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isRequestId = (value: unknown): value is RequestId =>
  typeof value === "string" || (typeof value === "number" && Number.isInteger(value));

const errorObjectOf = (value: unknown): ErrorObject | undefined =>
  isRecord(value) &&
  typeof value.code === "number" &&
  Number.isInteger(value.code) &&
  typeof value.message === "string"
    ? { code: value.code, message: value.message, data: value.data }
    : undefined;

const parse = (text: string): { readonly json: unknown } | undefined => {
  try {
    return { json: JSON.parse(text) };
  } catch {
    return undefined;
  }
};

const stringify = (value: unknown): string | Unserializable => {
  try {
    const text: string | undefined = JSON.stringify(value);
    return text ?? noJsonValue;
  } catch (cause) {
    return { reason: Formatter.format(cause) };
  }
};

const paramsOf = (params: unknown): { readonly params?: unknown } | InvalidInput =>
  params === undefined || params === null
    ? {}
    : typeof params === "object"
      ? { params }
      : new InvalidInput({
          member: "input",
          message: `JSON-RPC params are an object or an array, got a ${typeof params}`,
        });

const unsendable = ({ reason }: Unserializable): InvalidInput =>
  new InvalidInput({ member: "input", message: `The input cannot be sent: ${reason}` });

const remove = <A>(items: Array<A>, item: A): void => {
  const index = items.lastIndexOf(item);
  if (index !== -1) items.splice(index, 1);
};

const closureOf = (cause: Cause.Cause<TransportClosed>): TransportClosed =>
  Option.getOrUndefined(Cause.findErrorOption(cause)) ??
  new TransportClosed({
    message: Cause.hasInterruptsOnly(cause)
      ? "the connection was closed"
      : `the connection failed: ${Formatter.format(Cause.squash(cause))}`,
    cause,
  });

const defectOf = (method: string, cause: Cause.Cause<unknown>): HandlerDefect =>
  new HandlerDefect({
    method,
    message: Cause.hasInterruptsOnly(cause)
      ? `the handler of ${method} was interrupted`
      : `the handler of ${method} threw: ${Formatter.format(Cause.squash(cause))}`,
    cause,
  });

const logged = (problem: ProtocolViolation | HandlerDefect): Effect.Effect<void> =>
  Effect.logWarning(`${problem._tag}: ${problem.message}`);

/**
 * Speak JSON-RPC over `transport` until the scope closes or the transport
 * does. Every request still waiting then fails with {@link TransportClosed},
 * and every running handler is interrupted: a request the peer sent just
 * before it closed may go unanswered.
 */
export const connect = <R = never>(
  transport: Transport,
  options: ConnectOptions<R> = {},
): Effect.Effect<Connection, never, Scope.Scope | R> =>
  Effect.gen(function* () {
    const { cancellation } = options;
    const report = options.report ?? logged;
    const outbox = yield* Queue.make<string, Cause.Done>();
    const inbox = yield* Queue.make<InboundNotification, Cause.Done>();
    const running = yield* FiberSet.make();
    const closed = Deferred.makeUnsafe<TransportClosed>();
    const waiting = new Map<RequestId, Deferred.Deferred<unknown, RequestError>>();
    const serving = new Map<RequestId, Serving>();
    const requests = new Map<string, Array<BoundRequest>>();
    const unhandledRequests: Array<BoundUnhandledRequest> = [];
    const notifications = new Map<string, Set<BoundNotification>>();
    const unhandledNotifications = new Set<BoundUnhandledNotification>();
    let closure: TransportClosed | undefined;
    let delivered = false;
    let lastId = 0;

    const tell = (problem: ProtocolViolation | HandlerDefect): Effect.Effect<void> =>
      Effect.catchCause(
        Effect.suspend(() => report(problem)),
        (cause) =>
          Effect.logWarning(
            `the JSON-RPC report hook failed: ${Formatter.format(Cause.squash(cause))}`,
          ),
      );

    const send = (message: Record<string, unknown>): Unserializable | undefined => {
      const text = stringify({ jsonrpc: "2.0", ...message });
      if (typeof text !== "string") return text;
      Queue.offerUnsafe(outbox, text);
      return undefined;
    };

    const sendResult = (id: RequestId, result: unknown): Unserializable | undefined => {
      const text = stringify(result === undefined ? null : result);
      if (typeof text !== "string") return text;
      const idText = stringify(id);
      if (typeof idText !== "string") return idText;
      Queue.offerUnsafe(outbox, `{"jsonrpc":"2.0","id":${idText},"result":${text}}`);
      return undefined;
    };

    const settleClosed = (): void => {
      if (closure !== undefined && delivered) Deferred.doneUnsafe(closed, Exit.succeed(closure));
    };

    const shutdown = (reason: TransportClosed): Effect.Effect<void> =>
      Effect.suspend(() => {
        if (closure !== undefined) return Effect.void;
        closure = reason;
        for (const deferred of waiting.values()) Deferred.doneUnsafe(deferred, Exit.fail(reason));
        waiting.clear();
        serving.clear();
        Queue.endUnsafe(outbox);
        Queue.endUnsafe(inbox);
        settleClosed();
        return FiberSet.clear(running);
      });

    const refuse = (code: number, message: string, violation: ProtocolViolation) => {
      send({ id: null, error: { code, message } });
      return tell(violation);
    };

    const invalid = (
      reason: ProtocolViolation["reason"],
      code: number,
      message: string,
      received: unknown,
    ): Effect.Effect<void> =>
      refuse(code, message, new ProtocolViolation({ reason, message, received }));

    const answer = (
      id: RequestId,
      method: string,
      exit: Exit.Exit<unknown, RequestFailure>,
      wasCancelled: boolean,
    ): Effect.Effect<void> => {
      if (closure !== undefined) return Effect.void;
      const internalError = (defect: HandlerDefect): Effect.Effect<void> => {
        send({ id, error: { code: ErrorCode.InternalError, message: "Internal error" } });
        return tell(defect);
      };
      if (Exit.isSuccess(exit)) {
        const unsent = sendResult(id, exit.value);
        return unsent === undefined
          ? Effect.void
          : internalError(
              new HandlerDefect({
                method,
                message: `the result of ${method} cannot be sent: ${unsent.reason}`,
                cause: exit.value,
              }),
            );
      }
      const failure = Option.getOrUndefined(Cause.findErrorOption(exit.cause));
      if (failure instanceof ErrorResponse) {
        const { code, message, data } = failure;
        const unsent = send({ id, error: { code, message, data } });
        if (unsent === undefined) return Effect.void;
        send({ id, error: { code, message } });
        return tell(
          new HandlerDefect({
            method,
            message: `the error data of ${method} cannot be sent: ${unsent.reason}`,
            cause: failure,
          }),
        );
      }
      if (failure !== undefined) return internalError(failure);
      if (wasCancelled && cancellation !== undefined && Cause.hasInterruptsOnly(exit.cause)) {
        send({ id, error: cancellation.error });
        return Effect.void;
      }
      return internalError(defectOf(method, exit.cause));
    };

    const serve = (id: RequestId, method: string, params: unknown): Effect.Effect<void> => {
      if (serving.has(id)) {
        return invalid(
          "InvalidMessage",
          ErrorCode.InvalidRequest,
          `Invalid request: the id ${String(id)} is already in use`,
          { id, method },
        );
      }
      const handler = requests.get(method)?.at(-1);
      const fallback = unhandledRequests.at(-1);
      const handled =
        handler !== undefined
          ? Effect.suspend(() => handler(params))
          : fallback !== undefined
            ? Effect.suspend(() => fallback(method, params))
            : Effect.fail(methodNotFound(method));
      const entry: Serving = { cancelled: false, fiber: undefined };
      serving.set(id, entry);
      return Effect.map(
        FiberSet.run(
          running,
          Effect.onExit(handled, (exit) =>
            Effect.suspend(() => {
              if (serving.get(id) === entry) serving.delete(id);
              return answer(id, method, exit, entry.cancelled);
            }),
          ),
        ),
        (fiber) => {
          entry.fiber = fiber;
        },
      );
    };

    const cancel = (params: unknown): void => {
      const id = cancellation?.requestId(params);
      const entry = id === undefined ? undefined : serving.get(id);
      if (entry === undefined) return;
      entry.cancelled = true;
      entry.fiber?.interruptUnsafe();
    };

    const settle = (id: RequestId, message: Record<string, unknown>): void => {
      const deferred = waiting.get(id);
      if (deferred === undefined) return;
      waiting.delete(id);
      if (!Object.hasOwn(message, "error")) {
        Deferred.doneUnsafe(deferred, Exit.succeed(message.result));
        return;
      }
      const error = errorObjectOf(message.error);
      Deferred.doneUnsafe(
        deferred,
        Exit.fail(
          error === undefined
            ? new ProtocolViolation({
                reason: "InvalidMessage",
                message: "the response's error is no JSON-RPC error object",
                received: message.error,
              })
            : new ErrorResponse(error),
        ),
      );
    };

    const receive = (text: string): Effect.Effect<void> => {
      if (closure !== undefined) return Effect.void;
      const parsed = parse(text);
      if (parsed === undefined) {
        return invalid("ParseError", ErrorCode.ParseError, "Parse error", text);
      }
      const message = parsed.json;
      if (Array.isArray(message)) {
        return invalid(
          "Batch",
          ErrorCode.InvalidRequest,
          "Invalid request: batches are not supported",
          message,
        );
      }
      if (!isRecord(message)) {
        return invalid("InvalidMessage", ErrorCode.InvalidRequest, "Invalid request", message);
      }
      if (typeof message.method === "string") {
        if (!Object.hasOwn(message, "id")) {
          if (cancellation !== undefined && message.method === cancellation.method) {
            cancel(message.params);
          } else {
            Queue.offerUnsafe(inbox, { method: message.method, params: message.params });
          }
          return Effect.void;
        }
        return isRequestId(message.id)
          ? serve(message.id, message.method, message.params)
          : invalid(
              "InvalidMessage",
              ErrorCode.InvalidRequest,
              "Invalid request: the id is neither a string nor an integer",
              message,
            );
      }
      if (Object.hasOwn(message, "result") || Object.hasOwn(message, "error")) {
        if (isRequestId(message.id)) {
          settle(message.id, message);
          return Effect.void;
        }
        const error = errorObjectOf(message.error);
        return tell(
          new ProtocolViolation({
            reason: error === undefined ? "InvalidMessage" : "Rejected",
            message:
              error === undefined
                ? "a response without an id"
                : `the peer refused a message: ${error.message} (${error.code})`,
            received: message,
          }),
        );
      }
      return invalid("InvalidMessage", ErrorCode.InvalidRequest, "Invalid request", message);
    };

    const deliver = ({ method, params }: InboundNotification): Effect.Effect<void> => {
      const bound = notifications.get(method);
      const handlers: ReadonlyArray<Effect.Effect<void, ProtocolViolation | HandlerDefect>> =
        bound !== undefined && bound.size > 0
          ? Array.from(bound, (handler) => Effect.suspend(() => handler(params)))
          : Array.from(unhandledNotifications, (handler) =>
              Effect.suspend(() => handler(method, params)),
            );
      return Effect.forEach(
        handlers,
        (handler) =>
          Effect.flatMap(Effect.exit(handler), (exit) =>
            Exit.isSuccess(exit)
              ? Effect.void
              : tell(
                  Option.getOrUndefined(Cause.findErrorOption(exit.cause)) ??
                    defectOf(method, exit.cause),
                ),
          ),
        { discard: true },
      );
    };

    const request: Connection["request"] = (method, params) =>
      Effect.uninterruptibleMask((restore) =>
        Effect.suspend(() => {
          if (closure !== undefined) return Effect.fail(closure);
          const fields = paramsOf(params);
          if (fields instanceof InvalidInput) return Effect.fail(fields);
          const id = ++lastId;
          const unsent = send({ id, method, ...fields });
          if (unsent !== undefined) return Effect.fail(unsendable(unsent));
          const deferred = Deferred.makeUnsafe<unknown, RequestError>();
          waiting.set(id, deferred);
          return Effect.onInterrupt(restore(Deferred.await(deferred)), () =>
            Effect.sync(() => {
              if (!waiting.delete(id) || closure !== undefined || cancellation === undefined) {
                return;
              }
              send({ method: cancellation.method, params: cancellation.params(id) });
            }),
          );
        }),
      );

    const notify: Connection["notify"] = (method, params) =>
      Effect.suspend((): Effect.Effect<void, TransportClosed | InvalidInput> => {
        if (closure !== undefined) return Effect.fail(closure);
        const fields = paramsOf(params);
        if (fields instanceof InvalidInput) return Effect.fail(fields);
        const unsent = send({ method, ...fields });
        return unsent === undefined ? Effect.void : Effect.fail(unsendable(unsent));
      });

    const handle: Connection["handle"] = <HR>(handlers: Handlers<HR>) =>
      Effect.flatMap(Effect.context<HR>(), (context) => {
        const boundRequests = new Map<string, BoundRequest>();
        for (const [method, handler] of handlers.requests ?? []) {
          boundRequests.set(method, (params) => Effect.provideContext(handler(params), context));
        }
        const boundNotifications = new Map<string, BoundNotification>();
        for (const [method, handler] of handlers.notifications ?? []) {
          boundNotifications.set(method, (params) =>
            Effect.provideContext(handler(params), context),
          );
        }
        const { unhandledRequest: onRequest, unhandledNotification: onNotification } = handlers;
        const boundUnhandledRequest: BoundUnhandledRequest | undefined =
          onRequest === undefined
            ? undefined
            : (method, params) => Effect.provideContext(onRequest(method, params), context);
        const boundUnhandledNotification: BoundUnhandledNotification | undefined =
          onNotification === undefined
            ? undefined
            : (method, params) => Effect.provideContext(onNotification(method, params), context);
        return Effect.acquireRelease(
          Effect.sync(() => {
            for (const [method, handler] of boundRequests) {
              const bound = requests.get(method) ?? [];
              bound.push(handler);
              requests.set(method, bound);
            }
            for (const [method, handler] of boundNotifications) {
              const bound = notifications.get(method) ?? new Set();
              bound.add(handler);
              notifications.set(method, bound);
            }
            if (boundUnhandledRequest !== undefined) unhandledRequests.push(boundUnhandledRequest);
            if (boundUnhandledNotification !== undefined) {
              unhandledNotifications.add(boundUnhandledNotification);
            }
          }),
          () =>
            Effect.sync(() => {
              for (const [method, handler] of boundRequests) {
                const bound = requests.get(method);
                if (bound === undefined) continue;
                remove(bound, handler);
                if (bound.length === 0) requests.delete(method);
              }
              for (const [method, handler] of boundNotifications) {
                notifications.get(method)?.delete(handler);
              }
              if (boundUnhandledRequest !== undefined) {
                remove(unhandledRequests, boundUnhandledRequest);
              }
              if (boundUnhandledNotification !== undefined) {
                unhandledNotifications.delete(boundUnhandledNotification);
              }
            }),
        );
      });

    const connection: Connection = { request, notify, handle, closed: Deferred.await(closed) };

    if (options.setup !== undefined) yield* options.setup(connection);

    yield* Effect.forkScoped(
      Effect.ensuring(
        Stream.runForEach(Stream.fromQueue(inbox), deliver),
        Effect.sync(() => {
          delivered = true;
          settleClosed();
        }),
      ),
    );
    const writer = yield* Effect.forkScoped(
      Effect.matchCauseEffect(
        Effect.suspend(() => transport.send(Stream.fromQueue(outbox))),
        {
          onSuccess: () =>
            shutdown(new TransportClosed({ message: "the transport stopped writing" })),
          onFailure: (cause) => shutdown(closureOf(cause)),
        },
      ),
    );
    yield* Effect.forkScoped(
      Effect.matchCauseEffect(
        Effect.suspend(() => Stream.runForEach(transport.incoming, receive)),
        {
          onSuccess: () =>
            shutdown(new TransportClosed({ message: "the peer closed the connection" })),
          onFailure: (cause) => {
            const reason = closureOf(cause);
            return reason.cause instanceof ProtocolViolation
              ? Effect.andThen(
                  refuse(
                    ErrorCode.InvalidRequest,
                    `Invalid request: ${reason.cause.message}`,
                    reason.cause,
                  ),
                  shutdown(reason),
                )
              : shutdown(reason);
          },
        },
      ),
    );
    yield* Effect.addFinalizer(() =>
      Effect.andThen(
        shutdown(new TransportClosed({ message: "the connection was closed" })),
        Effect.timeoutOption(Fiber.await(writer), options.flushTimeout ?? "5 seconds"),
      ),
    );
    return connection;
  });

//#endregion
