/**
 * What the generated Protect subscription operations share -- hand-written:
 * one connection service for each subscription socket, and their error.
 */

import * as Category from "@distilled.cloud/core/category";
import type * as Duplex from "@distilled.cloud/core/duplex";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import * as Context from "effect/Context";

/**
 * A Protect subscription socket failed: the handshake was refused, the console
 * closed the socket with a code other than 1000 (`closeCode`), or it sent a
 * message that is not JSON or does not match its schema.
 */
export class ProtectSubscriptionError
  extends /*@__PURE__*/ Schema.TaggedError<ProtectSubscriptionError>()("ProtectSubscriptionError", {
    message: Schema.String,
    closeCode: /*@__PURE__*/ Schema.optional(Schema.Number),
  }).pipe(Category.withServerError) {}

type Subscription = Duplex.Connection<ProtectSubscriptionError>;

/** An open `/v1/subscribe/devices` socket; `ProtectSubscriptions.connectDevices` opens it. */
export class SubscribeDevicesConnection
  extends /*@__PURE__*/ Context.Service<SubscribeDevicesConnection, Subscription>()(
    "UniFiProtectSubscribeDevices",
  ) {}

/** An open `/v1/subscribe/events` socket; `ProtectSubscriptions.connectEvents` opens it. */
export class SubscribeEventsConnection
  extends /*@__PURE__*/ Context.Service<SubscribeEventsConnection, Subscription>()(
    "UniFiProtectSubscribeEvents",
  ) {}

/** An open `/v1/subscribe/updates` socket; `ProtectSubscriptions.connectUpdates` opens it. */
export class SubscribeUpdatesConnection
  extends /*@__PURE__*/ Context.Service<SubscribeUpdatesConnection, Subscription>()(
    "UniFiProtectSubscribeUpdates",
  ) {}

const protocol = <Id>(
  connection: Context.Key<Id, Subscription>,
): Duplex.Protocol<Id, ProtectSubscriptionError> => ({
  connection,
  refused: ({ message }) => new ProtectSubscriptionError({ message }),
  timedOut: (type) => new ProtectSubscriptionError({ message: `Protect did not answer ${type}` }),
});

export const SubscribeDevicesProtocol = /*@__PURE__*/ protocol(SubscribeDevicesConnection);
export const SubscribeEventsProtocol = /*@__PURE__*/ protocol(SubscribeEventsConnection);
export const SubscribeUpdatesProtocol = /*@__PURE__*/ protocol(SubscribeUpdatesConnection);
