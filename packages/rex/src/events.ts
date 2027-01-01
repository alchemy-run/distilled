/**
 * The server's events, decoded -- hand-written. Rex numbers its events in one
 * sequence with its replies, so they stay one stream, whatever their type.
 */

import { getProps } from "@distilled.cloud/core/annotations";
import { mapKeys } from "@distilled.cloud/core/protocol-http";
import { type Mode, ResponseValidation } from "@distilled.cloud/core/response-validation";
import { decoderFor, withholdActual } from "@distilled.cloud/core/response-validation-strict";
import { holdsSensitive, REDACTED } from "@distilled.cloud/core/sensitive";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import type * as AST from "effect/SchemaAST";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import { RexEventDecodeError } from "./errors.ts";
import { type EventStreamError, rawEvents, type RawEvent, type RexConnection } from "./protocol.ts";
import { EVENTS, type RexEvent } from "./services/events.ts";

export interface DecodedEvent {
  readonly seq: number;
  readonly event: RexEvent;
}

/** An event, or why it could not be read. */
export type EventFrame = Result.Result<DecodedEvent, RexEventDecodeError>;

let eventAst: AST.AST | undefined;
const rexEventAst = (): AST.AST => {
  if (eventAst === undefined) {
    const [event] = getProps(EVENTS()[0].input.ast).filter(({ name }) => name === "event");
    eventAst = event.type;
  }
  return eventAst;
};

const isRexEvent = (value: unknown, exact: boolean): value is RexEvent =>
  decoderFor(rexEventAst(), exact)(value) === undefined;

const decodeWith = (mode: Mode, raw: RawEvent): EventFrame => {
  const ast = rexEventAst();
  const exact = mode === "strict";
  const value = mapKeys(ast, raw.payload, "decode");
  if (isRexEvent(value, exact)) return Result.succeed({ seq: raw.seq, event: value });
  const mismatch = decoderFor(ast, exact)(value);
  const sensitive = holdsSensitive(ast);
  const detail = mismatch && (sensitive ? withholdActual(mismatch) : mismatch).message;
  return Result.fail(
    new RexEventDecodeError({
      seq: raw.seq,
      message: `event ${raw.seq} does not match RexEvent${detail ? `: ${detail}` : ""}`,
      received: sensitive ? REDACTED : raw.payload,
    }),
  );
};

/**
 * Decodes an event. It is checked even under `ResponseValidation.lenient`,
 * which lets unknown members through; `strict` does not.
 */
export const decodeEvent = (raw: RawEvent): Effect.Effect<EventFrame> =>
  Effect.map(ResponseValidation, (mode) => decodeWith(mode, raw));

export const decodeEvents = <E, R>(
  raw: Stream.Stream<RawEvent, E, R>,
): Stream.Stream<EventFrame, E, R> => Stream.mapEffect(raw, decodeEvent);

/**
 * Subscribes to the server's events, in order, from here until the scope
 * closes. Subscribe before the request whose result you keep current, and
 * skip the events up to its `seq` (`withResponseSeq`).
 */
export const events: Effect.Effect<
  Stream.Stream<EventFrame, EventStreamError>,
  never,
  RexConnection | Scope.Scope
> = /*@__PURE__*/ Effect.map(rawEvents, decodeEvents);
