/**
 * What the generated Rex operations share -- hand-written: the connection's
 * service, and how a refusal fails.
 */

import type * as Duplex from "@distilled.cloud/core/duplex";
import type { InvalidInput } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as Redacted from "effect/Redacted";
import type * as Scope from "effect/Scope";
import type * as Stream from "effect/Stream";
import {
  type ProtocolViolation,
  type RexEventDecodeError,
  type RexEventsDropped,
  type RexParseError,
  type RexServiceError,
  RexServiceErrors,
  Timeout,
  type TransportClosed,
  UnknownRexError,
} from "./errors.ts";

export type { RexEventDecodeError };

/** Another way to reach the server, as its welcome lists them. */
export interface Carrier {
  readonly carrier: string;
  readonly port: number;
  readonly alpn: ReadonlyArray<string>;
}

/** What the server said about itself and this client when the connection opened. */
export interface Welcome {
  readonly protocol: string;
  readonly clientId: string | undefined;
  readonly reconnectToken: Redacted.Redacted<string> | undefined;
  readonly resumed: boolean;
  readonly maxMessageBytes: number;
  readonly features: ReadonlyArray<string>;
  readonly carriers: ReadonlyArray<Carrier>;
  readonly apiRevision: number;
  readonly apiServerRevision: number;
  readonly apiMinRevision: number;
}

/** An event as Rex sent it. `seq` orders it among the other events and the replies. */
export interface RawEvent {
  readonly seq: number;
  readonly payload: unknown;
}

/** A refusal, as Rex sends it. */
export interface WireError {
  readonly code: string;
  readonly message: string;
  readonly status: number;
}

/**
 * The reply to a raw request. The state it describes includes every event up
 * to `seq`.
 */
export type RawResponse = { readonly seq: number } & (
  | { readonly _tag: "Success"; readonly value: unknown }
  | { readonly _tag: "Failure"; readonly error: WireError }
);

/** What a raw request fails with. A refusal is a {@link RawResponse}. */
export type RequestError = ProtocolViolation | TransportClosed | InvalidInput;

/** What ends an event stream. */
export type EventStreamError = TransportClosed | RexEventsDropped;

/** What every Rex operation fails with. */
export type RexOpError = RexServiceError | UnknownRexError | RexParseError | RequestError;

/** Every failure of a connection. */
export type RexConnectionError = RexOpError | RexEventDecodeError | EventStreamError;

export interface Connection extends Duplex.Connection<RexConnectionError> {
  readonly welcome: Welcome;
  readonly request: (type: string, payload: unknown) => Effect.Effect<RawResponse, RequestError>;
  /**
   * Subscribes to the server's events: all of them, in the server's order,
   * from here until the scope closes. Each subscriber gets every event.
   */
  readonly rawEvents: Effect.Effect<Stream.Stream<RawEvent, EventStreamError>, never, Scope.Scope>;
  /** Waits for the connection to end, and says why it did. */
  readonly closed: Effect.Effect<TransportClosed>;
}

/** A connection to one Rex server; `Rex.layer` opens it. */
export class RexConnection
  extends /*@__PURE__*/ Context.Service<RexConnection, Connection>()(
    "@distilled.cloud/rex/RexConnection",
  ) {}

interface SeqCell {
  seq: number;
}

const ResponseSeq = /*@__PURE__*/ Context.Reference<SeqCell | undefined>(
  "@distilled.cloud/rex/ResponseSeq",
  { defaultValue: () => undefined },
);

export const recordResponseSeq = (seq: number): Effect.Effect<void> =>
  Effect.map(Effect.service(ResponseSeq), (cell) => {
    if (cell !== undefined) cell.seq = seq;
  });

/**
 * The result of an operation with its reply's `seq`: the result includes
 * every event up to it, so apply only later events to the result.
 */
export const withResponseSeq = <A, E, R>(
  effect: Effect.Effect<A, E, R>,
): Effect.Effect<{ readonly result: A; readonly seq: number }, E, R> =>
  Effect.suspend(() => {
    const cell: SeqCell = { seq: 0 };
    return Effect.map(Effect.provideService(effect, ResponseSeq, cell), (result) => ({
      result,
      seq: cell.seq,
    }));
  });

/** {@link Connection.rawEvents} of the connection in the context. */
export const rawEvents: Effect.Effect<
  Stream.Stream<RawEvent, EventStreamError>,
  never,
  RexConnection | Scope.Scope
> = /*@__PURE__*/ Effect.flatMap(
  Effect.service(RexConnection),
  (connection) => connection.rawEvents,
);

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const wireErrorOf = (value: unknown): WireError | undefined =>
  isRecord(value) &&
  typeof value.code === "string" &&
  typeof value.message === "string" &&
  typeof value.status === "number"
    ? { code: value.code, message: value.message, status: value.status }
    : undefined;

type ServiceErrorClass = (typeof RexServiceErrors)[keyof typeof RexServiceErrors];

const BY_CODE: ReadonlyMap<string, ServiceErrorClass> = /*@__PURE__*/ new Map(
  /*@__PURE__*/ Object.entries(RexServiceErrors),
);

/** The class for a code this revision does not have, by the reply's status. */
const BY_STATUS: ReadonlyMap<number, ServiceErrorClass> = /*@__PURE__*/ new Map<
  number,
  ServiceErrorClass
>([
  [400, RexServiceErrors.bad_request],
  [404, RexServiceErrors.not_found],
  [409, RexServiceErrors.conflict],
  [413, RexServiceErrors.too_large],
  [500, RexServiceErrors.internal],
  [504, RexServiceErrors.timeout],
]);

// No request timeout: `client.perform` waits for an app to act.
export const RexProtocol: Duplex.Protocol<RexConnection, RexConnectionError> = {
  connection: RexConnection,
  refused: ({ type, message, body }) => {
    const error = wireErrorOf(body) ?? { code: "", message, status: 0 };
    const ServiceError = BY_CODE.get(error.code) ?? BY_STATUS.get(error.status);
    return ServiceError === undefined
      ? new UnknownRexError({ method: type, ...error })
      : new ServiceError(error);
  },
  timedOut: (type) =>
    new Timeout({ code: "timeout", message: `Rex did not answer ${type} in time`, status: 504 }),
};
