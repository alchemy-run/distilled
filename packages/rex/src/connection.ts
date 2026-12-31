/**
 * A connection to a Rex server, as a layer -- hand-written. The operations on
 * it are generated from the server's description of its API.
 *
 * The control API is one WebSocket at `/api/control`. The client opens it with
 * a `hello`, the server answers with a `welcome`, and from then on:
 *
 *   `request`   the client asks: `{ type, id, method, payload }`
 *   `response`  the server answers: `{ type, id, seq, payload }`, or `error`
 *   `event`     the server tells: `{ type, seq, payload }`
 *
 * `seq` counts events, and a response carries the last one its answer
 * includes. That only helps a reader that sees every event in order, so the
 * connection gives each subscriber all of them, whatever their type.
 */

import { type Checked, ConfigError } from "@distilled.cloud/core/config";
import * as Duplex from "@distilled.cloud/core/duplex";
import { InvalidInput } from "@distilled.cloud/core/errors";
import * as MaxMessageBytes from "@distilled.cloud/core/max-message-bytes";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import { SchemaMismatch, withholdActual } from "@distilled.cloud/core/response-validation-strict";
import { REDACTED } from "@distilled.cloud/core/sensitive";
import * as WebSocket from "@distilled.cloud/core/websocket";
import * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Formatter from "effect/Formatter";
import * as Layer from "effect/Layer";
import * as Queue from "effect/Queue";
import * as Redacted from "effect/Redacted";
import * as Scope from "effect/Scope";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import {
  ProtocolViolation,
  RexEventsDropped,
  RexHandshakeFailed,
  RexParseError,
  TransportClosed,
} from "./errors.ts";
import { decodeEvents } from "./events.ts";
import {
  type Carrier,
  type Connection,
  type EventStreamError,
  isRecord,
  type RawEvent,
  type RawResponse,
  recordResponseSeq,
  type RequestError,
  RexConnection,
  type Welcome,
  wireErrorOf,
} from "./protocol.ts";
import { API_REVISION, SECRET_REPLIES } from "./services/events.ts";

export { API_REVISION };
export const CONTROL_PATH = "/api/control";
export const CONTROL_SUBPROTOCOL = "rex.control.v1";
export const DEFAULT_MAX_BUFFERED_EVENTS = 4096;

const MAX_HELLO_BYTES = 512;

/** How the server and its other clients show this client. */
export interface ClientInfo {
  readonly kind?: "app" | "cli" | "agent" | "other";
  readonly platform?: "macos" | "ios" | "linux" | "windows" | "freebsd" | "web" | "other";
  readonly name?: string;
  readonly version?: string;
  readonly label?: string;
}

export interface ConnectOptions {
  readonly client?: ClientInfo;
  /** The newest API revision to ask for. @default the revision of this SDK */
  readonly apiRevision?: number;
  /** The oldest API revision to accept. @default `apiRevision` */
  readonly apiMinRevision?: number;
  /** The `reconnectToken` of an earlier welcome, to be the same client again. */
  readonly reconnectToken?: Redacted.Redacted<string>;
  /** How long to wait for the server's welcome. @default "10 seconds" */
  readonly handshakeTimeout?: Duration.Input;
  /** Events held for a subscriber that has not read them yet. @default 4096 */
  readonly maxBufferedEvents?: number;
}

export type SocketConfig = { readonly socketPath: string } & ConnectOptions;
export type UrlConfig = { readonly url: string } & ConnectOptions;
export type Config = SocketConfig | UrlConfig;

/** Moves the frames of one control connection. */
export type Transport = Duplex.Transport<TransportClosed>;

/** Why a connection did not open. */
export type ConnectError = TransportClosed | ProtocolViolation | RexHandshakeFailed | ConfigError;

//#region Config

const isRevision = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

const checkOptions = (options: ConnectOptions): ConfigError | undefined => {
  const max = options.apiRevision ?? API_REVISION;
  const min = options.apiMinRevision ?? max;
  if (!isRevision(max)) {
    return new ConfigError({ message: `apiRevision must be a whole number, got ${String(max)}` });
  }
  if (!isRevision(min)) {
    return new ConfigError({
      message: `apiMinRevision must be a whole number, got ${String(min)}`,
    });
  }
  if (min > max) {
    return new ConfigError({
      message: `apiMinRevision ${min} is above apiRevision ${max}`,
    });
  }
  const buffered = options.maxBufferedEvents ?? DEFAULT_MAX_BUFFERED_EVENTS;
  if (!Number.isSafeInteger(buffered) || buffered < 1) {
    return new ConfigError({
      message: `maxBufferedEvents must be a whole number of at least 1, got ${String(buffered)}`,
    });
  }
  return undefined;
};

const isSocketPath = (path: string): boolean =>
  path.startsWith("/") || /^\\\\[.?]\\pipe\\./i.test(path);

/** A config whose URL is an origin, or whose socket path is absolute. */
export function check(config: SocketConfig): Effect.Effect<Checked<SocketConfig>, ConfigError>;
export function check(config: UrlConfig): Effect.Effect<Checked<UrlConfig>, ConfigError>;
export function check(config: Config): Effect.Effect<Checked<Config>, ConfigError>;
export function check(config: Config): Effect.Effect<Checked<Config>, ConfigError> {
  const options = checkOptions(config);
  if (options !== undefined) return Effect.fail(options);
  if ("socketPath" in config) {
    return isSocketPath(config.socketPath)
      ? Effect.succeed(config as Checked<Config>)
      : Effect.fail(
          new ConfigError({
            message: `Rex socket path "${config.socketPath}" is neither an absolute path nor a Windows named pipe`,
          }),
        );
  }
  const origin = originFromConfig("Rex URL", config.url);
  return typeof origin === "string"
    ? Effect.succeed({ ...config, url: origin } as Checked<Config>)
    : Effect.fail(origin);
}

//#endregion

//#region Handshake

const encoder = /*@__PURE__*/ new TextEncoder();

const violation = (message: string, received: unknown): ProtocolViolation =>
  new ProtocolViolation({ reason: "InvalidMessage", message, received });

const helloOf = (options: ConnectOptions, min: number, max: number): string | ConfigError => {
  let hello: string;
  try {
    hello = JSON.stringify({
      type: "hello",
      api_revision: max,
      api_min_revision: min,
      ...(options.reconnectToken === undefined
        ? {}
        : { reconnect_token: Redacted.value(options.reconnectToken) }),
      ...(options.client === undefined ? {} : { client: options.client }),
    });
  } catch (cause) {
    return new ConfigError({ message: `the hello cannot be sent: ${Formatter.format(cause)}` });
  }
  const frame = `${hello}\n`;
  const bytes = encoder.encode(frame).length;
  return bytes < MAX_HELLO_BYTES
    ? frame
    : new ConfigError({
        message: `the hello is ${bytes} bytes; Rex asks for less than ${MAX_HELLO_BYTES}, so shorten the client info`,
      });
};

const stringsOf = (value: unknown): ReadonlyArray<string> | undefined =>
  value === undefined || value === null
    ? []
    : Array.isArray(value) && value.every((item) => typeof item === "string")
      ? value
      : undefined;

const carriersOf = (value: unknown): ReadonlyArray<Carrier> | undefined => {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return undefined;
  const carriers: Array<Carrier> = [];
  for (const item of value) {
    if (!isRecord(item) || typeof item.carrier !== "string" || typeof item.port !== "number") {
      return undefined;
    }
    const alpn = stringsOf(item.alpn);
    if (alpn === undefined) return undefined;
    carriers.push({ carrier: item.carrier, port: item.port, alpn });
  }
  return carriers;
};

const revisionOf = (value: unknown): number | undefined =>
  value === undefined ? 0 : isRevision(value) ? value : undefined;

const withoutToken = (message: Record<string, unknown>): Record<string, unknown> =>
  isRecord(message.client) && "reconnect_token" in message.client
    ? { ...message, client: { ...message.client, reconnect_token: REDACTED } }
    : message;

const welcomeOf = (
  message: Record<string, unknown>,
  min: number,
  max: number,
): Welcome | ProtocolViolation => {
  const received = withoutToken(message);
  if (message.type !== "welcome") {
    return violation(
      `the server's first message is a "${String(message.type)}", not a welcome`,
      received,
    );
  }
  if (message.protocol !== CONTROL_SUBPROTOCOL) {
    return violation(
      `the welcome names the protocol "${String(message.protocol)}", not ${CONTROL_SUBPROTOCOL}`,
      received,
    );
  }
  const limits = message.limits;
  if (
    !isRecord(limits) ||
    typeof limits.max_message_bytes !== "number" ||
    !Number.isSafeInteger(limits.max_message_bytes) ||
    limits.max_message_bytes <= 0
  ) {
    return violation("the welcome has no limits.max_message_bytes", received);
  }
  const apiRevision = revisionOf(message.api_revision);
  const apiServerRevision = revisionOf(message.api_server_revision);
  const apiMinRevision = revisionOf(message.api_min_revision);
  if (
    apiRevision === undefined ||
    apiServerRevision === undefined ||
    apiMinRevision === undefined
  ) {
    return violation("the welcome's API revisions are not whole numbers", received);
  }
  if (apiRevision < min || apiRevision > max) {
    return violation(
      `the server chose API revision ${apiRevision}, outside the ${min} to ${max} this client asked for`,
      received,
    );
  }
  const features = stringsOf(message.features);
  if (features === undefined) return violation("the welcome's features are not strings", received);
  const carriers = carriersOf(message.carriers);
  if (carriers === undefined) return violation("the welcome's carriers are malformed", received);
  const client = message.client;
  if (client !== undefined && client !== null) {
    if (
      !isRecord(client) ||
      typeof client.id !== "string" ||
      typeof client.reconnect_token !== "string" ||
      (client.resumed !== undefined && typeof client.resumed !== "boolean")
    ) {
      return violation("the welcome's client is malformed", received);
    }
  }
  return {
    protocol: CONTROL_SUBPROTOCOL,
    clientId: isRecord(client) && typeof client.id === "string" ? client.id : undefined,
    reconnectToken:
      isRecord(client) && typeof client.reconnect_token === "string"
        ? Redacted.make(client.reconnect_token)
        : undefined,
    resumed: isRecord(client) && client.resumed === true,
    maxMessageBytes: limits.max_message_bytes,
    features,
    carriers,
    apiRevision,
    apiServerRevision,
    apiMinRevision,
  };
};

/** The failure of a handshake that `reason` ended. */
const handshakeError = (reason: TransportClosed): ConnectError => {
  if (reason.cause instanceof ProtocolViolation) return reason.cause;
  const close = closeOf(reason);
  return close === undefined
    ? reason
    : new RexHandshakeFailed({
        message: `the server closed the connection before its welcome (${describeClose(close)})`,
        closeCode: close.code,
        ...(close.closeReason === undefined ? {} : { closeReason: close.closeReason }),
      });
};

/** Fails a handshake that takes longer than `handshakeTimeout`. */
const inTime =
  ({ handshakeTimeout = "10 seconds" }: ConnectOptions) =>
  <A, E, R>(handshake: Effect.Effect<A, E, R>): Effect.Effect<A, E | RexHandshakeFailed, R> =>
    Effect.timeoutOrElse(handshake, {
      duration: handshakeTimeout,
      orElse: () =>
        Effect.fail(new RexHandshakeFailed({ message: "the server sent no welcome in time" })),
    });

//#endregion

//#region Closing

const closeOf = (closed: TransportClosed): Socket.SocketCloseError | undefined =>
  Socket.isSocketError(closed.cause) ? WebSocket.closeOf(closed.cause) : undefined;

const describeClose = ({ code, closeReason }: Socket.SocketCloseError): string =>
  closeReason === undefined || closeReason === "" ? `${code}` : `${code} ${closeReason}`;

/** Why the connection ended, given what its reader or its writer failed with. */
const closureOf = (error: RequestError): TransportClosed => {
  if (error._tag !== "TransportClosed") {
    return new TransportClosed({
      message: `the server broke the protocol: ${error.message}`,
      cause: error,
    });
  }
  const close = closeOf(error);
  if (close !== undefined) {
    return new TransportClosed({
      message: `the server closed the connection (${describeClose(close)})`,
      cause: error.cause,
    });
  }
  return Socket.isSocketError(error.cause)
    ? new TransportClosed({
        message: `the socket failed: ${error.cause.message}`,
        cause: error.cause,
      })
    : error;
};

//#endregion

//#region Messages

const hasSeq = <A extends Record<string, unknown>>(message: A): message is A & { seq: number } =>
  typeof message.seq === "number" && Number.isSafeInteger(message.seq);

const envelopeOf = (message: Record<string, unknown>): Record<string, unknown> => ({
  type: message.type,
  id: message.id,
  seq: message.seq,
});

const replyOf = (message: unknown): RawResponse | ProtocolViolation => {
  if (!isRecord(message) || !hasSeq(message)) {
    return violation("a response without a seq", isRecord(message) ? envelopeOf(message) : message);
  }
  const { seq, payload, error } = message;
  if (error === undefined || error === null) return { _tag: "Success", seq, value: payload };
  const refusal = wireErrorOf(error);
  return refusal === undefined
    ? violation("the response's error is malformed", error)
    : { _tag: "Failure", seq, error: refusal };
};

/** The failure for a reply that does not match its schema, or an input that can't be read by its own. */
const invalid = ({ type, body, cause }: Duplex.InvalidMessage): RexParseError | InvalidInput => {
  if (!(cause instanceof SchemaMismatch)) return unsendable(cause);
  return SECRET_REPLIES.includes(type)
    ? new RexParseError({ body: REDACTED, cause: withholdActual(cause) })
    : new RexParseError({ body, cause });
};

const unsendable = (cause: unknown): InvalidInput =>
  new InvalidInput({
    member: "input",
    message: `The input cannot be sent: ${Formatter.format(cause)}`,
  });

const tooLarge = (bytes: number, limit: number): InvalidInput =>
  new InvalidInput({
    member: "input",
    message: `The request is ${bytes} bytes as sent, over the server's limit of ${limit}`,
  });

/** A frame's bytes, counted only when it could be longer than `limit`. */
const byteLength = (frame: WebSocket.Frame, limit: number): number =>
  typeof frame === "string" && frame.length * 3 > limit
    ? encoder.encode(frame).length
    : frame.length;

//#endregion

/**
 * Opens a control connection over `transport` in the ambient scope: sends the
 * hello, and waits for the welcome.
 */
export const connect = (
  transport: Transport,
  options: ConnectOptions = {},
): Effect.Effect<Connection, ConnectError, Scope.Scope> =>
  Effect.gen(function* () {
    const misconfigured = checkOptions(options);
    if (misconfigured !== undefined) return yield* misconfigured;
    const max = options.apiRevision ?? API_REVISION;
    const min = options.apiMinRevision ?? max;
    const hello = helloOf(options, min, max);
    if (typeof hello !== "string") return yield* hello;
    const incomingLimit = MaxMessageBytes.resolve(yield* Effect.context<never>(), undefined);
    if (typeof incomingLimit !== "number") {
      return yield* new TransportClosed({ message: incomingLimit.invalid });
    }

    const scope = yield* Scope.fork(yield* Effect.scope);
    const welcomed = Deferred.makeUnsafe<Welcome, ConnectError>();
    const closed = Deferred.makeUnsafe<TransportClosed>();
    const capacity = options.maxBufferedEvents ?? DEFAULT_MAX_BUFFERED_EVENTS;
    const subscribers = new Set<Queue.Queue<RawEvent, EventStreamError | Cause.Done>>();
    let welcome: Welcome | undefined;
    /** Why the connection ended. Everything that fails because of it fails with this one error. */
    let closure: TransportClosed | undefined;
    let scopeClosed = false;

    const close = (reason: TransportClosed): TransportClosed => (closure ??= reason);

    const endSubscriber = (queue: Queue.Queue<RawEvent, EventStreamError | Cause.Done>): void => {
      if (scopeClosed || closure === undefined) Queue.endUnsafe(queue);
      else Queue.failCauseUnsafe(queue, Cause.fail(closure));
    };

    const publish = (event: RawEvent): void => {
      for (const queue of subscribers) {
        if (Queue.offerUnsafe(queue, event)) continue;
        subscribers.delete(queue);
        const { seq } = event;
        Queue.failCauseUnsafe(
          queue,
          Cause.fail(
            new RexEventsDropped({
              message: `the subscriber fell ${capacity} events behind, so event ${seq} and every later one were dropped`,
              seq,
              capacity,
            }),
          ),
        );
      }
    };

    const read = (
      message: Duplex.TypedMessage,
    ): Effect.Effect<ReadonlyArray<Duplex.IncomingMessage<RequestError>>, ProtocolViolation> =>
      Effect.suspend(() => {
        if (welcome === undefined) {
          const greeted = welcomeOf(message, min, max);
          if (greeted instanceof ProtocolViolation) return Effect.fail(greeted);
          welcome = greeted;
          Deferred.doneUnsafe(welcomed, Exit.succeed(greeted));
          return Effect.succeed([]);
        }
        switch (message.type) {
          case "response":
            return typeof message.id === "string"
              ? Effect.succeed([
                  { _tag: "Reply", id: message.id, reply: { _tag: "Success", value: message } },
                ])
              : Effect.fail(violation("a response without a string id", envelopeOf(message)));
          case "event":
            if (!hasSeq(message)) {
              return Effect.fail(violation("an event without a seq", envelopeOf(message)));
            }
            publish({ seq: message.seq, payload: message.payload });
            return Effect.succeed([]);
          default:
            return Effect.succeed([]);
        }
      });

    const wire = Duplex.typedJson<RequestError>({
      read,
      write: (message) =>
        message._tag === "Request"
          ? {
              type: "request",
              id: message.id,
              method: message.method,
              ...(message.payload === null ? {} : { payload: message.payload }),
            }
          : undefined,
      onUnreadable: ({ body, cause }) =>
        body === undefined
          ? unsendable(cause)
          : cause instanceof SyntaxError
            ? new ProtocolViolation({
                reason: "ParseError",
                message: "the server sent a message that is not JSON",
                received: REDACTED,
              })
            : violation("the server sent a message without a type", REDACTED),
    });

    const failRead = (error: RequestError) => close(closureOf(error));

    const duplex = yield* Duplex.open<RequestError>({
      wire: {
        encode: (message) =>
          Effect.flatMap(wire.encode(message), (body) => {
            const frame = `${body}\n`;
            const limit = welcome?.maxMessageBytes ?? Number.MAX_SAFE_INTEGER;
            const bytes = byteLength(frame, limit);
            return bytes > limit ? Effect.fail(tooLarge(bytes, limit)) : Effect.succeed(frame);
          }),
        decode: (frame) => {
          if (byteLength(frame, incomingLimit) > incomingLimit) {
            const message = `a message is larger than ${incomingLimit} bytes`;
            return Effect.fail(
              close(
                new TransportClosed({
                  message: `the peer sent a message larger than ${incomingLimit} bytes`,
                  cause: new ProtocolViolation({ reason: "TooLarge", message }),
                }),
              ),
            );
          }
          return typeof frame === "string" && frame.trim() === ""
            ? Effect.succeed([])
            : Effect.mapError(wire.decode(frame), failRead);
        },
      },
      transport: {
        pull: Effect.mapError(transport.pull, (error) =>
          Cause.isDone(error) ? error : failRead(error),
        ),
        write: (frame) => Effect.mapError(transport.write(frame), failRead),
        close: Effect.andThen(
          Effect.sync(() => {
            const reason = close(new TransportClosed({ message: "the connection was closed" }));
            for (const queue of subscribers) endSubscriber(queue);
            subscribers.clear();
            Deferred.doneUnsafe(welcomed, Exit.fail(handshakeError(reason)));
            Deferred.doneUnsafe(closed, Exit.succeed(reason));
          }),
          transport.close ?? Effect.void,
        ),
      },
      requestId: String,
      onInvalid: ({ cause }) => unsendable(cause),
      onClosed: () =>
        close(
          new TransportClosed({
            message: scopeClosed ? "the connection was closed" : "the server closed the connection",
          }),
        ),
      onOverflow: (type) => new TransportClosed({ message: `${type} messages were not read` }),
    }).pipe(Scope.provide(scope));
    yield* Scope.addFinalizer(
      scope,
      Effect.sync(() => {
        scopeClosed = closure === undefined;
      }),
    );

    const subscribe: Connection["rawEvents"] = Effect.map(
      Effect.acquireRelease(
        Queue.make<RawEvent, EventStreamError | Cause.Done>({ capacity, strategy: "dropping" }),
        (queue) =>
          Effect.sync(() => {
            subscribers.delete(queue);
            Queue.endUnsafe(queue);
          }),
      ),
      (queue) => {
        if (closure === undefined) subscribers.add(queue);
        else endSubscriber(queue);
        return Stream.fromQueue(queue);
      },
    );

    const greeted = yield* transport.write(hello).pipe(
      Effect.mapError((error) => handshakeError(failRead(error))),
      Effect.andThen(Deferred.await(welcomed)),
      inTime(options),
      Effect.onExit((exit) => (Exit.isSuccess(exit) ? Effect.void : Scope.close(scope, exit))),
    );

    return {
      ...duplex,
      invalid,
      welcome: greeted,
      request: (type, payload) =>
        Effect.flatMap(duplex.request(type, payload), (reply) => {
          const response = replyOf(reply._tag === "Success" ? reply.value : reply.error);
          return response instanceof ProtocolViolation
            ? Effect.fail(response)
            : Effect.as(recordResponseSeq(response.seq), response);
        }),
      events: () => Stream.unwrap(Effect.map(subscribe, decodeEvents)),
      rawEvents: subscribe,
      closed: Deferred.await(closed),
    } satisfies Connection;
  });

export interface OpenWebSocketOptions {
  readonly path: string;
  readonly protocols: ReadonlyArray<string>;
  /** @default "10 seconds" */
  readonly openTimeout?: Duration.Input;
}

/** A WebSocket to a path of the server, such as `/api/data` for a `Data` connection. */
export const openWebSocket = (
  config: Checked<UrlConfig>,
  options: OpenWebSocketOptions,
): Effect.Effect<Socket.Socket, never, Socket.WebSocketConstructor> =>
  Socket.fromWebSocket(
    Effect.acquireRelease(
      Socket.WebSocketConstructor.use((makeWebSocket) =>
        Effect.try({
          try: () =>
            makeWebSocket(`${WebSocket.toWebSocketUrl(config.url)}${options.path}`, [
              ...options.protocols,
            ]),
          catch: (cause) =>
            new Socket.SocketError({
              reason: new Socket.SocketOpenError({ kind: "Unknown", cause }),
            }),
        }),
      ),
      (ws) => Effect.sync(() => ws.close(1000)),
    ),
    { openTimeout: options.openTimeout ?? "10 seconds", disableReconnects: true },
  );

const socketClosed = (cause: Socket.SocketError): TransportClosed =>
  new TransportClosed({ message: "the socket closed", cause });

/** A connection to the Rex server at `url`. It closes with the layer's scope. */
export const layer = (
  config: UrlConfig,
): Layer.Layer<RexConnection, ConnectError, Socket.WebSocketConstructor> =>
  Layer.effect(
    RexConnection,
    Effect.gen(function* () {
      const checked = yield* check(config);
      const socket = yield* Effect.mapError(
        WebSocket.openWebSocket(`${WebSocket.toWebSocketUrl(checked.url)}${CONTROL_PATH}`, {
          protocols: [CONTROL_SUBPROTOCOL],
          openTimeout: "10 seconds",
        }),
        (error) => handshakeError(closureOf(socketClosed(error))),
      );
      return yield* connect(
        {
          pull: Effect.mapError(socket.pull, socketClosed),
          write: (frame) => Effect.mapError(socket.write(frame), socketClosed),
          close: Effect.ignore(socket.close, { log: "Debug" }),
        },
        checked,
      );
    }).pipe(inTime(config)),
  );
