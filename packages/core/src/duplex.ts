/**
 * A connection on which both sides send messages, and either side may ask the
 * other for a reply. A generated module describes the messages, as it does
 * REST operations, so a patch on the model changes them; an SDK writes only
 * how to connect and how a message looks on the wire.
 *
 *   {@link request}  we ask, the peer answers    an `Effect` of the reply
 *   {@link notify}   we send, no answer          an `Effect<void>`
 *   {@link events}   the peer sends, no answer   a `Stream` of `Result`s, or a handler given to {@link open}
 *   {@link Ask}      the peer asks, we answer    a handler given to {@link open}
 *
 * A {@link Wire} turns messages into frames and back: {@link jsonRpc} for
 * JSON-RPC 2.0, {@link typedJson} for JSON objects named by their `type`. A {@link Transport} moves the frames.
 *
 * `effect/rpc` matches replies to requests and runs the handlers. It decodes
 * nothing here: it turns a value that does not match its schema into a defect,
 * so the schemas are applied around it, where a mismatch is a typed failure.
 */

import * as Cause from "effect/Cause";
import type * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Result from "effect/Result";
import * as Rpc from "effect/rpc/Rpc";
import * as RpcClient from "effect/rpc/RpcClient";
import { RpcClientDefect, RpcClientError } from "effect/rpc/RpcClientError";
import * as RpcGroup from "effect/rpc/RpcGroup";
import type { FromClientEncoded, FromServerEncoded } from "effect/rpc/RpcMessage";
import { RequestId } from "effect/rpc/RpcMessage";
import * as RpcServer from "effect/rpc/RpcServer";
import * as Schema from "effect/Schema";
import type * as AST from "effect/SchemaAST";
import type * as Scope from "effect/Scope";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { unwrapRedactedDeep } from "./plain-values.ts";
import { mapKeys, matchTypedError } from "./protocol-http.ts";
import { checkResponse } from "./response-validation.ts";
import * as Lite from "./schema-lite-typed.ts";
import { wrapSensitive } from "./sensitive.ts";
import { closeOf, type Frame } from "./websocket.ts";

//#region Messages

type SchemaLike = { readonly ast: AST.AST };
type ErrorClass = new (...args: any[]) => { readonly _tag: string };

/** A message the peer sends unasked. `type` is its name on the wire. */
export interface Event {
  readonly type: string;
  readonly input: SchemaLike;
}

/** A question the peer asks. `key` is its handler's name. */
export interface Ask extends Event {
  readonly key: string;
  readonly output?: SchemaLike;
}

/** A handler's refusal: what the peer gets in place of an answer. */
export class AskRefused
  extends /*@__PURE__*/ Lite.TaggedError<AskRefused>()("AskRefused", {
    message: Lite.String,
    /** Without one, JSON-RPC sends -32603: what -32000 to -32099 mean differs by protocol. */
    code: /*@__PURE__*/ Lite.optional(Lite.Number),
  }) {}

/** Answers to what the peer asks, by {@link Ask.key}. */
export type Handlers<R = never> = Readonly<
  Record<string, ((input: any) => Effect.Effect<unknown, AskRefused, R>) | undefined>
>;

/**
 * What handles the peer's events, by {@link Event.type}. An item is what the
 * event's stream would have: a message that does not match its schema is a
 * failed `Result`.
 */
export type EventHandlers<E, R = never> = Readonly<
  Record<string, ((item: Result.Result<any, E>) => Effect.Effect<unknown, unknown, R>) | undefined>
>;

//#endregion

//#region Wire

export type MessageId = string | number;

/** Our answer to an ask. The last three say why no handler answered it. */
export type Answer =
  | { readonly _tag: "Success"; readonly value: unknown }
  | { readonly _tag: "Failure"; readonly code?: number; readonly message: string }
  | { readonly _tag: "MethodNotFound" }
  | { readonly _tag: "InvalidPayload"; readonly message: string }
  | { readonly _tag: "HandlerCrashed" };

export type OutgoingMessage =
  | {
      readonly _tag: "Request";
      readonly id: MessageId;
      readonly method: string;
      /** `null` for a message without one. */
      readonly payload: unknown;
    }
  | { readonly _tag: "Notification"; readonly method: string; readonly payload: unknown }
  | { readonly _tag: "Answer"; readonly id: MessageId; readonly answer: Answer };

export type IncomingMessage<E> =
  | {
      readonly _tag: "Request";
      readonly id: MessageId;
      readonly method: string;
      readonly payload: unknown;
    }
  | { readonly _tag: "Notification"; readonly method: string; readonly payload: unknown }
  | {
      readonly _tag: "Reply";
      readonly id: MessageId;
      readonly reply:
        | { readonly _tag: "Success"; readonly value: unknown }
        | { readonly _tag: "Failure"; readonly error: unknown };
    }
  /** A frame that can't be read. It may have been any reply, so it fails every waiting request. */
  | { readonly _tag: "Unreadable"; readonly error: E };

/** How the messages look on the wire. */
export interface Wire<E> {
  readonly encode: (message: OutgoingMessage) => Effect.Effect<Frame, E>;
  /** The messages in a frame, in order. A failure ends the connection. */
  readonly decode: (frame: Frame) => Effect.Effect<ReadonlyArray<IncomingMessage<E>>, E>;
}

/** Moves whole frames between the two sides. */
export interface Transport<E> {
  /** The next frames, in order. Fails with `Cause.Done` when the peer closed the connection cleanly. */
  readonly pull: Effect.Effect<ReadonlyArray<Frame>, E | Cause.Done>;
  readonly write: (frame: Frame) => Effect.Effect<void, E>;
  /** Runs once, as soon as the connection ends. */
  readonly close?: Effect.Effect<void>;
}

//#endregion

//#region Line transport

const encoder = /*@__PURE__*/ new TextEncoder();

/**
 * One frame in each line, over a socket the caller opened: TCP, a unix socket,
 * or a stream pair (`Socket.fromTransformStream`). It reads the socket until
 * the ambient scope closes. A frame must not contain a newline; JSON has none.
 */
export const lineTransport = <E>(
  socket: Socket.Socket,
  options: { readonly onError: (error: Socket.SocketError) => E },
): Effect.Effect<Transport<E>, E, Scope.Scope> =>
  Effect.gen(function* () {
    const { onError } = options;
    const bytes = yield* Effect.mapError(Socket.readerBytes(socket), onError);
    const writer = yield* socket.writer;
    const pull = yield* Stream.fromPull(
      Effect.succeed(
        Effect.mapError(bytes, (error) =>
          closeOf(error)?.code === 1000 ? Cause.Done() : onError(error),
        ),
      ),
    ).pipe(
      Stream.decodeText(),
      Stream.splitLines,
      Stream.filter((line) => line.trim() !== ""),
      Stream.toPull,
    );
    return {
      pull,
      write: (frame) =>
        Effect.mapError(
          typeof frame === "string"
            ? writer.write(`${frame}\n`)
            : writer.writeAll([frame, encoder.encode("\n")]),
          onError,
        ),
      close: Effect.ignore(writer.write(new Socket.CloseEvent(1000)), { log: "Debug" }),
    };
  });

//#endregion

//#region Connection

export interface Connection<E> {
  /** Sends a request and waits for the reply to it, as the wire carries both. */
  readonly request: (
    type: string,
    payload: unknown,
  ) => Effect.Effect<Extract<IncomingMessage<E>, { _tag: "Reply" }>["reply"], E>;
  /** Sends a message the peer does not answer. Succeeds once the transport has it. */
  readonly notify: (type: string, payload: unknown) => Effect.Effect<void, E>;
  /**
   * The peer's messages of one type, from the start of the connection, until
   * it ends. Each message goes to one reader, so read a type once. A message
   * that does not match its schema is a failed `Result`, and the stream goes on.
   */
  readonly events: (type: string) => Stream.Stream<Result.Result<unknown, E>, E>;
  /**
   * Waits until {@link OpenOptions.onEvent} has handled every event that
   * arrived before now. A reply arrives after the events the peer sent before
   * it, so once a request returns, this waits for those. It also returns when
   * the connection's scope closes. An event handler that waits for it waits
   * for itself.
   */
  readonly drained: Effect.Effect<void>;
  /** The failure for a value that does not match its schema. */
  readonly invalid: (invalid: InvalidMessage) => E;
}

export interface InvalidMessage {
  readonly type: string;
  readonly body: unknown;
  readonly cause: unknown;
}

export interface OpenOptions<E, R> {
  /** The events the API can send, from its generated module. Any other is skipped. */
  readonly events?: ReadonlyArray<Event>;
  /** What the peer can ask, from its generated module. */
  readonly asks?: ReadonlyArray<Ask>;
  /** An ask with no handler is answered "method not found". */
  readonly handlers?: Handlers<R>;
  /**
   * Handles events in place of their stream: one at a time, in the order they
   * arrived, whatever their type. What a handler fails with is logged.
   */
  readonly onEvent?: EventHandlers<E, R>;
  readonly wire: Wire<E>;
  readonly transport: Transport<E>;
  readonly onInvalid: (invalid: InvalidMessage) => E;
  /** The failure for a request on a connection that closed cleanly. */
  readonly onClosed: () => E;
  /** The failure of an event stream whose reader fell {@link eventBuffer} messages behind. */
  readonly onOverflow: (type: string) => E;
  /**
   * Messages of one type held until they are read. More than this many waiting
   * for {@link onEvent}, of all types, end the connection.
   * @default 1024
   */
  readonly eventBuffer?: number;
  /** Ends the connection when an event stream overflows. @default false: only that stream fails */
  readonly closeOnOverflow?: boolean;
  /** The id of the n-th request, counted from 1. @default n */
  readonly requestId?: (n: number) => MessageId;
}

const PEER = 0;

/** A value as the wire has it: wire names, secrets unwrapped, unset members left out. */
const encode = <E>(
  schema: SchemaLike,
  type: string,
  value: unknown,
  onInvalid: (invalid: InvalidMessage) => E,
): Effect.Effect<unknown, E> =>
  value === undefined
    ? Effect.succeed(null)
    : Effect.try({
        try: () => mapKeys(schema.ast, unwrapRedactedDeep(value), "encode", undefined, true),
        catch: (cause) => onInvalid({ type, body: undefined, cause }),
      });

/** A wire value as the caller sees it, checked under the fiber's `ResponseValidation`. */
const decode = <E>(
  schema: SchemaLike,
  type: string,
  body: unknown,
  onInvalid: (invalid: InvalidMessage) => E,
): Effect.Effect<unknown, E> =>
  Effect.withFiber((fiber) => {
    const value = mapKeys(schema.ast, body, "decode", undefined, true);
    const cause = checkResponse(fiber.context as Context.Context<any>, schema.ast, value);
    return cause === undefined
      ? Effect.succeed(wrapSensitive(schema.ast, value))
      : Effect.fail(onInvalid({ type, body, cause }));
  });

const passThrough = (tag: string) =>
  Rpc.make(tag, { payload: Schema.Unknown, success: Schema.Unknown, error: Schema.Unknown });

/** Who reads the events of one type. */
type Reader<E, R> =
  | {
      readonly _tag: "Stream";
      readonly input: SchemaLike;
      readonly queue: Queue.Queue<Result.Result<unknown, E>, E | Cause.Done>;
    }
  | {
      readonly _tag: "Handler";
      readonly input: SchemaLike;
      readonly handle: (item: Result.Result<unknown, E>) => Effect.Effect<unknown, unknown, R>;
    };

/** Every request goes through one RPC, whose payload names the message. */
const REQUEST = "request";

const answerOf = (response: FromServerEncoded): Answer | undefined => {
  if (response._tag !== "Exit") return undefined;
  if (response.exit._tag === "Success") return response.exit.value as Answer;
  return { _tag: "HandlerCrashed" };
};

/**
 * Opens a connection over `transport` in the ambient scope and starts reading
 * it. When the connection ends, waiting requests fail, event streams end or
 * fail, and running handlers are interrupted.
 */
export const open = <E, R = never>(
  options: OpenOptions<E, R>,
): Effect.Effect<Connection<E>, never, Scope.Scope | R> =>
  Effect.gen(function* () {
    const { transport, wire, onInvalid } = options;
    const handlers = options.handlers ?? {};
    const asks = (options.asks ?? []).filter((ask) => handlers[ask.key] !== undefined);
    const askTypes = new Set(asks.map((ask) => ask.type));

    const eventBuffer = options.eventBuffer ?? 1024;
    const events = new Map<string, Reader<E, R>>();
    for (const { type, input } of options.events ?? []) {
      const handle = options.onEvent?.[type];
      events.set(
        type,
        handle === undefined
          ? {
              _tag: "Stream",
              input,
              queue: yield* Queue.bounded<Result.Result<unknown, E>, E | Cause.Done>(eventBuffer),
            }
          : { _tag: "Handler", input, handle },
      );
    }

    /** What the event handlers have left to do, in order. */
    const inbox = yield* Queue.unbounded<Effect.Effect<unknown, never, R>>();
    const stopped = yield* Deferred.make<void>();
    yield* Effect.forever(Effect.flatten(Queue.take(inbox))).pipe(
      Effect.ensuring(Deferred.succeed(stopped, undefined)),
      Effect.forkScoped({ startImmediately: true }),
    );

    let ended: { readonly error: E } | undefined;

    const carried = (error: E) =>
      new RpcClientError({
        reason: new RpcClientDefect({ message: "The connection failed", cause: error }),
      });
    const send = (message: OutgoingMessage): Effect.Effect<void, E> =>
      Effect.suspend(() =>
        ended === undefined
          ? Effect.flatMap(wire.encode(message), transport.write)
          : Effect.fail(ended.error),
      );
    let deliverReply!: (response: FromServerEncoded) => Effect.Effect<void>;
    const clientProtocol = yield* RpcClient.Protocol.make((writeResponse, clientIds) => {
      deliverReply = (response) =>
        Effect.forEach([...clientIds], (id) => writeResponse(id, response), { discard: true });
      return Effect.succeed({
        send: (_clientId: number, message: FromClientEncoded) =>
          message._tag === "Request"
            ? Effect.mapError(
                send({
                  _tag: "Request",
                  id: message.id,
                  ...(message.payload as { readonly method: string; readonly payload: unknown }),
                }),
                carried,
              )
            : Effect.void,
        supportsAck: false,
        supportsTransferables: false,
        codecFor: ((schema: Schema.Top) => Schema.toCodecJson(schema)) as never,
      });
    });

    const end = (outcome: { readonly error: E } | undefined): Effect.Effect<void> =>
      Effect.suspend(() => {
        if (ended !== undefined) return Effect.void;
        ended = outcome ?? { error: options.onClosed() };
        const { error } = ended;
        return Effect.gen(function* () {
          yield* Queue.offer(disconnects, PEER);
          yield* deliverReply({ _tag: "ClientProtocolError", error: carried(error) });
          for (const reader of events.values()) {
            if (reader._tag === "Handler") continue;
            yield* outcome === undefined
              ? Queue.end(reader.queue)
              : Queue.fail(reader.queue, error);
          }
          if (transport.close !== undefined) yield* transport.close;
        });
      });

    const disconnects = yield* Queue.unbounded<number>();
    let deliverAsk!: (clientId: number, request: FromClientEncoded) => Effect.Effect<void>;
    const serverProtocol = yield* RpcServer.Protocol.make((writeRequest) => {
      deliverAsk = writeRequest;
      return Effect.succeed({
        disconnects,
        send: (_clientId: number, response: FromServerEncoded) => {
          const answer = answerOf(response);
          return answer === undefined || response._tag !== "Exit"
            ? Effect.void
            : reply(response.requestId, answer);
        },
        end: () => Effect.void,
        clientIds: Effect.succeed(new Set([PEER])),
        initialMessage: Effect.succeedNone,
        supportsAck: false,
        supportsTransferables: false,
        supportsSpanPropagation: false,
        supportsNotifications: false,
        codecFor: ((schema: Schema.Top) => Schema.toCodecJson(schema)) as never,
      });
    });
    const reply = (id: MessageId, answer: Answer): Effect.Effect<void> =>
      Effect.catch(send({ _tag: "Answer", id, answer }), (error) => end({ error }));

    const client = yield* RpcClient.make(RpcGroup.make(passThrough(REQUEST)), {
      flatten: true,
      disableTracing: true,
      generateRequestId: (() => {
        let n = 0;
        return () => {
          n += 1;
          return RequestId(options.requestId === undefined ? n : options.requestId(n));
        };
      })(),
    }).pipe(Effect.provideService(RpcClient.Protocol, clientProtocol));
    const ask = client as unknown as (
      tag: string,
      payload: unknown,
    ) => Effect.Effect<unknown, RpcClientError>;

    if (asks.length > 0) {
      const crashed = (ask: Ask, why: string) => (cause: unknown) =>
        Effect.as(Effect.logError(`The handler of ${ask.type} ${why}`, cause), {
          _tag: "HandlerCrashed",
        } as Answer);
      const answer =
        (ask: Ask) =>
        (body: unknown): Effect.Effect<Answer, never, R> =>
          Effect.matchEffect(
            decode(ask.input, ask.type, body, ({ cause }) => String(cause)),
            {
              onFailure: (message) => Effect.succeed<Answer>({ _tag: "InvalidPayload", message }),
              onSuccess: (input) =>
                Effect.suspend(() => handlers[ask.key]!(input)).pipe(
                  Effect.flatMap((value) =>
                    ask.output === undefined
                      ? Effect.succeed<unknown>(null)
                      : encode(ask.output, ask.type, value, ({ cause }) => cause),
                  ),
                  Effect.map((value): Answer => ({ _tag: "Success", value })),
                  Effect.catch((error) =>
                    error instanceof AskRefused
                      ? Effect.succeed<Answer>({
                          _tag: "Failure",
                          ...(error.code === undefined ? {} : { code: error.code }),
                          message: error.message,
                        })
                      : crashed(ask, "returned a value that can't be sent")(error),
                  ),
                  Effect.catchDefect(crashed(ask, "crashed")),
                ),
            },
          );
      const group = RpcGroup.make(...asks.map((ask) => passThrough(ask.type)));
      const context = yield* group.toHandlers(
        Object.fromEntries(asks.map((ask) => [ask.type, answer(ask)])) as never,
      );
      yield* RpcServer.make(group, {
        disableTracing: true,
        disableFatalDefects: true,
        concurrency: "unbounded",
      }).pipe(
        Effect.provideContext(context as never),
        Effect.provideService(RpcServer.Protocol, serverProtocol),
        Effect.forkScoped,
      );
    }

    const handled = (type: string, handling: Effect.Effect<unknown, unknown, R>) =>
      Effect.catchCause(Effect.scoped(handling), (cause) =>
        Effect.logError(`The handler of ${type} failed`, Cause.squash(cause)),
      );

    const onEvent = (method: string, payload: unknown): Effect.Effect<void, E> => {
      const event = events.get(method);
      if (event === undefined) return Effect.void;
      return Effect.result(decode(event.input, method, payload, onInvalid)).pipe(
        Effect.flatMap((item): Effect.Effect<unknown, E> => {
          if (event._tag === "Handler") {
            return Queue.sizeUnsafe(inbox) < eventBuffer
              ? Queue.offer(
                  inbox,
                  handled(
                    method,
                    Effect.suspend(() => event.handle(item)),
                  ),
                )
              : Effect.fail(options.onOverflow(method));
          }
          if (!Queue.isFullUnsafe(event.queue)) return Queue.offer(event.queue, item);
          const error = options.onOverflow(method);
          return options.closeOnOverflow === true
            ? Effect.fail(error)
            : Queue.fail(event.queue, error);
        }),
        Effect.asVoid,
      );
    };

    const dispatch = (message: IncomingMessage<E>): Effect.Effect<void, E> => {
      switch (message._tag) {
        case "Reply":
          return deliverReply({
            _tag: "Exit",
            requestId: message.id,
            exit: { _tag: "Success", value: message.reply },
          });
        case "Request":
          return askTypes.has(message.method)
            ? deliverAsk(PEER, {
                _tag: "Request",
                id: message.id,
                tag: message.method,
                payload: message.payload ?? null,
                headers: [],
              })
            : reply(message.id, { _tag: "MethodNotFound" });
        case "Notification":
          return onEvent(message.method, message.payload);
        case "Unreadable":
          return deliverReply({ _tag: "ClientProtocolError", error: carried(message.error) });
      }
    };

    // Finalizers run in reverse, so this one runs while the client still delivers failures.
    yield* Effect.addFinalizer(() => end(undefined));

    yield* Effect.gen(function* () {
      while (true) {
        for (const frame of yield* transport.pull) {
          for (const message of yield* wire.decode(frame)) yield* dispatch(message);
        }
      }
    }).pipe(
      Effect.catch((error: E | Cause.Done) => end(Cause.isDone(error) ? undefined : { error })),
      Effect.forkScoped,
    );

    return {
      request: (method, payload) =>
        Effect.suspend(() =>
          ended !== undefined
            ? Effect.fail(ended.error)
            : ask(REQUEST, { method, payload }).pipe(
                Effect.mapError(
                  (error) =>
                    (error as RpcClientError & { reason: RpcClientDefect }).reason.cause as E,
                ),
                Effect.catchDefect((cause) =>
                  Effect.fail(onInvalid({ type: method, body: undefined, cause })),
                ),
              ),
        ) as never,
      notify: (method, payload) => send({ _tag: "Notification", method, payload }),
      events: (method) => {
        const event = events.get(method);
        return event?._tag === "Stream"
          ? Stream.fromQueue(event.queue)
          : Stream.fail(
              onInvalid({
                type: method,
                body: undefined,
                cause:
                  event === undefined
                    ? "not an event of this connection"
                    : "a handler reads this event",
              }),
            );
      },
      drained: Effect.suspend(() => {
        const reached = Deferred.makeUnsafe<void>();
        return Effect.andThen(
          Queue.offer(inbox, Deferred.succeed(reached, undefined)),
          Effect.raceFirst(Deferred.await(reached), Deferred.await(stopped)),
        );
      }),
      invalid: onInvalid,
    } satisfies Connection<E>;
  });

//#endregion

//#region Operations

/** What the generated operations of one connection share. */
export interface Protocol<Id, E> {
  /** The service a `connect` layer provides. */
  readonly connection: Context.Key<Id, Connection<E>>;
  /** The failure for a refusal that matches none of the operation's errors. */
  readonly refused: (refusal: {
    readonly type: string;
    readonly code: number | undefined;
    readonly message: string;
    readonly body: unknown;
  }) => E;
  /** The failure for a request with no reply in time. */
  readonly timedOut: (type: string) => E;
  /** How long a request waits, unless its operation says otherwise. */
  readonly timeout?: Duration.Input;
}

interface OperationConfig<Id, E> {
  readonly protocol: Protocol<Id, E>;
  readonly type: string;
  readonly input: SchemaLike;
}

export interface RequestConfig<Id, E> extends OperationConfig<Id, E> {
  readonly output: SchemaLike;
  readonly errors: ReadonlyArray<ErrorClass>;
  readonly timeout?: Duration.Input;
}

const once = <A>(make: () => A): (() => A) => {
  let made: { readonly value: A } | undefined;
  return () => (made ??= { value: make() }).value;
};

const messageOf = (error: unknown): { readonly code?: number; readonly message: string } => {
  if (typeof error === "string") return { message: error };
  const { code, message } = (error ?? {}) as {
    readonly code?: unknown;
    readonly message?: unknown;
  };
  return {
    ...(typeof code === "number" ? { code } : {}),
    message: typeof message === "string" ? message : "refused with no message",
  };
};

/** A generated operation that sends a request and returns the reply to it. */
export const request = (config: () => RequestConfig<any, any>): any => {
  const get = once(config);
  return (input: unknown) => {
    const { protocol, type, output, errors, timeout = protocol.timeout } = get();
    const call = Effect.flatMap(protocol.connection, (connection) =>
      encode(get().input, type, input, connection.invalid).pipe(
        Effect.flatMap((payload) => connection.request(type, payload)),
        Effect.flatMap((reply) => {
          if (reply._tag === "Success") {
            return decode(output, type, reply.value, connection.invalid);
          }
          const refusal = messageOf(reply.error);
          return Effect.fail(
            matchTypedError(errors, 0, [refusal], { body: reply.error }) ??
              protocol.refused({
                type,
                code: refusal.code,
                message: refusal.message,
                body: reply.error,
              }),
          );
        }),
      ),
    );
    return timeout === undefined
      ? call
      : Effect.timeoutOrElse(call, {
          duration: timeout,
          orElse: () => Effect.fail(protocol.timedOut(type)),
        });
  };
};

/** A generated operation that sends a message the peer does not answer. */
export const notify = (config: () => OperationConfig<any, any>): any => {
  const get = once(config);
  return (input: unknown) =>
    Effect.flatMap(get().protocol.connection, (connection) =>
      Effect.flatMap(encode(get().input, get().type, input, connection.invalid), (payload) =>
        connection.notify(get().type, payload),
      ),
    );
};

/** A generated module's list of the messages the peer sends, built on first use. */
export const messages = <A extends Event>(list: () => ReadonlyArray<A>): (() => ReadonlyArray<A>) =>
  once(list);

/** A generated operation that streams the peer's messages of one type. */
export const events = (config: () => OperationConfig<any, any>): any => {
  const get = once(config);
  return () =>
    Stream.unwrap(
      Effect.map(get().protocol.connection, (connection) => connection.events(get().type)),
    );
};

//#endregion

//#region JSON-RPC

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isId = (value: unknown): value is MessageId =>
  typeof value === "string" || typeof value === "number";

const jsonRpcAnswer = (answer: Answer) => {
  switch (answer._tag) {
    case "Success":
      return { result: answer.value };
    case "Failure":
      return { error: { code: answer.code ?? -32603, message: answer.message } };
    case "MethodNotFound":
      return { error: { code: -32601, message: "Method not found" } };
    case "InvalidPayload":
      return { error: { code: -32602, message: `Invalid params: ${answer.message}` } };
    case "HandlerCrashed":
      return { error: { code: -32603, message: "Internal error" } };
  }
};

/**
 * JSON-RPC 2.0, one message or batch in each frame. A request's `error` schema
 * reads the peer's `{ code, message, data? }`, and an ask's writes ours.
 */
export const jsonRpc = <E>(options: {
  /** The failure for a frame that is not JSON-RPC, or a message that is not JSON. */
  readonly onUnreadable: (unreadable: { readonly body: unknown; readonly cause: unknown }) => E;
}): Wire<E> => {
  const decodeOne = (message: unknown): IncomingMessage<E> => {
    if (isObject(message)) {
      const { id, method } = message;
      if (typeof method === "string") {
        return isId(id)
          ? { _tag: "Request", id, method, payload: message.params }
          : { _tag: "Notification", method, payload: message.params };
      }
      if (isId(id) && message.error !== undefined) {
        return { _tag: "Reply", id, reply: { _tag: "Failure", error: message.error } };
      }
      if (isId(id) && "result" in message) {
        return { _tag: "Reply", id, reply: { _tag: "Success", value: message.result } };
      }
    }
    return {
      _tag: "Unreadable",
      error: options.onUnreadable({ body: message, cause: "not a JSON-RPC message" }),
    };
  };
  return {
    encode: (message) => {
      const body =
        message._tag === "Answer"
          ? { id: message.id, ...jsonRpcAnswer(message.answer) }
          : {
              ...(message._tag === "Request" ? { id: message.id } : {}),
              method: message.method,
              ...(message.payload === null ? {} : { params: message.payload }),
            };
      return Effect.try({
        try: () => JSON.stringify({ jsonrpc: "2.0", ...body }),
        catch: (cause) => options.onUnreadable({ body, cause }),
      });
    },
    decode: (frame) => {
      const text = typeof frame === "string" ? frame : new TextDecoder().decode(frame);
      return Effect.try({ try: () => JSON.parse(text) as unknown, catch: (cause) => cause }).pipe(
        Effect.match({
          onFailure: (cause): ReadonlyArray<IncomingMessage<E>> => [
            { _tag: "Unreadable", error: options.onUnreadable({ body: text, cause }) },
          ],
          onSuccess: (json) =>
            Array.isArray(json) && json.length > 0 ? json.map(decodeOne) : [decodeOne(json)],
        }),
      );
    },
  };
};

//#endregion

//#region Typed JSON

/** A JSON message as the peer sent it. */
export type TypedMessage = { readonly type: string } & Readonly<Record<string, any>>;

export interface TypedJsonOptions<E> {
  /** Sorts a message from the peer into a reply, an event or an ask. */
  readonly read: (message: TypedMessage) => Effect.Effect<ReadonlyArray<IncomingMessage<E>>, E>;
  /** Reads a binary frame. Without it, a binary frame is JSON in UTF-8. */
  readonly readBinary?: (bytes: Uint8Array) => Effect.Effect<ReadonlyArray<IncomingMessage<E>>, E>;
  /** What to send when it is not the message's fields and `type`: another object, or bytes. */
  readonly write?: (message: OutgoingMessage) => object | undefined;
  /** Requests carry their `id`. */
  readonly ids?: boolean;
  /** A frame that can't be read fails the waiting requests only. @default false: it ends the connection */
  readonly surviveUnreadable?: boolean;
  /** The failure for a frame that is not a JSON object with a `type`, or a message that is not JSON. */
  readonly onUnreadable: (unreadable: { readonly body: unknown; readonly cause: unknown }) => E;
}

/** JSON objects named by their `type`, one in each text frame. */
export const typedJson = <E>(options: TypedJsonOptions<E>): Wire<E> => {
  const { onUnreadable } = options;
  const decoder = new TextDecoder();
  return {
    encode: (message) =>
      Effect.suspend((): Effect.Effect<Frame, E> => {
        const body =
          options.write?.(message) ??
          (message._tag === "Answer"
            ? undefined
            : {
                ...(message.payload as object | null),
                type: message.method,
                ...(message._tag === "Request" && options.ids === true ? { id: message.id } : {}),
              });
        if (body === undefined) {
          return Effect.fail(onUnreadable({ body, cause: "this connection has no answers" }));
        }
        return body instanceof Uint8Array
          ? Effect.succeed(body)
          : Effect.try({
              try: () => JSON.stringify(body),
              catch: (cause) => onUnreadable({ body: undefined, cause }),
            });
      }),
    decode: (frame) => {
      if (typeof frame !== "string" && options.readBinary !== undefined) {
        return options.readBinary(frame);
      }
      const text = typeof frame === "string" ? frame : decoder.decode(frame);
      const unreadable = (cause: unknown) => {
        const error = onUnreadable({ body: text, cause });
        return options.surviveUnreadable === true
          ? Effect.succeed<ReadonlyArray<IncomingMessage<E>>>([{ _tag: "Unreadable", error }])
          : Effect.fail(error);
      };
      return Effect.matchEffect(
        Effect.try({ try: () => JSON.parse(text) as unknown, catch: (cause) => cause }),
        {
          onFailure: unreadable,
          onSuccess: (json) =>
            isObject(json) && typeof json.type === "string"
              ? options.read(json as TypedMessage)
              : unreadable("not a JSON object with a `type`"),
        },
      );
    },
  };
};

//#endregion
