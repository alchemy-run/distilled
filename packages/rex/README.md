# @distilled.cloud/rex

Effect-native client for a [Rex](https://www.superlogical.com/rex/docs/what-is-rex) server, generated from the server's
own description of its [API](https://www.superlogical.com/rex/docs/automate/server-api).

A Rex server runs your terminals and keeps them running. With this SDK a program can create sessions, windows and
splits, type into a terminal and read its screen, and follow what changes. You call methods as ordinary Effect
operations, read events as one ordered `Stream`, and stream a terminal's output.

## Installation

```bash
npm install @distilled.cloud/rex effect @effect/platform-node
```

`@effect/platform-node` is only needed for `@distilled.cloud/rex/UnixSocket`, which runs on Node and Bun.

## Quick start

`rex server status` prints the address of the local server's socket on its `endpoint` line.

```ts
import * as Effect from "effect/Effect";
import * as RexUnix from "@distilled.cloud/rex/UnixSocket";
import * as Session from "@distilled.cloud/rex/session";
import * as Terminal from "@distilled.cloud/rex/terminal";

const socketPath = "/path/to/rex/server.sock";

const program = Effect.gen(function* () {
  const { session_id } = yield* Session.create({ label: "my-app" });
  yield* Session.attach({ session_id });
  const { block_ids } = yield* Session.newWindow({
    session_id,
    layout: { block: { flavor: "com.superlogical.terminal.shell" } },
  });
  const block_id = block_ids?.[0];
  if (block_id == null) return yield* Effect.fail("the window has no block");

  yield* Terminal.write({ session_id, block_id, args: { data: "echo hello\r" } });
  yield* Effect.sleep("1 second");
  const { content } = yield* Terminal.format({ session_id, block_id });
  yield* Effect.log(content);

  yield* Session.destroy({ session_id });
});

program.pipe(
  Effect.provide(RexUnix.layer({ socketPath, client: { name: "my-app", version: "1.0.0" } })),
  Effect.runPromise,
);
```

## Connecting

The connection opens when the layer is built and closes with its scope.

| Server | Layer |
| --- | --- |
| On this machine | `RexUnix.layer({ socketPath })`, for a unix socket or a Windows named pipe |
| At a URL | `Rex.layer({ url })`, with a `Socket.WebSocketConstructor` |

There are no credentials to pass. The server identifies you by the connection itself, for example by your user account
on a unix socket or your Tailscale login. A connection that does not open fails with `RexHandshakeFailed` or
`TransportClosed`.

## Operations

Each namespace of the API has its own module: `@distilled.cloud/rex/session`, `/terminal`, `/client`, `/server`, `/fs`,
and so on. `session.new_window` is `newWindow` in `/session`. Most methods that take a `session_id` work only on a
connection attached to that session, and fail with `Conflict` otherwise.

An operation fails with a typed error, such as `SessionNotFound`, `NotFound`, `Conflict` or `BadRequest`. They are
exported from the root, with `UnknownRexError` for a refusal the SDK does not know.

## Events

`Rex.events` subscribes to the events the server sends this connection, as one stream in the server's order. The server
starts sending them once you attach: `Session.attach` for one session, `Session.attachAll` for the whole server.

Events and replies share one sequence number, `seq`. To keep a result current, subscribe first, then skip the events the
result already includes:

```ts
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as Stream from "effect/Stream";
import * as Rex from "@distilled.cloud/rex";
import * as Session from "@distilled.cloud/rex/session";

const watchSessions = Effect.gen(function* () {
  const events = yield* Rex.events;
  const { result, seq } = yield* Rex.withResponseSeq(Session.attachAll({ event_scope: "session" }));
  yield* Effect.log("sessions", result.sessions?.map((session) => session.label));

  yield* events.pipe(
    Stream.runForEach(
      Result.match({
        onSuccess: (frame) => (frame.seq > seq ? Effect.log(frame.event.type) : Effect.void),
        onFailure: (error) => Effect.logWarning("unreadable event", error),
      }),
    ),
  );
}).pipe(Effect.scoped);
```

Each item is a `Result`. An event that does not match its schema is a failed `Result` with a `RexEventDecodeError`, and
the stream goes on. Every subscriber gets every event. One that falls `maxBufferedEvents` behind (4096 by default) fails
with `RexEventsDropped`, and the connection stays open.

## Terminal output

`Terminal.format` reads the screen once. To follow a terminal, attach to its session, get a ticket, and open a data
connection:

```ts
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as Rex from "@distilled.cloud/rex";
import * as RexUnix from "@distilled.cloud/rex/UnixSocket";
import * as DataApi from "@distilled.cloud/rex/data";
import * as Session from "@distilled.cloud/rex/session";

const follow = (
  socketPath: string,
  { session_id, block_id }: { session_id: string; block_id: string },
  onBytes: (bytes: Uint8Array) => void,
) =>
  Effect.gen(function* () {
    yield* Session.attach({ session_id });
    const subprotocol = Rex.Data.TerminalSubprotocol;
    const { ticket } = yield* DataApi.connect({
      session_id,
      block_id,
      data_ref_id: "terminal",
      subprotocol,
    });
    const config = yield* Rex.check({ url: "http://localhost" });
    const socket = yield* Rex.openWebSocket(config, { path: "/api/data", protocols: [subprotocol] });
    const data = yield* Rex.Data.connect(socket, ticket);
    yield* Stream.runForEach(data.terminal, (output) => {
      switch (output._tag) {
        case "Bytes":
          return Effect.sync(() => onBytes(output.bytes));
        case "Resize":
          return Effect.log(`resized to ${output.cols}x${output.rows}`);
        case "Theme":
          return Effect.void;
        case "ChildExited":
          return Effect.log(`exited with ${output.exit_code}`);
      }
    });
  }).pipe(Effect.scoped, Effect.provide(RexUnix.layerWebSocketConstructor(socketPath)));
```

The stream starts with a snapshot of the terminal in Ghostty's format, meant for a terminal emulator. After it come the
bytes the program prints. `data.output` is the same stream before the resizes, theme changes and exit are taken out.
After a dropped connection, `Rex.Data.resume` continues where the stream stopped.
