/**
 * Destination tunnels: TCP out of a macOS instance's guest, dialed by the
 * client -- hand-written.
 *
 * `{apiUrl}/tunnel` lets code in the guest reach destinations the client
 * dials, as `MacosClient.startTunnel` in Limrun's TypeScript SDK does
 * (protocol version 1). The client sends `start` with its selectors: exact
 * routes (`localhost:3000`, `10.0.0.5:5432`), which the instance listens on
 * inside the guest, and domains (`api.example.com`, `*.example.com`), which
 * the guest resolves to addresses the tunnel serves. The instance answers
 * `ready`, or `error` with a code, and from then on:
 *
 *   `open`          the guest connected; the client dials `host:port` over
 *                   `transport` (`tcp`, or `tls` with a server name and ALPN)
 *                   and answers `openOk` or `openFail` with a reason
 *   binary frames   a 4-byte big-endian connection id, then a non-empty payload
 *   `fin`           one side finished sending (a half-close)
 *   `reset`         the connection is gone
 *   `windowUpdate`  more bytes the receiver accepts: each side may send only
 *                   as many bytes as the other granted in `open`/`openOk`
 *                   plus every later increment
 *
 * Control messages are JSON text frames. One tunnel serves an instance at a
 * time; `GET {apiUrl}/tunnel/status` and `DELETE {apiUrl}/tunnel/{tunnelId}`
 * are plain HTTP.
 *
 * {@link connect} is the tunnel, as a layer, and `dial` is the caller's answer
 * to each `open`; {@link status} and {@link done} are operations on it.
 *
 * The caller supplies `dial`, so nothing here opens a socket of its own: on
 * Workers it can use `connect()` from `cloudflare:sockets`, on Node a
 * `net.Socket`, or it can answer in memory.
 */

import * as CoreSchema from "@distilled.cloud/core/schema-lite-typed";
import type * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as FiberSet from "effect/FiberSet";
import * as Latch from "effect/Latch";
import * as Layer from "effect/Layer";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import { LimrunParseError } from "./errors.ts";
import {
  GuestSocketError,
  openGuestSocket,
  type GuestSocketContext,
  type GuestSocketOpenError,
} from "./guest-socket.ts";

/** The instance refused or ended the tunnel session with an `error` code. */
export class DestinationTunnelRefused
  extends /*@__PURE__*/ CoreSchema.TaggedError<DestinationTunnelRefused>()(
    "DestinationTunnelRefused",
    {
      message: CoreSchema.String,
      /** `unsupported_version`, `invalid_message`, `invalid_selector`, `already_active`, `unavailable` or `internal`. */
      code: CoreSchema.String,
    },
  ) {}

/**
 * `dial` could not reach a destination, or a dialed connection failed. The
 * `reason` goes to the instance in `openFail` or `reset`.
 */
export class DestinationDialFailed
  extends /*@__PURE__*/ CoreSchema.TaggedError<DestinationDialFailed>()("DestinationDialFailed", {
    message: CoreSchema.String,
    /**
     * `dns_not_found`, `dns_temporary_failure`, `connection_refused`,
     * `connection_reset`, `connection_timed_out`, `unreachable`,
     * `permission_denied`, `resource_exhausted`, `tls_handshake_failed`,
     * `tls_validation_failed`, `tls_protocol_error`, `cancelled` or `internal`.
     */
    reason: CoreSchema.String,
    /** The OS error code, such as `ECONNREFUSED`. */
    osCode: /*@__PURE__*/ CoreSchema.optional(CoreSchema.String),
  }) {}

/** Why a destination tunnel did not start. */
export type DestinationTunnelOpenError =
  | GuestSocketOpenError
  | DestinationTunnelRefused
  | LimrunParseError
  | GuestSocketError;

/** Why a running destination tunnel ended. */
export type DestinationTunnelError = DestinationTunnelRefused | GuestSocketError | LimrunParseError;

export type DestinationTransport =
  | { readonly type: "tcp" }
  | {
      readonly type: "tls";
      readonly serverName: string;
      readonly alpnProtocols: ReadonlyArray<string>;
    };

/** A connection the guest opened, for `dial` to reach. */
export interface DialTarget {
  readonly connectionId: number;
  /** `selector-<n>`, the n-th selector of the request. */
  readonly selectorId: string;
  readonly host: string;
  readonly port: number;
  readonly transport: DestinationTransport;
}

/** A connection `dial` opened. It closes with the scope `dial` ran in. */
export interface DialedConnection {
  /** The bytes the destination sends, until it finishes sending. */
  readonly read: Stream.Stream<Uint8Array, DestinationDialFailed>;
  readonly write: (bytes: Uint8Array) => Effect.Effect<void, DestinationDialFailed>;
  /** Finishes sending to the destination; reading continues. */
  readonly end: Effect.Effect<void, DestinationDialFailed>;
  /** The ALPN protocol a TLS dial negotiated. */
  readonly alpnProtocol?: string;
  readonly remoteAddress?: string;
}

export interface DestinationTunnelRequest {
  /**
   * Up to 10 exact routes (`host:port`) and up to 64 domains (`name`,
   * `*.name`). The instance checks them and refuses the tunnel with
   * `invalid_selector`.
   */
  readonly selectors: ReadonlyArray<string>;
  /** Answers each connection the guest opens: with the connection it dialed, or with why it could not. */
  readonly dial: (
    target: DialTarget,
  ) => Effect.Effect<DialedConnection, DestinationDialFailed, Scope.Scope>;
  /** Bytes each connection may receive before it grants more. @default 1048576 */
  readonly window?: number;
  /** The private tunnel this session serves; the instance echoes it in its status. */
  readonly name?: string;
  /** Whether relayed bytes reset the instance's inactivity timeout. @default true */
  readonly resetsInactivityTimeout?: boolean;
  /** How long `dial` may take before the guest's connection fails. @default "10 seconds" */
  readonly dialTimeout?: Duration.Input;
}

export const SelectorReport = Schema.Struct({
  id: Schema.String,
  kind: Schema.String,
  value: Schema.String,
  binds: Schema.optional(
    Schema.Array(
      Schema.Struct({
        address: Schema.String,
        status: Schema.String,
        osCode: Schema.optional(Schema.String),
      }),
    ),
  ),
});
export type SelectorReport = typeof SelectorReport.Type;

/** A running tunnel, as the instance acknowledged it. */
export interface DestinationTunnelStatus {
  readonly tunnelId: string;
  /** The selectors as the instance acknowledged them, with what each bound in the guest. */
  readonly selectors: ReadonlyArray<SelectorReport>;
  readonly configHash: string;
}

/** A running destination tunnel; {@link connect} starts it. */
export class DestinationTunnel
  extends /*@__PURE__*/ Context.Service<
    DestinationTunnel,
    DestinationTunnelStatus & { readonly done: Effect.Effect<never, DestinationTunnelError> }
  >()("LimrunDestinationTunnel") {}

const ConnectionId = Schema.Number;

const ServerMessage = Schema.Union([
  Schema.Struct({
    type: Schema.Literal("ready"),
    version: Schema.Number,
    tunnelId: Schema.String,
    selectors: Schema.Array(SelectorReport),
    configHash: Schema.String,
    name: Schema.optional(Schema.String),
  }),
  Schema.Struct({
    type: Schema.Literal("open"),
    connId: ConnectionId,
    selectorId: Schema.String,
    host: Schema.String,
    port: Schema.Number,
    transport: Schema.Union([
      Schema.Struct({ type: Schema.Literal("tcp") }),
      Schema.Struct({
        type: Schema.Literal("tls"),
        serverName: Schema.String,
        alpnProtocols: Schema.Array(Schema.String),
      }),
    ]),
    window: Schema.Number,
  }),
  Schema.Struct({ type: Schema.Literal("fin"), connId: ConnectionId }),
  Schema.Struct({
    type: Schema.Literal("reset"),
    connId: ConnectionId,
    reason: Schema.String,
    osCode: Schema.optional(Schema.String),
  }),
  Schema.Struct({
    type: Schema.Literal("windowUpdate"),
    connId: ConnectionId,
    increment: Schema.Number,
  }),
  Schema.Struct({ type: Schema.Literal("error"), code: Schema.String }),
]);
type ServerMessage = typeof ServerMessage.Type;
type ReadyMessage = Extract<ServerMessage, { type: "ready" }>;
type OpenMessage = Extract<ServerMessage, { type: "open" }>;

const decodeServerMessage = Schema.decodeUnknownEffect(Schema.fromJsonString(ServerMessage));

const PROTOCOL_VERSION = 1;
const DEFAULT_WINDOW = 1024 * 1024;
const HANDSHAKE_TIMEOUT = "15 seconds";
const DEFAULT_DIAL_TIMEOUT = "10 seconds";
const DISABLED_INSPECTION = {
  enabled: false,
  captureBodies: false,
  maxBodyBytes: 10 * 1024 * 1024,
  persist: false,
  ttlSeconds: 72 * 60 * 60,
};

interface Flow {
  open: boolean;
  remoteEnded: boolean;
  sendCredit: number;
  readonly credit: Latch.Latch;
  readonly inbound: Queue.Queue<Uint8Array, Cause.Done>;
  fiber?: Fiber.Fiber<void>;
}

const routeOf = (value: string) => {
  const colon = value.lastIndexOf(":");
  return {
    host: value.slice(0, colon).replace(/^\[(.*)\]$/, "$1"),
    port: Number(value.slice(colon + 1)),
  };
};

const domainMatches = (pattern: string, host: string) => {
  const candidate = host.toLowerCase();
  if (!pattern.startsWith("*.")) return candidate === pattern;
  const base = pattern.slice(2);
  return candidate.length > base.length + 1 && candidate.endsWith(`.${base}`);
};

const selectorAllows = (selectors: ReadonlyArray<SelectorReport>, open: OpenMessage) => {
  const selector = selectors.find((candidate) => candidate.id === open.selectorId);
  if (selector === undefined || open.port === 53) return false;
  if (selector.kind === "route") {
    const route = routeOf(selector.value);
    return route.host === open.host && route.port === open.port;
  }
  return selector.kind === "domain" && domainMatches(selector.value, open.host);
};

const dataFrame = (id: number, payload: Uint8Array): Uint8Array => {
  const frame = new Uint8Array(4 + payload.length);
  new DataView(frame.buffer).setUint32(0, id, false);
  frame.set(payload, 4);
  return frame;
};

const start = (
  request: DestinationTunnelRequest,
): Effect.Effect<
  DestinationTunnel["Service"],
  DestinationTunnelOpenError,
  Scope.Scope | GuestSocketContext
> =>
  Effect.gen(function* () {
    const window = request.window ?? DEFAULT_WINDOW;
    const socket = yield* openGuestSocket("/tunnel");
    const flowFibers = yield* FiberSet.make<void, never>();
    const flows = new Map<number, Flow>();
    const ready = yield* Deferred.make<ReadyMessage, DestinationTunnelError>();
    const ended = yield* Deferred.make<never, DestinationTunnelError>();
    let acknowledged: ReadonlyArray<SelectorReport> = [];

    const send = (message: Readonly<Record<string, unknown>>) =>
      // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- a message is built in this function from constants, connection ids and the caller's `selectors`, `window` and `name`: strings, numbers and booleans by their types (`DestinationTunnelRequest`), which always serialize
      socket.write(JSON.stringify(message));

    const reset = (connId: number, reason: string, osCode?: string) =>
      send({ type: "reset", connId, reason, ...(osCode === undefined ? {} : { osCode }) });

    const sendWithCredit = (
      connId: number,
      flow: Flow,
      chunk: Uint8Array,
    ): Effect.Effect<void, GuestSocketError> =>
      Effect.gen(function* () {
        let rest = chunk;
        while (rest.length > 0) {
          if (flow.sendCredit === 0) {
            yield* flow.credit.close;
            yield* flow.credit.await;
            continue;
          }
          const portion = rest.subarray(0, flow.sendCredit);
          rest = rest.subarray(portion.length);
          flow.sendCredit -= portion.length;
          yield* socket.write(dataFrame(connId, portion));
        }
      });

    const runFlow = (open: OpenMessage, flow: Flow) =>
      Effect.scoped(
        Effect.gen(function* () {
          const target: DialTarget = {
            connectionId: open.connId,
            selectorId: open.selectorId,
            host: open.host,
            port: open.port,
            transport: open.transport,
          };
          const dialed = yield* request.dial(target).pipe(
            Effect.timeoutOrElse({
              duration: request.dialTimeout ?? DEFAULT_DIAL_TIMEOUT,
              orElse: () =>
                Effect.fail(
                  new DestinationDialFailed({
                    reason: "connection_timed_out",
                    message: `dialing ${open.host}:${open.port} timed out`,
                  }),
                ),
            }),
            Effect.tapError((failure) =>
              send({
                type: "openFail",
                connId: open.connId,
                reason: failure.reason,
                ...(failure.osCode === undefined ? {} : { osCode: failure.osCode }),
              }),
            ),
          );
          flow.open = true;
          yield* send({
            type: "openOk",
            connId: open.connId,
            transport: {
              type: open.transport.type,
              ...(dialed.alpnProtocol === undefined ? {} : { alpnProtocol: dialed.alpnProtocol }),
              ...(dialed.remoteAddress === undefined
                ? {}
                : { remoteAddress: dialed.remoteAddress }),
            },
            window,
          });

          let delivered = 0;
          const outbound = dialed.read.pipe(
            Stream.runForEach((chunk) => sendWithCredit(open.connId, flow, chunk)),
            Effect.andThen(send({ type: "fin", connId: open.connId })),
          );
          const inbound = Stream.fromQueue(flow.inbound).pipe(
            Stream.runForEach((bytes) =>
              Effect.gen(function* () {
                yield* dialed.write(bytes);
                delivered += bytes.length;
                if (delivered >= Math.ceil(window / 2)) {
                  const increment = delivered;
                  delivered = 0;
                  yield* send({ type: "windowUpdate", connId: open.connId, increment });
                }
              }),
            ),
            Effect.andThen(dialed.end),
          );
          yield* Effect.all([outbound, inbound], { concurrency: 2, discard: true }).pipe(
            Effect.tapError((failure) =>
              failure._tag === "DestinationDialFailed"
                ? reset(open.connId, "connection_error", failure.osCode)
                : Effect.void,
            ),
          );
        }),
      ).pipe(
        Effect.ignore({ log: "Debug" }),
        Effect.ensuring(Effect.sync(() => flows.delete(open.connId))),
      );

    const onOpen = (open: OpenMessage) =>
      Effect.gen(function* () {
        if (flows.has(open.connId)) return yield* reset(open.connId, "protocol_error");
        if (!selectorAllows(acknowledged, open)) {
          return yield* send({
            type: "openFail",
            connId: open.connId,
            reason: "selector_not_allowed",
          });
        }
        const flow: Flow = {
          open: false,
          remoteEnded: false,
          sendCredit: open.window,
          credit: yield* Latch.make(true),
          inbound: yield* Queue.unbounded<Uint8Array, Cause.Done>(),
        };
        flows.set(open.connId, flow);
        flow.fiber = yield* FiberSet.run(flowFibers, runFlow(open, flow), {
          startImmediately: false,
        });
      });

    const onControl = (message: ServerMessage): Effect.Effect<void, DestinationTunnelError> =>
      Effect.gen(function* () {
        const isReady = yield* Deferred.isDone(ready);
        if (message.type === "error") {
          return yield* Effect.fail(
            new DestinationTunnelRefused({
              code: message.code,
              message: `the instance ended the destination tunnel: ${message.code}`,
            }),
          );
        }
        if (message.type === "ready") {
          if (isReady || message.version !== PROTOCOL_VERSION) {
            return yield* Effect.fail(
              new LimrunParseError({ body: message, cause: "unexpected ready message" }),
            );
          }
          acknowledged = message.selectors;
          yield* Deferred.succeed(ready, message);
          return;
        }
        if (!isReady) {
          return yield* Effect.fail(
            new LimrunParseError({ body: message, cause: `${message.type} before ready` }),
          );
        }
        switch (message.type) {
          case "open":
            return yield* onOpen(message);
          case "fin": {
            const flow = flows.get(message.connId);
            if (flow === undefined || !flow.open || flow.remoteEnded) {
              return yield* reset(message.connId, "protocol_error");
            }
            flow.remoteEnded = true;
            yield* Queue.end(flow.inbound);
            return;
          }
          case "windowUpdate": {
            const flow = flows.get(message.connId);
            if (flow === undefined) return;
            flow.sendCredit += message.increment;
            yield* flow.credit.open;
            return;
          }
          case "reset": {
            const flow = flows.get(message.connId);
            flows.delete(message.connId);
            if (flow?.fiber !== undefined) yield* Effect.forkDetach(Fiber.interrupt(flow.fiber));
            return;
          }
        }
      });

    const onData = (frame: Uint8Array) =>
      Effect.gen(function* () {
        if (!(yield* Deferred.isDone(ready)) || frame.length <= 4) {
          return yield* Effect.fail(
            new LimrunParseError({ body: frame.length, cause: "unexpected tunnel data frame" }),
          );
        }
        const connId = new DataView(frame.buffer, frame.byteOffset, 4).getUint32(0, false);
        const flow = flows.get(connId);
        if (flow === undefined || !flow.open || flow.remoteEnded) {
          return yield* reset(connId, "protocol_error");
        }
        yield* Queue.offer(flow.inbound, frame.subarray(4));
      });

    yield* Effect.gen(function* () {
      while (true) {
        const frames = yield* socket.pull;
        for (const frame of frames) {
          if (typeof frame === "string") {
            const message = yield* decodeServerMessage(frame).pipe(
              Effect.mapError((cause) => new LimrunParseError({ body: frame, cause })),
            );
            yield* onControl(message);
          } else {
            yield* onData(frame);
          }
        }
      }
    }).pipe(
      Effect.catch((error: DestinationTunnelError) =>
        Effect.gen(function* () {
          yield* FiberSet.clear(flowFibers);
          yield* Deferred.fail(ready, error);
          yield* Deferred.fail(ended, error);
        }),
      ),
      Effect.forkScoped,
    );

    yield* send({
      type: "start",
      version: PROTOCOL_VERSION,
      selectors: request.selectors,
      inspection: DISABLED_INSPECTION,
      window,
      ...(request.name === undefined ? {} : { name: request.name }),
      ...(request.resetsInactivityTimeout === false ? { resetsInactivityTimeout: false } : {}),
    });

    const started = yield* Deferred.await(ready).pipe(
      Effect.timeoutOrElse({
        duration: HANDSHAKE_TIMEOUT,
        orElse: () =>
          Effect.fail(
            new GuestSocketError({
              path: socket.path,
              message: `the destination tunnel was not ready within ${HANDSHAKE_TIMEOUT}`,
            }),
          ),
      }),
    );

    return {
      tunnelId: started.tunnelId,
      selectors: started.selectors,
      configHash: started.configHash,
      done: Deferred.await(ended),
    };
  });

/**
 * A destination tunnel on the instance on the fiber's `InstanceConnection`.
 * It is ready when the layer is built, and stops with the layer's scope. Each
 * connection the guest makes to a selector runs `dial` and relays bytes both
 * ways under the protocol's flow control.
 */
export const connect = (
  request: DestinationTunnelRequest,
): Layer.Layer<DestinationTunnel, DestinationTunnelOpenError, GuestSocketContext> =>
  Layer.effect(DestinationTunnel, start(request));

/** The tunnel's id, and its selectors with what each bound in the guest. */
export const status = (): Effect.Effect<DestinationTunnelStatus, never, DestinationTunnel> =>
  DestinationTunnel.use(({ tunnelId, selectors, configHash }) =>
    Effect.succeed({ tunnelId, selectors, configHash }),
  );

/** Waits until the tunnel ends, and fails with why. */
export const done = (): Effect.Effect<never, DestinationTunnelError, DestinationTunnel> =>
  DestinationTunnel.use((tunnel) => tunnel.done);
