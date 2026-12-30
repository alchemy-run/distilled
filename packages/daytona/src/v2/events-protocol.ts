/**
 * What the generated sandbox events operations share -- hand-written: the
 * socket's service and its error.
 */

import * as Category from "@distilled.cloud/core/category";
import type * as Duplex from "@distilled.cloud/core/duplex";
import * as Lite from "@distilled.cloud/core/schema-lite-typed";
import * as Context from "effect/Context";
import type * as Effect from "effect/Effect";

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

/** An open sandbox events socket; `Events.connect` opens it. */
export class SandboxEventsConnection
  extends /*@__PURE__*/ Context.Service<
    SandboxEventsConnection,
    Duplex.Connection<SandboxEventsError> & {
      /** The region tag the socket was opened with. */
      readonly region: string;
      readonly close: Effect.Effect<void, SandboxEventsError>;
    }
  >()("DaytonaSandboxEventsConnection") {}

export const SandboxEventsProtocol: Duplex.Protocol<SandboxEventsConnection, SandboxEventsError> = {
  connection: SandboxEventsConnection,
  refused: ({ message }) => new SandboxEventsError({ message }),
  timedOut: (type) => new SandboxEventsError({ message: `Daytona did not answer ${type}` }),
};
