/**
 * A connection on which both sides send messages, and either side may ask the
 * other for a reply. An SDK opens one in its `connect` layer and builds its
 * operations on it, so callers see ordinary operations.
 *
 * A {@link Protocol} lists the messages, as `effect/rpc` definitions, by who
 * sends them and whether they are answered:
 *
 *   `requests`       we ask, the peer answers    {@link Connection.request}
 *   `notifications`  we send, no answer          {@link Connection.notify}
 *   `events`         the peer sends, no answer   {@link Connection.events}
 *   `asks`           the peer asks, we answer    a handler given to {@link open}
 *
 * A {@link Wire} turns messages into frames and back; {@link jsonRpc} is the
 * one for JSON-RPC 2.0. A {@link Transport} moves the frames.
 *
 * `effect/rpc` matches replies to requests and runs the handlers. It decodes
 * nothing here: it turns a value that does not match its schema into a defect,
 * so the schemas are applied around it, where a mismatch is a typed failure.
 */

import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Rpc from "effect/rpc/Rpc";
import * as RpcClient from "effect/rpc/RpcClient";
import { RpcClientDefect, RpcClientError } from "effect/rpc/RpcClientError";
import * as RpcGroup from "effect/rpc/RpcGroup";
import type { FromClientEncoded, FromServerEncoded } from "effect/rpc/RpcMessage";
import { RequestId } from "effect/rpc/RpcMessage";
import * as RpcServer from "effect/rpc/RpcServer";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import type { Frame } from "./websocket.ts";

//#region Protocol

type Group<Rpcs extends Rpc.Any> = RpcGroup.RpcGroup<Rpcs>;

/**
 * The messages of one connection. Leave out a kind the API does not have.
 * Every schema must encode to JSON values.
 */
export interface Protocol<
  Requests extends Rpc.Any = never,
  Notifications extends Rpc.Any = never,
  Events extends Rpc.Any = never,
  Asks extends Rpc.Any = never,
> {
  readonly requests?: Group<Requests>;
  readonly notifications?: Group<Notifications>;
  readonly events?: Group<Events>;
  readonly asks?: Group<Asks>;
}

/** Answers to what the peer asks. An ask with no handler is answered "method not found". */
export type Handlers<Asks extends Rpc.Any, R = never> = {
  readonly [Ask in Asks as Ask["_tag"]]?: (
    payload: Rpc.Payload<Ask>,
  ) => Effect.Effect<Rpc.Success<Ask>, Rpc.Error<Ask>, R>;
};

//#endregion

//#region Wire

export type MessageId = string | number;

/** Our answer to an ask. The last three say why no handler answered it. */
export type Answer =
  | { readonly _tag: "Success"; readonly value: unknown }
  | { readonly _tag: "Failure"; readonly error: unknown }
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

//#region Connection

export interface Connection<
  Requests extends Rpc.Any,
  Notifications extends Rpc.Any,
  Events extends Rpc.Any,
  E,
> {
  /** Sends a request and waits for the peer's reply to it. */
  readonly request: <const Tag extends Requests["_tag"]>(
    method: Tag,
    payload: Rpc.Payload<Rpc.ExtractTag<Requests, Tag>>,
  ) => Effect.Effect<
    Rpc.Success<Rpc.ExtractTag<Requests, Tag>>,
    Rpc.Error<Rpc.ExtractTag<Requests, Tag>> | E
  >;
  /** Sends a message the peer does not answer. Succeeds once the transport has it. */
  readonly notify: <const Tag extends Notifications["_tag"]>(
    method: Tag,
    payload: Rpc.Payload<Rpc.ExtractTag<Notifications, Tag>>,
  ) => Effect.Effect<void, E>;
  /**
   * The peer's messages of one kind, from the start of the connection, until
   * it ends. Each message goes to one reader, so read a kind once.
   */
  readonly events: <const Tag extends Events["_tag"]>(
    method: Tag,
  ) => Stream.Stream<Rpc.Payload<Rpc.ExtractTag<Events, Tag>>, E>;
}

export interface OpenOptions<
  Requests extends Rpc.Any,
  Notifications extends Rpc.Any,
  Events extends Rpc.Any,
  Asks extends Rpc.Any,
  E,
  R,
> {
  readonly protocol: Protocol<Requests, Notifications, Events, Asks>;
  readonly wire: Wire<E>;
  readonly transport: Transport<E>;
  readonly handlers?: Handlers<Asks, R>;
  /** The failure for a value that does not match its schema. */
  readonly onInvalid: (invalid: {
    readonly method: string;
    readonly body: unknown;
    readonly cause: unknown;
  }) => E;
  /** The failure for a request on a connection that closed cleanly. */
  readonly onClosed: () => E;
  /** The failure of an event stream whose reader fell {@link eventBuffer} messages behind. */
  readonly onOverflow: (method: string) => E;
  /** Messages of one kind held until they are read. @default 1024 */
  readonly eventBuffer?: number;
  /** Ends the connection when an event stream overflows. @default false: only that stream fails */
  readonly closeOnOverflow?: boolean;
  /** The id of the n-th request, counted from 1. @default n */
  readonly requestId?: (n: number) => MessageId;
}

const PEER = 0;

interface Codec {
  readonly encode: (value: unknown) => Effect.Effect<unknown, Schema.SchemaError>;
  readonly decode: (value: unknown) => Effect.Effect<unknown, Schema.SchemaError>;
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" &&
  value !== null &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

/** Effect's JSON codec writes an unset field as `null`; `JSON.stringify` leaves it out. */
const withoutUnset = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(withoutUnset)
    : isPlainObject(value)
      ? Object.fromEntries(
          Object.entries(value)
            .filter(([, member]) => member !== undefined)
            .map(([key, member]) => [key, withoutUnset(member)]),
        )
      : value;

const codecOf = (schema: Schema.Top): Codec => {
  // The peer may send anything in place of a payload or result that is not there.
  if ((schema as unknown) === Schema.Void) {
    return {
      encode: () => Effect.succeed(null),
      decode: () => Effect.succeed(undefined),
    };
  }
  const codec = schema as unknown as Schema.Codec<unknown, unknown>;
  const encode = Schema.encodeEffect(codec);
  return {
    encode: (value) => Effect.map(encode(value), withoutUnset),
    decode: Schema.decodeUnknownEffect(codec),
  };
};

const rpcsOf = (group: Group<any> | undefined): ReadonlyArray<Rpc.AnyWithProps> =>
  group === undefined ? [] : [...group.requests.values()];

/** The same methods, with every schema opened up to `Unknown`. */
const untyped = (rpcs: ReadonlyArray<Rpc.AnyWithProps>) =>
  RpcGroup.make(
    ...rpcs.map((rpc) =>
      Rpc.make(rpc._tag, {
        payload: Schema.Unknown,
        success: Schema.Unknown,
        error: Schema.Unknown,
      }),
    ),
  );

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
export const open = <
  Requests extends Rpc.Any = never,
  Notifications extends Rpc.Any = never,
  Events extends Rpc.Any = never,
  Asks extends Rpc.Any = never,
  E = never,
  R = never,
>(
  options: OpenOptions<Requests, Notifications, Events, Asks, E, R>,
): Effect.Effect<Connection<Requests, Notifications, Events, E>, never, Scope.Scope | R> =>
  Effect.gen(function* () {
    const { protocol, transport, wire } = options;
    const requests = rpcsOf(protocol.requests);
    const handlers = new Map(Object.entries(options.handlers ?? {}));
    const asks = rpcsOf(protocol.asks).filter((rpc) => handlers.get(rpc._tag) !== undefined);
    const askNames = new Set(asks.map((rpc) => rpc._tag));
    const requestCodecs = new Map(
      requests.map((rpc) => [
        rpc._tag,
        {
          payload: codecOf(rpc.payloadSchema),
          success: codecOf(rpc.successSchema),
          error: codecOf(rpc.errorSchema),
        },
      ]),
    );
    const notificationCodecs = new Map(
      rpcsOf(protocol.notifications).map((rpc) => [rpc._tag, codecOf(rpc.payloadSchema)]),
    );

    const eventBuffer = options.eventBuffer ?? 1024;
    const events = new Map<
      string,
      { readonly codec: Codec; readonly queue: Queue.Queue<unknown, E | Cause.Done> }
    >();
    for (const rpc of rpcsOf(protocol.events)) {
      events.set(rpc._tag, {
        codec: codecOf(rpc.payloadSchema),
        queue: yield* Queue.bounded<unknown, E | Cause.Done>(eventBuffer),
      });
    }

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
    const invalid = (method: string, body: unknown) =>
      Effect.mapError((cause: Schema.SchemaError) => options.onInvalid({ method, body, cause }));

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
                  method: message.tag,
                  payload: message.payload,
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
          for (const { queue } of events.values()) {
            yield* outcome === undefined ? Queue.end(queue) : Queue.fail(queue, error);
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

    const client = yield* RpcClient.make(untyped(requests), {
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

    if (asks.length > 0) {
      const answer = (rpc: Rpc.AnyWithProps) => {
        const handler = handlers.get(rpc._tag) as (
          payload: unknown,
        ) => Effect.Effect<unknown, unknown, R>;
        const payload = codecOf(rpc.payloadSchema);
        const success = codecOf(rpc.successSchema);
        const failure = codecOf(rpc.errorSchema);
        return (body: unknown): Effect.Effect<Answer, never, R> =>
          Effect.matchEffect(payload.decode(body), {
            onFailure: (cause) =>
              Effect.succeed<Answer>({ _tag: "InvalidPayload", message: cause.message }),
            onSuccess: (decoded) =>
              Effect.suspend(() => handler(decoded)).pipe(
                Effect.tapDefect((defect) =>
                  Effect.logError(`The handler of ${rpc._tag} crashed`, defect),
                ),
                Effect.matchEffect({
                  onFailure: (error) =>
                    Effect.map(failure.encode(error), (encoded): Answer => ({
                      _tag: "Failure",
                      error: encoded,
                    })),
                  onSuccess: (value) =>
                    Effect.map(success.encode(value), (encoded): Answer => ({
                      _tag: "Success",
                      value: encoded,
                    })),
                }),
                Effect.catch((cause) =>
                  Effect.logError(
                    `The answer to ${rpc._tag} does not match its schema`,
                    cause,
                  ).pipe(Effect.as<Answer>({ _tag: "HandlerCrashed" })),
                ),
              ),
          });
      };
      const group = untyped(asks);
      const context = yield* group.toHandlers(
        Object.fromEntries(asks.map((rpc) => [rpc._tag, answer(rpc)])) as never,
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

    const onEvent = (method: string, payload: unknown): Effect.Effect<void, E> => {
      const event = events.get(method);
      if (event === undefined) return Effect.void;
      return Effect.matchEffect(event.codec.decode(payload), {
        onFailure: (cause) =>
          Queue.fail(event.queue, options.onInvalid({ method, body: payload, cause })),
        onSuccess: (value) => {
          if (!Queue.isFullUnsafe(event.queue)) return Queue.offer(event.queue, value);
          const error = options.onOverflow(method);
          return options.closeOnOverflow === true
            ? Effect.fail(error)
            : Queue.fail(event.queue, error);
        },
      }).pipe(Effect.asVoid);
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
          return askNames.has(message.method)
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
      request: (method: string, payload: unknown) =>
        Effect.gen(function* () {
          if (ended !== undefined) return yield* Effect.fail(ended.error);
          const codecs = requestCodecs.get(method)!;
          const body = yield* codecs.payload.encode(payload).pipe(invalid(method, payload));
          const answer = (yield* client(method, body).pipe(
            Effect.mapError(
              (error) => (error as RpcClientError & { reason: RpcClientDefect }).reason.cause as E,
            ),
            Effect.catchDefect((cause) =>
              Effect.fail(options.onInvalid({ method, body: payload, cause })),
            ),
          )) as Extract<IncomingMessage<E>, { _tag: "Reply" }>["reply"];
          if (answer._tag === "Success") {
            return yield* codecs.success.decode(answer.value).pipe(invalid(method, answer.value));
          }
          return yield* Effect.flatMap(
            codecs.error.decode(answer.error).pipe(invalid(method, answer.error)),
            Effect.fail,
          );
        }),
      notify: (method: string, payload: unknown) =>
        notificationCodecs
          .get(method)!
          .encode(payload)
          .pipe(
            invalid(method, payload),
            Effect.flatMap((body) => send({ _tag: "Notification", method, payload: body })),
          ),
      events: (method: string) => Stream.fromQueue(events.get(method)!.queue),
    } as unknown as Connection<Requests, Notifications, Events, E>;
  });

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
      return { error: answer.error };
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
