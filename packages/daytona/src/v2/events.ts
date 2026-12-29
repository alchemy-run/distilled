/**
 * Daytona sandbox events -- hand-written.
 *
 * A WebSocket that pushes sandbox state changes, per
 * `sandbox-events-protocol.json` (protocol version 1, subprotocol
 * `daytona.events.v1`) in the spec mirror:
 *
 *   1. mint a one-time ticket, `POST /events/{region}/ticket`
 *      (`Sandboxes.mintSandboxEventTicket`);
 *   2. open `GET /events/{region}` offering the subprotocols
 *      `daytona.events.v1` and `daytona.ticket.<ticket>`, so it works with
 *      any `WebSocket` (browsers and workerd included: no headers);
 *   3. send `subscribe` / `unsubscribe` frames, and read a `snapshot` per
 *      subscribed id, then `event`s, and `error`s.
 *
 * {@link connect} is the socket, as a layer; {@link sandboxEvents},
 * {@link subscribe}, {@link unsubscribe} and {@link ping} are operations on
 * it. The connection answers the server's `ping`s with `pong` itself, and
 * applies the protocol's version rule: a `snapshot` or `event` whose
 * `version` is below the one held for its id is dropped.
 *
 * @example
 * ```ts
 * import * as Events from "@distilled.cloud/daytona/v2/Events";
 *
 * const program = Events.sandboxEvents().pipe(
 *   Stream.takeUntil((f) => f.type === "event" && f.status === "running"),
 *   Stream.runDrain,
 *   Effect.provide(Events.connect({ initialSubscriptions: [{ id: sandbox.id }] })),
 * );
 * ```
 */

import * as Category from "@distilled.cloud/core/category";
import * as Duplex from "@distilled.cloud/core/duplex";
import type { ConfigError } from "@distilled.cloud/core/errors";
import { checkLabel } from "@distilled.cloud/core/protocol-http";
import { reveal } from "@distilled.cloud/core/redacted";
import * as Lite from "@distilled.cloud/core/schema-lite-typed";
import { closeOf, openWebSocket, toWebSocketUrl } from "@distilled.cloud/core/websocket";
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Rpc from "effect/rpc/Rpc";
import * as RpcGroup from "effect/rpc/RpcGroup";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import type * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { Credentials } from "./credentials.ts";
import type { TokenRequestFailed } from "./errors.ts";
import { mintSandboxEventTicket, type MintSandboxEventTicketError } from "./services/sandboxes.ts";

//#region Errors

/**
 * The sandbox events socket failed: the handshake was refused, the socket
 * closed with a code other than 1000 (`closeCode`: 1001 going away, 1008
 * policy, 1009 too big, 1013 try again later, 4401 credential no longer
 * valid), a frame could not be read or sent, or an argument was out of the
 * protocol's range (`code`).
 */
export class SandboxEventsError
  extends /*@__PURE__*/ Lite.TaggedError<SandboxEventsError>()("SandboxEventsError", {
    message: Lite.String,
    code: /*@__PURE__*/ Lite.optional(Lite.String),
    closeCode: /*@__PURE__*/ Lite.optional(Lite.Number),
  }).pipe(Category.withServerError) {}

//#endregion

//#region Protocol constants

/** The protocol version this module speaks. */
export const PROTOCOL_VERSION = 1;

/** The protocol's subprotocol, offered with the ticket's. */
export const SUBPROTOCOL = "daytona.events.v1";

/** The prefix of the subprotocol that carries the ticket. */
export const TICKET_SUBPROTOCOL_PREFIX = "daytona.ticket.";

/** At most this many ids go in one `subscribe` or `unsubscribe` frame. */
export const MAX_IDS_PER_FRAME = 1000;

/** The protocol's `max_frame_bytes`: no client frame's UTF-8 JSON is longer. */
export const MAX_FRAME_BYTES = 65_536;

/**
 * Frames {@link sandboxEvents} holds before its reader catches up; one more
 * fails the stream with `BUFFER_OVERFLOW` and closes the socket.
 */
export const EVENTS_BUFFER_SIZE = 1024;

/** The region of a sandbox id that carries no region tag (a bare UUID). */
export const UNTAGGED_REGION = "_";

/** The error codes an `error` frame carries. */
export const ERROR_CODES = ["NOT_FOUND", "LIMIT", "MALFORMED"] as const;

/** The close codes the server sends, and what each means. */
export const CLOSE_CODES = {
  1000: "normal close",
  1001: "going away: pong deadline missed or service restarting - reconnect",
  1008: "policy violation: malformed frames, frame-rate abuse, or a client unable to keep up",
  1009: "message too big - reconnect",
  1013: "try again later: authorization temporarily unavailable - reconnect",
  4401: "credential no longer valid - mint a new ticket before reconnecting",
} as const;

//#endregion

//#region States

/** The `status` values the server sends. */
export type WireSandboxState =
  | "queued"
  | "pending"
  | "assigned"
  | "booting"
  | "running"
  | "pausing"
  | "paused"
  | "stopping"
  | "stopped"
  | "deleting"
  | "deleted"
  | "failed"
  | "lost";

/** The state Daytona's SDKs decode a wire status to; `unknown` for any other. */
export type SdkSandboxState =
  | "queued"
  | "creating"
  | "starting"
  | "started"
  | "pausing"
  | "paused"
  | "stopping"
  | "stopped"
  | "destroying"
  | "destroyed"
  | "error"
  | "unknown";

/** The protocol's `sdk_state_decoding`. */
export const WIRE_TO_SDK_STATE: Readonly<Record<WireSandboxState, SdkSandboxState>> = {
  queued: "queued",
  pending: "creating",
  assigned: "creating",
  booting: "starting",
  running: "started",
  pausing: "pausing",
  paused: "paused",
  stopping: "stopping",
  stopped: "stopped",
  deleting: "destroying",
  deleted: "destroyed",
  failed: "error",
  lost: "error",
};

/** A wire status as the SDK state; `unknown` for one this SDK does not know. */
export const toSdkState = (status: string): SdkSandboxState =>
  Object.hasOwn(WIRE_TO_SDK_STATE, status)
    ? WIRE_TO_SDK_STATE[status as WireSandboxState]
    : "unknown";

/** The protocol's `wire_states` classes. */
export const WIRE_STATE_CLASSES = {
  in_progress: ["queued", "pending", "assigned", "booting"],
  live: ["running", "stopping", "deleting", "pausing"],
  rest: ["stopped", "paused"],
  terminal: ["deleted", "failed", "lost"],
} as const satisfies Record<string, ReadonlyArray<WireSandboxState>>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The region tag of a sandbox id, which picks the socket's region: the part
 * after the dash in `<base58>-<region tag>`, or `_` for an id with no tag
 * (a bare UUID, or no dash).
 */
export const extractRegionFromSandboxId = (sandboxId: string): string => {
  if (UUID.test(sandboxId)) return UNTAGGED_REGION;
  const dash = sandboxId.indexOf("-");
  return dash < 0 || dash === sandboxId.length - 1 ? UNTAGGED_REGION : sandboxId.slice(dash + 1);
};

//#endregion

//#region Client frames

/** One id of a `subscribe` frame. */
export interface SubscribeId {
  readonly id: string;
  /** The client has received a real snapshot or event for this id before. @default false */
  readonly known?: boolean;
}

export const SubscribeId: Schema.Codec<SubscribeId> = /*@__PURE__*/ Schema.Struct({
  id: Schema.String,
  known: /*@__PURE__*/ Schema.optionalKey(Schema.Boolean),
});

/** Register interest: a `snapshot` (or `error`) per id, then `event`s. Re-subscribing re-snapshots. */
export interface SubscribeFrame {
  readonly type: "subscribe";
  readonly ids: ReadonlyArray<SubscribeId>;
}

export const SubscribeFrame: Schema.Codec<SubscribeFrame> = /*@__PURE__*/ Schema.Struct({
  type: /*@__PURE__*/ Schema.Literal("subscribe"),
  ids: /*@__PURE__*/ Schema.Array(SubscribeId),
});

/** Drop interest; no reply. */
export interface UnsubscribeFrame {
  readonly type: "unsubscribe";
  readonly ids: ReadonlyArray<string>;
}

export const UnsubscribeFrame: Schema.Codec<UnsubscribeFrame> = /*@__PURE__*/ Schema.Struct({
  type: /*@__PURE__*/ Schema.Literal("unsubscribe"),
  ids: /*@__PURE__*/ Schema.Array(Schema.String),
});

/** A liveness ping, from either side; answered with `pong`. */
export interface PingFrame {
  readonly type: "ping";
}

export const PingFrame: Schema.Codec<PingFrame> = /*@__PURE__*/ Schema.Struct({
  type: /*@__PURE__*/ Schema.Literal("ping"),
});

/** The answer to a `ping`, from either side. */
export interface PongFrame {
  readonly type: "pong";
}

export const PongFrame: Schema.Codec<PongFrame> = /*@__PURE__*/ Schema.Struct({
  type: /*@__PURE__*/ Schema.Literal("pong"),
});

export type ClientFrame = SubscribeFrame | UnsubscribeFrame | PingFrame | PongFrame;

export const ClientFrame: Schema.Codec<ClientFrame> = /*@__PURE__*/ Schema.Union([
  SubscribeFrame,
  UnsubscribeFrame,
  PingFrame,
  PongFrame,
]);

//#endregion

//#region Server frames

/**
 * A sandbox's state. `status` is a {@link WireSandboxState}, or one newer
 * than this SDK ({@link toSdkState} reads it as `unknown`). `error` carries
 * the sandbox's error message when it has one.
 */
interface StateFrameFields {
  /** The id exactly as the client spelled it. */
  readonly id: string;
  readonly status: WireSandboxState | (string & {});
  /** Apply a frame whose version is at least the one held for its id. */
  readonly version: number;
  readonly error: string | null;
}

/** The state after a subscription is registered: one per accepted id per `subscribe`. */
export interface SnapshotFrame extends StateFrameFields {
  readonly type: "snapshot";
}

/** An updated state; intermediate states may be skipped for the latest. */
export interface EventFrame extends StateFrameFields {
  readonly type: "event";
}

const stateFields = {
  id: Schema.String,
  status: Schema.String,
  version: Schema.Number,
  error: /*@__PURE__*/ Schema.NullOr(Schema.String),
};

export const SnapshotFrame: Schema.Codec<SnapshotFrame> = /*@__PURE__*/ Schema.Struct({
  type: /*@__PURE__*/ Schema.Literal("snapshot"),
  ...stateFields,
});

export const EventFrame: Schema.Codec<EventFrame> = /*@__PURE__*/ Schema.Struct({
  type: /*@__PURE__*/ Schema.Literal("event"),
  ...stateFields,
});

export type ErrorCode = (typeof ERROR_CODES)[number];

/**
 * A refusal. With an `id`: that id got no snapshot (`NOT_FOUND`: unknown to
 * the caller, and `was_known` echoes the client's `known`; `LIMIT`: retry
 * it later; `MALFORMED`: not a sandbox id). With `id: null`: the whole frame
 * or socket (`LIMIT`: the inbound frame rate; `MALFORMED`: the frame was
 * rejected, and three in a row close the socket with 1008).
 */
export interface ErrorFrame {
  readonly type: "error";
  readonly id: string | null;
  readonly code: ErrorCode | (string & {});
  readonly message?: string;
  readonly was_known?: boolean;
}

export const ErrorFrame: Schema.Codec<ErrorFrame> = /*@__PURE__*/ Schema.Struct({
  type: /*@__PURE__*/ Schema.Literal("error"),
  id: /*@__PURE__*/ Schema.NullOr(Schema.String),
  code: Schema.String,
  message: /*@__PURE__*/ Schema.optionalKey(Schema.String),
  was_known: /*@__PURE__*/ Schema.optionalKey(Schema.Boolean),
});

export type ServerFrame = SnapshotFrame | EventFrame | ErrorFrame | PingFrame | PongFrame;

export const ServerFrame: Schema.Codec<ServerFrame> = /*@__PURE__*/ Schema.Union([
  SnapshotFrame,
  EventFrame,
  ErrorFrame,
  PingFrame,
  PongFrame,
]);

const SERVER_FRAME_TYPES: ReadonlySet<string> = /*@__PURE__*/ new Set([
  "snapshot",
  "event",
  "error",
  "ping",
  "pong",
]);

const FrameType = /*@__PURE__*/ Schema.fromJsonString(
  /*@__PURE__*/ Schema.Struct({ type: Schema.String }),
);

const decodeFrameType = /*@__PURE__*/ Schema.decodeUnknownOption(FrameType);
const decodeServerFrameJson = /*@__PURE__*/ Schema.decodeUnknownEffect(
  /*@__PURE__*/ Schema.fromJsonString(ServerFrame),
);

/**
 * A server frame's text as a {@link ServerFrame}; `Option.none()` for a
 * frame type this SDK does not know (the protocol may add some). A known
 * frame that does not match its schema, or text that is not a JSON object
 * with a string `type`, fails.
 */
export const decodeServerFrame = (
  text: string,
): Effect.Effect<Option.Option<ServerFrame>, SandboxEventsError> => {
  const type = decodeFrameType(text);
  if (Option.isNone(type)) {
    return Effect.fail(
      new SandboxEventsError({
        message: "Daytona sent a sandbox events frame that is not a JSON object with a `type`",
      }),
    );
  }
  if (!SERVER_FRAME_TYPES.has(type.value.type)) return Effect.succeed(Option.none());
  return decodeServerFrameJson(text).pipe(
    Effect.map(Option.some),
    Effect.mapError(
      (cause) =>
        new SandboxEventsError({
          message: `Daytona sent a malformed \`${type.value.type}\` frame: ${cause.message}`,
        }),
    ),
  );
};

const encodeClientFrameJson = /*@__PURE__*/ Schema.encodeEffect(
  /*@__PURE__*/ Schema.fromJsonString(ClientFrame),
);

/** A client frame as the text the socket sends. */
export const encodeClientFrame = (frame: ClientFrame): Effect.Effect<string, SandboxEventsError> =>
  encodeClientFrameJson(frame).pipe(
    Effect.mapError(
      (cause) =>
        new SandboxEventsError({
          message: `Cannot encode a \`${frame.type}\` frame: ${cause.message}`,
          code: "INVALID_FRAME",
        }),
    ),
  );

//#endregion

//#region Version rule

/**
 * The protocol's version rule: apply a `snapshot` or `event` when its
 * `version` is at least the one held for its id, and drop it when lower.
 * An equal version is applied, since a later frame at the same version may
 * correct a provisional status. Other frames always pass.
 */
export const makeVersionFilter = () => {
  const versions = new Map<string, number>();
  return {
    /** Whether to apply `frame`; records its version when it is applied. */
    accept: (frame: ServerFrame): boolean => {
      if (frame.type !== "snapshot" && frame.type !== "event") return true;
      const held = versions.get(frame.id);
      if (held !== undefined && frame.version < held) return false;
      versions.set(frame.id, frame.version);
      return true;
    },
    /** Whether a real snapshot or event was applied for `id`: its `known`. */
    known: (id: string): boolean => versions.has(id),
    /** Forget `id`, as after an unsubscribe. */
    forget: (id: string): void => {
      versions.delete(id);
    },
  };
};

//#endregion

//#region Connection

export interface ConnectSandboxEventsOptions {
  /**
   * The socket's region tag. Default: the tag of the first initial
   * subscription's id ({@link extractRegionFromSandboxId}), else `_`. The
   * server accepts any sandbox the caller can see on any region's socket.
   */
  readonly region?: string;
  /** Ids to subscribe to as soon as the socket opens. */
  readonly initialSubscriptions?: ReadonlyArray<SubscribeId>;
}

export type ConnectSandboxEventsError =
  | SandboxEventsError
  | MintSandboxEventTicketError
  | ConfigError
  | TokenRequestFailed;

const textDecoder = /*@__PURE__*/ new TextDecoder();
const textEncoder = /*@__PURE__*/ new TextEncoder();

const socketFailure = (error: Socket.SocketError): SandboxEventsError => {
  const closeCode = closeOf(error)?.code;
  const meaning =
    closeCode !== undefined && Object.hasOwn(CLOSE_CODES, closeCode)
      ? `: ${CLOSE_CODES[closeCode as keyof typeof CLOSE_CODES]}`
      : "";
  return new SandboxEventsError({
    message: `Daytona sandbox events socket failed (${error.message})${meaning}`,
    ...(closeCode !== undefined ? { closeCode } : {}),
  });
};

const frameBytes = (frame: ClientFrame): number =>
  // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- a frame holds its type and the caller's ids: strings and a boolean by their types (`SubscribeId`), which always serialize
  textEncoder.encode(JSON.stringify(frame)).byteLength;

/**
 * `items` as the frames `frameOf` makes of them, each with at most
 * {@link MAX_IDS_PER_FRAME} ids and at most {@link MAX_FRAME_BYTES} bytes of
 * UTF-8 JSON. An item too large for a frame of its own fails with
 * `FRAME_TOO_LARGE`.
 */
const batches = <A>(
  items: ReadonlyArray<A>,
  frameOf: (batch: ReadonlyArray<A>) => ClientFrame,
): Effect.Effect<Array<Array<A>>, SandboxEventsError> =>
  Effect.suspend(() => {
    const out: Array<Array<A>> = [];
    let batch: Array<A> = [];
    // The frame's bytes without ids, then each id's bytes and a comma.
    const empty = frameBytes(frameOf([]));
    let size = empty;
    for (const item of items) {
      const itemBytes = frameBytes(frameOf([item])) - empty;
      if (empty + itemBytes > MAX_FRAME_BYTES) {
        return Effect.fail(
          new SandboxEventsError({
            message: `A sandbox events id does not fit in one ${MAX_FRAME_BYTES}-byte frame`,
            code: "FRAME_TOO_LARGE",
          }),
        );
      }
      const added = itemBytes + (batch.length > 0 ? 1 : 0);
      if (batch.length >= MAX_IDS_PER_FRAME || size + added > MAX_FRAME_BYTES) {
        out.push(batch);
        batch = [];
        size = empty;
      }
      size += itemBytes + (batch.length > 0 ? 1 : 0);
      batch.push(item);
    }
    if (batch.length > 0) out.push(batch);
    return Effect.succeed(out);
  });

/** The events URL: `apiBaseUrl` (any base path kept) + `/events/{region}`, as `ws(s)://`. */
export const sandboxEventsUrl = (apiBaseUrl: string, region: string): string =>
  `${toWebSocketUrl(apiBaseUrl.replace(/\/+$/, ""))}/events/${encodeURIComponent(region.toWellFormed())}`;

/** ASCII C0/DEL control characters (0x00-0x1f, 0x7f). */
const hasControl = (value: string): boolean => {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
};

const protocol = {
  notifications: /*@__PURE__*/ RpcGroup.make(
    Rpc.make("subscribe", { payload: SubscribeFrame }),
    Rpc.make("unsubscribe", { payload: UnsubscribeFrame }),
    Rpc.make("ping", { payload: PingFrame }),
  ),
  events: /*@__PURE__*/ RpcGroup.make(Rpc.make("frame", { payload: ServerFrame })),
  asks: /*@__PURE__*/ RpcGroup.make(Rpc.make("ping")),
};

/** `accept` drops a frame that is older than one already seen. */
const wire = (accept: (frame: ServerFrame) => boolean): Duplex.Wire<SandboxEventsError> => {
  let pings = 0;
  return {
    encode: (message) =>
      encodeClientFrame(
        message._tag === "Notification" ? (message.payload as ClientFrame) : { type: "pong" },
      ),
    decode: (message) =>
      Effect.map(
        decodeServerFrame(typeof message === "string" ? message : textDecoder.decode(message)),
        (decoded) => {
          if (Option.isNone(decoded)) return [];
          const frame = decoded.value;
          if (frame.type === "ping") {
            pings += 1;
            return [{ _tag: "Request", id: pings, method: "ping", payload: null }];
          }
          return accept(frame) ? [{ _tag: "Notification", method: "frame", payload: frame }] : [];
        },
      ),
  };
};

/** An open sandbox events socket; {@link connect} opens it. */
export class SandboxEventsConnection
  extends /*@__PURE__*/ Context.Service<
    SandboxEventsConnection,
    {
      /** The region tag the socket was opened with. */
      readonly region: string;
      readonly events: Stream.Stream<ServerFrame, SandboxEventsError>;
      readonly subscribe: (
        ids: ReadonlyArray<string | SubscribeId>,
      ) => Effect.Effect<void, SandboxEventsError>;
      readonly unsubscribe: (ids: ReadonlyArray<string>) => Effect.Effect<void, SandboxEventsError>;
      readonly ping: Effect.Effect<void, SandboxEventsError>;
      readonly close: Effect.Effect<void, SandboxEventsError>;
    }
  >()("DaytonaSandboxEventsConnection") {}

const openSandboxEvents = (
  options: ConnectSandboxEventsOptions,
): Effect.Effect<
  SandboxEventsConnection["Service"],
  ConnectSandboxEventsError,
  Credentials | HttpClient.HttpClient | Socket.WebSocketConstructor | Scope.Scope
> =>
  Effect.gen(function* () {
    const first = options.initialSubscriptions?.[0];
    const region =
      options.region ??
      (first === undefined ? UNTAGGED_REGION : extractRegionFromSandboxId(first.id));
    const notASegment = new SandboxEventsError({
      message: `A sandbox events region tag must be one path segment, got ${JSON.stringify(String(region))}`,
      code: "INVALID_REGION",
    });
    if (/[/?#]/.test(region) || hasControl(region)) return yield* notASegment;
    yield* checkLabel("region", region).pipe(Effect.mapError(() => notASegment));
    const creds = yield* Effect.flatten(Credentials);
    // Mint with the snapshot whose endpoint the socket opens on.
    const ticket = yield* mintSandboxEventTicket({ region }).pipe(
      Effect.provideService(Credentials, Effect.succeed(creds)),
    );
    const ticketValue = reveal(ticket.ticket);
    const socket = yield* openWebSocket(sandboxEventsUrl(creds.apiBaseUrl, region), {
      protocols: [ticket.subprotocol, `${TICKET_SUBPROTOCOL_PREFIX}${ticketValue}`],
    }).pipe(Effect.mapError(socketFailure));
    const filter = makeVersionFilter();
    const connection = yield* Duplex.open({
      protocol,
      wire: wire(filter.accept),
      transport: {
        pull: Effect.mapError(socket.pull, (error) =>
          closeOf(error)?.code === 1000 ? Cause.Done() : socketFailure(error),
        ),
        write: (frame) => Effect.mapError(socket.write(frame), socketFailure),
        close: Effect.ignore(socket.close, { log: "Debug" }),
      },
      handlers: { ping: () => Effect.void },
      eventBuffer: EVENTS_BUFFER_SIZE,
      closeOnOverflow: true,
      onInvalid: ({ method, cause }) =>
        new SandboxEventsError({
          message: `A sandbox events \`${method}\` frame does not match its schema: ${String(cause)}`,
          code: "INVALID_FRAME",
        }),
      onClosed: () =>
        new SandboxEventsError({ message: "The sandbox events socket is closed", closeCode: 1000 }),
      onOverflow: () =>
        new SandboxEventsError({
          message: `The sandbox events stream fell ${EVENTS_BUFFER_SIZE} frames behind; read \`sandboxEvents\` as they arrive`,
          code: "BUFFER_OVERFLOW",
        }),
    });

    const subscribe = (ids: ReadonlyArray<string | SubscribeId>) =>
      Effect.flatMap(
        batches(
          ids.map((entry) => {
            const id = typeof entry === "string" ? entry : entry.id;
            const known = typeof entry === "string" ? undefined : entry.known;
            return { id, known: known ?? filter.known(id) };
          }),
          (batch) => ({ type: "subscribe", ids: batch }),
        ),
        (frames) =>
          Effect.forEach(
            frames,
            (frame) => connection.notify("subscribe", { type: "subscribe", ids: frame }),
            { discard: true },
          ),
      );

    const unsubscribe = (ids: ReadonlyArray<string>) =>
      Effect.flatMap(
        batches(ids, (batch) => ({ type: "unsubscribe", ids: batch })),
        (frames) =>
          Effect.forEach(
            frames,
            (frame) =>
              Effect.tap(
                connection.notify("unsubscribe", { type: "unsubscribe", ids: frame }),
                () => Effect.sync(() => frame.forEach(filter.forget)),
              ),
            { discard: true },
          ),
      );

    if (options.initialSubscriptions !== undefined && options.initialSubscriptions.length > 0) {
      yield* subscribe(options.initialSubscriptions);
    }

    return {
      region,
      events: connection.events("frame"),
      subscribe,
      unsubscribe,
      ping: connection.notify("ping", { type: "ping" }),
      close: Effect.mapError(socket.close, socketFailure),
    };
  });

/**
 * A sandbox events socket: it mints a ticket for `region`, opens
 * `/events/{region}` with it, and subscribes to `initialSubscriptions`. The
 * socket is open when the layer is built, so a refused ticket fails there; it
 * closes with the layer's scope. Needs a `Socket.WebSocketConstructor`.
 */
export const connect = (
  options: ConnectSandboxEventsOptions = {},
): Layer.Layer<
  SandboxEventsConnection,
  ConnectSandboxEventsError,
  Credentials | HttpClient.HttpClient | Socket.WebSocketConstructor
> => Layer.effect(SandboxEventsConnection, openSandboxEvents(options));

//#endregion

//#region Operations

/**
 * `snapshot`, `event`, `error` and `pong` frames, in arrival order, with
 * stale versions dropped; server `ping`s are answered as they arrive,
 * read or not, and not emitted. Up to {@link EVENTS_BUFFER_SIZE} frames
 * wait for a reader; one more fails it with `BUFFER_OVERFLOW`. It ends on
 * a 1000 close (or {@link close}) and fails with {@link SandboxEventsError}
 * on any other. Consume it once.
 */
export const sandboxEvents = (): Stream.Stream<
  ServerFrame,
  SandboxEventsError,
  SandboxEventsConnection
> => Stream.unwrap(SandboxEventsConnection.use((connection) => Effect.succeed(connection.events)));

/**
 * Subscribe to `ids`, in frames of at most {@link MAX_IDS_PER_FRAME} ids
 * and {@link MAX_FRAME_BYTES} bytes (`FRAME_TOO_LARGE` for an id that fits
 * no frame). An id's `known` defaults to whether this connection applied a
 * snapshot or event for it.
 */
export const subscribe = (input: {
  readonly ids: ReadonlyArray<string | SubscribeId>;
}): Effect.Effect<void, SandboxEventsError, SandboxEventsConnection> =>
  SandboxEventsConnection.use((connection) => connection.subscribe(input.ids));

/** Unsubscribe from `ids`, batched as {@link subscribe} does; no reply. */
export const unsubscribe = (input: {
  readonly ids: ReadonlyArray<string>;
}): Effect.Effect<void, SandboxEventsError, SandboxEventsConnection> =>
  SandboxEventsConnection.use((connection) => connection.unsubscribe(input.ids));

/** Send a `ping`; the server answers `pong`. */
export const ping = (): Effect.Effect<void, SandboxEventsError, SandboxEventsConnection> =>
  SandboxEventsConnection.use((connection) => connection.ping);

/** Close the socket (1000) now, before the layer's scope does. */
export const close = (): Effect.Effect<void, SandboxEventsError, SandboxEventsConnection> =>
  SandboxEventsConnection.use((connection) => connection.close);

//#endregion
