/**
 * Protect's WebSocket subscriptions: the console pushes one JSON message per
 * frame for as long as the socket stays open.
 *
 *   `/v1/subscribe/devices`  every change to a Protect device ({@link subscribeDevices})
 *   `/v1/subscribe/events`   every Protect event, added or updated ({@link subscribeEvents})
 *   `/v1/subscribe/updates`  changes to the models you pick by key ({@link subscribeUpdates})
 *
 * A connection needs a `Socket.WebSocketConstructor` that sends handshake
 * headers, for the `X-API-KEY`: `NodeSocket.layerWebSocketConstructor` from
 * `@effect/platform-node`, or Bun's. A browser `WebSocket` can't send one. A
 * local console serves a self-signed certificate, which the global
 * `WebSocket` refuses unless the runtime trusts it (`NODE_EXTRA_CA_CERTS`).
 *
 * @example
 * ```ts
 * import * as NodeSocket from "@effect/platform-node/NodeSocket";
 * import * as Unifi from "@distilled.cloud/unifi";
 * import * as ProtectSubscriptions from "@distilled.cloud/unifi/ProtectSubscriptions";
 *
 * const program = ProtectSubscriptions.subscribeEvents().pipe(
 *   Stream.mapEffect(Effect.fromResult), // or handle a malformed message and go on
 *   Stream.runForEach((message) => Effect.log(message.type, message.item.type)),
 *   Effect.provide(ProtectSubscriptions.connectEvents()),
 *   Effect.provide([Unifi.CredentialsFromEnv, NodeSocket.layerWebSocketConstructor]),
 * );
 * ```
 */

import type { Checked } from "@distilled.cloud/core/config";
import * as Duplex from "@distilled.cloud/core/duplex";
import { ConfigError, InvalidInput } from "@distilled.cloud/core/errors";
import { closeOf, openWebSocket, toWebSocketUrl } from "@distilled.cloud/core/websocket";
import * as Cause from "effect/Cause";
import type * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import type * as Socket from "effect/socket/Socket";
import {
  ApiKey,
  checkConsoleLocation,
  Console,
  consoleBaseUrl,
  type ConsoleLocation,
} from "./credentials.ts";
import {
  ProtectSubscriptionError,
  SubscribeDevicesConnection,
  SubscribeEventsConnection,
  SubscribeUpdatesConnection,
} from "./protect-subscriptions-protocol.ts";
import { EVENTS as DEVICE_EVENTS } from "./services/protect_subscribe_devices.ts";
import { EVENTS as EVENT_EVENTS } from "./services/protect_subscribe_events.ts";
import { EVENTS as UPDATE_EVENTS } from "./services/protect_subscribe_updates.ts";

export { subscribeDevices, type DeviceEvent } from "./services/protect_subscribe_devices.ts";
export {
  subscribeEvents,
  type SubscribeEventsMessage,
} from "./services/protect_subscribe_events.ts";
export { subscribeUpdates, type ModelUpdateEvent } from "./services/protect_subscribe_updates.ts";
export {
  ProtectSubscriptionError,
  SubscribeDevicesConnection,
  SubscribeEventsConnection,
  SubscribeUpdatesConnection,
};

export interface ConnectOptions {
  /** The console to subscribe on, over the `Console` layer. */
  readonly console?: ConsoleLocation;
}

/** The models `/v1/subscribe/updates` reports on. */
export type ProtectModelKey =
  | "nvr"
  | "camera"
  | "chime"
  | "light"
  | "viewer"
  | "speaker"
  | "bridge"
  | "sensor"
  | "siren"
  | "fob"
  | "relay"
  | "aiProcessor"
  | "aiPort"
  | "linkStation"
  | "event"
  | "externalArmProfile"
  | (string & {});

export interface ConnectUpdatesOptions extends ConnectOptions {
  /** The models to report on; at least one. */
  readonly modelKeys: ReadonlyArray<ProtectModelKey>;
}

export type ConnectError = ProtectSubscriptionError | ConfigError | InvalidInput;

export type ConnectRequirements = ApiKey | Socket.WebSocketConstructor;

const socketFailure = (error: Socket.SocketError): ProtectSubscriptionError => {
  const closeCode = closeOf(error)?.code;
  return new ProtectSubscriptionError({
    message: `Protect subscription socket failed (${error.message})`,
    ...(closeCode === undefined ? {} : { closeCode }),
  });
};

const wire = /*@__PURE__*/ Duplex.typedJson<ProtectSubscriptionError>({
  onUnreadable: ({ cause }) =>
    new ProtectSubscriptionError({
      message: `Protect sent a message that is not a JSON object with a \`type\`: ${String(cause)}`,
    }),
  read: (message) => Effect.succeed([{ _tag: "Notification", method: "frame", payload: message }]),
});

const consoleOf = (
  own: ConsoleLocation | undefined,
): Effect.Effect<Checked<ConsoleLocation>, ConfigError | InvalidInput> =>
  own !== undefined
    ? checkConsoleLocation(own)
    : Effect.flatMap(Effect.serviceOption(Console), (fromLayer) =>
        Option.isSome(fromLayer)
          ? fromLayer.value
          : Effect.fail(
              new ConfigError({
                message:
                  "No UniFi console: set `console` on the connection or provide one in the credentials layer (fromApiKey's `console` or CredentialsFromEnv)",
              }),
            ),
      );

const connect = <Id>(
  connection: Context.Key<Id, Duplex.Connection<ProtectSubscriptionError>>,
  path: string,
  events: () => ReadonlyArray<Duplex.Event>,
  options: ConnectOptions,
): Layer.Layer<Id, ConnectError, ConnectRequirements> =>
  Layer.effect(
    connection,
    Effect.gen(function* () {
      const { apiKey, apiBaseUrl } = yield* yield* ApiKey;
      const location = yield* consoleOf(options.console);
      const url = `${toWebSocketUrl(consoleBaseUrl(location, "protect", apiBaseUrl))}${path}`;
      const socket = yield* openWebSocket(url, {
        headers: { "X-API-KEY": Redacted.value(apiKey) },
      }).pipe(Effect.mapError(socketFailure));
      return yield* Duplex.open<ProtectSubscriptionError>({
        events: events(),
        wire,
        transport: {
          pull: Effect.mapError(socket.pull, (error) =>
            closeOf(error)?.code === 1000 ? Cause.Done() : socketFailure(error),
          ),
          write: (frame) => Effect.mapError(socket.write(frame), socketFailure),
          close: Effect.ignore(socket.close, { log: "Debug" }),
        },
        onInvalid: ({ cause }) =>
          new ProtectSubscriptionError({
            message: `A Protect message does not match its schema: ${String(cause)}`,
          }),
        onClosed: () =>
          new ProtectSubscriptionError({
            message: "The Protect subscription socket is closed",
            closeCode: 1000,
          }),
        onOverflow: () =>
          new ProtectSubscriptionError({
            message: "A Protect subscription fell 1024 messages behind; read it as they arrive",
          }),
      });
    }),
  );

/** The `/v1/subscribe/devices` socket, open while the layer is. */
export const connectDevices = (
  options: ConnectOptions = {},
): Layer.Layer<SubscribeDevicesConnection, ConnectError, ConnectRequirements> =>
  connect(SubscribeDevicesConnection, "/v1/subscribe/devices", DEVICE_EVENTS, options);

/** The `/v1/subscribe/events` socket, open while the layer is. */
export const connectEvents = (
  options: ConnectOptions = {},
): Layer.Layer<SubscribeEventsConnection, ConnectError, ConnectRequirements> =>
  connect(SubscribeEventsConnection, "/v1/subscribe/events", EVENT_EVENTS, options);

/** The `/v1/subscribe/updates` socket for `modelKeys`, open while the layer is. */
export const connectUpdates = (
  options: ConnectUpdatesOptions,
): Layer.Layer<SubscribeUpdatesConnection, ConnectError, ConnectRequirements> => {
  if (options.modelKeys.length === 0) {
    return Layer.effect(
      SubscribeUpdatesConnection,
      Effect.fail(
        new InvalidInput({ member: "modelKeys", message: "modelKeys needs at least one key" }),
      ),
    );
  }
  const query = new URLSearchParams();
  for (const key of options.modelKeys) query.append("modelKeys", key);
  return connect(
    SubscribeUpdatesConnection,
    `/v1/subscribe/updates?${query.toString()}`,
    UPDATE_EVENTS,
    options,
  );
};
