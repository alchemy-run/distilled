import * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Socket from "effect/socket/Socket";
import { expect, test } from "vitest";
import { fromApiBaseUrl, fromApiKey, fromSessionAccessToken } from "../src/credentials.ts";
import {
  openDesktopLinkVnc,
  openOrcaTunnel,
  openTerminal,
  openVnc,
  type TerminalRequest,
} from "../src/sessions.ts";

const key = "fixture-key-never-logged";
const credentials = fromApiKey({
  apiKey: Redacted.make(key),
  apiBaseUrl: "https://fixture.example.test/base",
});
type EventName = "open" | "message" | "error" | "close";
type Listener = (event: Socket.WebSocketEvent) => void;

/** A local event fixture, not a transport: no network or remote shell. */
class Fixture implements Socket.WebSocketLike {
  readyState: number;
  binaryType = "blob";
  readonly sent: Array<string | Uint8Array> = [];
  readonly closes: number[] = [];
  private readonly listeners = new Map<EventName, Map<Listener, boolean>>();
  failWrite = false;

  constructor(ready = true) {
    this.readyState = ready ? 1 : 0;
  }
  addEventListener(type: EventName, listener: Listener, options?: { readonly once?: boolean }) {
    let group = this.listeners.get(type);
    if (group === undefined) {
      group = new Map();
      this.listeners.set(type, group);
    }
    group.set(listener, options?.once === true);
  }
  removeEventListener(type: EventName, listener: Listener) {
    this.listeners.get(type)?.delete(listener);
  }
  emit(type: EventName, event: Socket.WebSocketEvent) {
    // Snapshot the listeners at dispatch; a new listener added during an
    // event does not observe that same event.
    const listeners = Array.from(this.listeners.get(type) ?? []);
    for (const [listener, once] of listeners) {
      if (once) this.removeEventListener(type, listener);
      listener(event);
    }
  }
  message(data: string | ArrayBuffer) {
    this.emit("message", { data });
  }
  /** An orderly close or peer close is effective only once. */
  close(code = 1000, reason?: string) {
    if (this.readyState >= 2) return;
    this.readyState = 3;
    this.closes.push(code);
    this.emit("close", { code, reason });
  }
  send(data: string | Uint8Array<ArrayBuffer>) {
    if (this.failWrite || this.readyState !== 1) throw new Error(key);
    this.sent.push(typeof data === "string" ? data : new Uint8Array(data));
  }
}

const harness = (...sockets: Fixture[]) => {
  const dials: Array<{ url: string; options: Socket.WebSocketConstructorOptions | undefined }> = [];
  const layer = Layer.mergeAll(
    credentials,
    Layer.succeed(Socket.WebSocketConstructor, (url, options) => {
      dials.push({ url, options });
      const socket = sockets[dials.length - 1];
      if (socket === undefined) throw new Error("Unexpected dial");
      return socket;
    }),
  );
  return { dials, layer };
};
const bytes = new Uint8Array([0, 255, 128, 7]);
const text = JSON.stringify({ type: "session", session: "main", persistent: true });

test("both scoped connections use the explicit bearer header without an API key", async () => {
  const sockets = [new Fixture(), new Fixture()];
  const dials: Array<{ url: string; options: Socket.WebSocketConstructorOptions | undefined }> = [];
  const layer = Layer.mergeAll(
    fromSessionAccessToken({ accessToken: Redacted.make(key) }),
    Layer.succeed(Socket.WebSocketConstructor, (url, options) => {
      dials.push({ url, options });
      const socket = sockets[dials.length - 1];
      if (socket === undefined) throw new Error("Unexpected dial");
      return socket;
    }),
  );
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const terminal = yield* openTerminal({ id: "one/two" });
        const vnc = yield* openVnc({ id: "one/two" });
        yield* terminal.close;
        yield* vnc.write(bytes);
        expect(sockets[1]!.sent).toEqual([bytes]);
      }),
    ).pipe(Effect.provide(layer)),
  );
  expect(dials).toEqual([
    {
      url: "wss://api.instabox.sh/v1/machines/one%2Ftwo/terminal",
      options: { protocols: undefined, headers: { Authorization: `Bearer ${key}` } },
    },
    {
      url: "wss://api.instabox.sh/v1/machines/one%2Ftwo/vnc",
      options: { protocols: undefined, headers: { Authorization: `Bearer ${key}` } },
    },
  ]);
  expect(sockets.map((socket) => socket.closes)).toEqual([[1000], [1000]]);
});

test("a terminal uses the shared scoped socket, preserves binary and control order", async () => {
  const ws = new Fixture();
  const { dials, layer } = harness(ws);
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const terminal = yield* openTerminal({
          id: "one/two",
          cols: 1000,
          rows: 4,
          session: "custom-1",
          wake: "0",
          restart: "1",
        });
        expect(dials).toEqual([
          {
            url: "wss://fixture.example.test/base/v1/machines/one%2Ftwo/terminal?cols=1000&rows=4&session=custom-1&wake=0&restart=1",
            options: { protocols: undefined, headers: { "X-API-Key": key } },
          },
        ]);
        expect(ws.binaryType).toBe("arraybuffer");
        ws.message(text);
        ws.message(bytes.slice().buffer);
        ws.message(JSON.stringify({ type: "taken" }));
        ws.message(JSON.stringify({ type: "exit", code: 7 }));
        ws.message(JSON.stringify({ type: "error", message: key }));
        const frames = yield* terminal.pull;
        expect(frames.slice(0, 4)).toEqual([
          { type: "session", session: "main", persistent: true },
          bytes,
          { type: "taken" },
          { type: "exit", code: 7 },
        ]);
        const last = frames[4]!;
        expect(last).toMatchObject({ type: "error" });
        if (last instanceof Uint8Array || last.type !== "error")
          return yield* Effect.fail("Missing error control");
        expect(Redacted.value(last.message)).toBe(key);
        expect(JSON.stringify(last)).not.toContain(key);
        yield* terminal.write(bytes);
        yield* terminal.resize(10, 500);
        expect(ws.sent).toEqual([bytes, JSON.stringify({ type: "resize", cols: 10, rows: 500 })]);
        const resize = yield* Effect.result(terminal.resize(9, 500));
        const wrong = yield* Effect.result(terminal.write("not binary" as unknown as Uint8Array));
        expect(resize._tag).toBe("Failure");
        expect(wrong._tag).toBe("Failure");
        expect(ws.sent).toHaveLength(2);
      }),
    ).pipe(Effect.provide(layer)),
  );
  expect(ws.closes).toEqual([1000]);
  expect(dials).toHaveLength(1);
});

test.each([
  { id: "fixture", cols: 9 },
  { id: "fixture", rows: 501 },
  { id: "fixture", cols: 10.5 },
  { id: "fixture", session: "invalid/name" },
  { id: "fixture", wake: "1" },
  { id: "fixture", restart: "0" },
  { id: "." },
  { id: "" },
])("refuses invalid terminal inputs before dialing", async (input) => {
  const { dials, layer } = harness();
  const failure = await Effect.runPromise(
    Effect.scoped(Effect.result(openTerminal(input as TerminalRequest))).pipe(
      Effect.provide(layer),
    ),
  );
  expect(failure).toMatchObject({ _tag: "Failure", failure: { _tag: "InvalidInput" } });
  expect(dials).toHaveLength(0);
});

test("peer close and explicit close release independent connections without a reconnect", async () => {
  const terminalSocket = new Fixture();
  const vncSocket = new Fixture();
  const { dials, layer } = harness(terminalSocket, vncSocket);
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const terminal = yield* openTerminal({ id: "fixture" });
        const vnc = yield* openVnc({ id: "fixture" });
        expect(dials.map((d) => d.url)).toEqual([
          "wss://fixture.example.test/base/v1/machines/fixture/terminal",
          "wss://fixture.example.test/base/v1/machines/fixture/vnc",
        ]);
        vncSocket.message(bytes.slice().buffer);
        const first = yield* vnc.pull;
        expect(first).toEqual([bytes]);
        const next = new Uint8Array([11, 12]);
        vncSocket.message(next.buffer);
        expect(yield* vnc.pull).toEqual([next]);
        expect(first).toEqual([bytes]);
        yield* vnc.write(bytes);
        expect(vncSocket.sent).toEqual([bytes]);
        vncSocket.close(1001, key);
        const failure = yield* Effect.result(vnc.pull);
        expect(failure).toMatchObject({
          _tag: "Failure",
          failure: { _tag: "InstaboxSocketError", closeCode: 1001 },
        });
        expect(JSON.stringify(failure)).not.toContain(key);
        expect((yield* Effect.result(vnc.write(bytes)))._tag).toBe("Failure");
        expect(vncSocket.sent).toHaveLength(1);
        expect(terminalSocket.closes).toEqual([]);
        yield* terminal.write(bytes);
        yield* terminal.close;
        yield* terminal.close;
        expect(terminalSocket.closes).toEqual([1000]);
        expect((yield* Effect.result(terminal.write(bytes)))._tag).toBe("Failure");
      }),
    ).pipe(Effect.provide(layer)),
  );
  expect(vncSocket.closes).toEqual([1001]);
  expect(terminalSocket.closes).toEqual([1000]);
  expect(dials).toHaveLength(2);
});

test("invalid controls and nonbinary VNC frames fail safely and release only their scope", async () => {
  const terminalSocket = new Fixture();
  const vncSocket = new Fixture();
  const { dials, layer } = harness(terminalSocket, vncSocket);
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const terminal = yield* openTerminal({ id: "fixture" });
        const vnc = yield* openVnc({ id: "fixture" });
        terminalSocket.message(key);
        const badControl = yield* Effect.result(terminal.pull);
        expect(badControl).toMatchObject({
          _tag: "Failure",
          failure: { _tag: "InstaboxSocketError" },
        });
        expect(JSON.stringify(badControl)).not.toContain(key);
        expect(terminalSocket.closes).toEqual([1000]);
        expect(vncSocket.closes).toEqual([]);
        vncSocket.message(key);
        const badFrame = yield* Effect.result(vnc.pull);
        expect(badFrame).toMatchObject({
          _tag: "Failure",
          failure: { _tag: "InstaboxSocketError" },
        });
        expect(JSON.stringify(badFrame)).not.toContain(key);
        expect(vncSocket.closes).toEqual([1000]);
      }),
    ).pipe(Effect.provide(layer)),
  );
  expect(dials).toHaveLength(2);
});

test("write faults are typed without leaking constructor or transport causes", async () => {
  const ws = new Fixture();
  const { layer } = harness(ws);
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const vnc = yield* openVnc({ id: "fixture" });
        ws.failWrite = true;
        const failure = yield* Effect.result(vnc.write(bytes));
        expect(failure).toMatchObject({
          _tag: "Failure",
          failure: { _tag: "InstaboxSocketError" },
        });
        expect(JSON.stringify(failure)).not.toContain(key);
        expect(ws.closes).toEqual([1000]);
      }),
    ).pipe(Effect.provide(layer)),
  );
  const refusing = Layer.mergeAll(
    credentials,
    Layer.succeed(Socket.WebSocketConstructor, () => {
      throw new Error(key);
    }),
  );
  const failure = await Effect.runPromise(
    Effect.scoped(Effect.result(openVnc({ id: "fixture" }))).pipe(Effect.provide(refusing)),
  );
  expect(failure).toMatchObject({ _tag: "Failure", failure: { _tag: "InstaboxSocketError" } });
  expect(JSON.stringify(failure)).not.toContain(key);
  const browser = Layer.mergeAll(credentials, Socket.layerWebSocketConstructorGlobal);
  const rejected = await Effect.runPromise(
    Effect.scoped(Effect.result(openVnc({ id: "fixture" }))).pipe(Effect.provide(browser)),
  );
  expect(rejected).toMatchObject({ _tag: "Failure", failure: { _tag: "InstaboxSocketError" } });
});

test("failed and interrupted dial close promptly while a sibling and parent stay open", async () => {
  const failed = new Fixture(false);
  const pending = new Fixture(false);
  const sibling = new Fixture();
  const latch = Deferred.makeUnsafe<void>();
  let dials = 0;
  const layer = Layer.mergeAll(
    credentials,
    Layer.succeed(Socket.WebSocketConstructor, () => {
      dials++;
      if (dials === 1) return sibling;
      if (dials === 2) {
        queueMicrotask(() => failed.emit("error", { error: { status: 403, message: key } }));
        return failed;
      }
      Deferred.doneUnsafe(latch, Effect.void);
      return pending;
    }),
  );
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const vnc = yield* openVnc({ id: "sibling" });
        const rejected = yield* Effect.result(openTerminal({ id: "refused" }));
        expect(rejected).toMatchObject({
          _tag: "Failure",
          failure: { _tag: "InstaboxSocketError" },
        });
        expect(JSON.stringify(rejected)).not.toContain(key);
        expect(failed.closes).toEqual([1000]);
        const fiber = yield* Effect.forkChild(openTerminal({ id: "pending" }));
        yield* Deferred.await(latch);
        yield* Fiber.interrupt(fiber);
        const exit = yield* Fiber.await(fiber);
        expect(Exit.isFailure(exit) && Cause.hasInterruptsOnly(exit.cause)).toBe(true);
        expect(pending.closes).toEqual([1000]);
        expect(sibling.closes).toEqual([]);
        yield* vnc.write(bytes);
        expect(sibling.sent).toEqual([bytes]);
      }),
    ).pipe(Effect.provide(layer)),
  );
  expect(dials).toBe(3);
  expect(failed.closes).toEqual([1000]);
  expect(pending.closes).toEqual([1000]);
  expect(sibling.closes).toEqual([1000]);
});

test("read faults and a connection used after its owning scope closes fail safely", async () => {
  const readSocket = new Fixture();
  const parentSocket = new Fixture();
  const { dials, layer } = harness(readSocket, parentSocket);
  const closed = await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const read = yield* openVnc({ id: "read" });
        readSocket.emit("error", { error: new Error(key) });
        const failure = yield* Effect.result(read.pull);
        expect(failure).toMatchObject({
          _tag: "Failure",
          failure: { _tag: "InstaboxSocketError" },
        });
        expect(JSON.stringify(failure)).not.toContain(key);
        expect(readSocket.closes).toEqual([1000]);
        return yield* openVnc({ id: "parent" });
      }),
    ).pipe(Effect.provide(layer)),
  );
  expect(parentSocket.closes).toEqual([1000]);
  expect((await Effect.runPromise(Effect.result(closed.write(bytes))))._tag).toBe("Failure");
  expect(parentSocket.sent).toHaveLength(0);
  expect(dials).toHaveLength(2);
});

test("specific socket capabilities use exactly one credential and preserve raw frame order", async () => {
  const linkSocket = new Fixture();
  const tunnelSocket = new Fixture();
  const { dials, layer } = harness(linkSocket, tunnelSocket);
  const token = Redacted.make("fixture-link-token");
  const endpoint = Redacted.make("wss://fixture.example.test/v1/tunnels/fixture-ticket");
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const link = yield* openDesktopLinkVnc({ id: "one/two", desktopToken: token });
        const tunnel = yield* openOrcaTunnel(endpoint);
        linkSocket.message(bytes.slice().buffer);
        tunnelSocket.message("opaque-text");
        tunnelSocket.message(bytes.slice().buffer);
        expect(yield* link.pull).toEqual([bytes]);
        expect(yield* tunnel.pull).toEqual(["opaque-text", bytes]);
        yield* tunnel.write("opaque-out");
        yield* tunnel.write(bytes);
        expect(tunnelSocket.sent).toEqual(["opaque-out", bytes]);
        yield* tunnel.close;
        expect((yield* Effect.result(tunnel.write(bytes)))._tag).toBe("Failure");
        expect(tunnelSocket.closes).toEqual([1000]);
        expect(linkSocket.closes).toEqual([]);
        yield* link.write(bytes);
        expect(linkSocket.sent).toEqual([bytes]);
      }),
    ).pipe(Effect.provide(layer)),
  );
  expect(dials).toEqual([
    {
      url: "wss://fixture.example.test/base/v1/machines/one%2Ftwo/vnc",
      options: ["instabox-desktop.v1", "instabox-token.fixture-link-token"],
    },
    { url: "wss://fixture.example.test/v1/tunnels/fixture-ticket", options: undefined },
  ]);
  expect(linkSocket.closes).toEqual([1000]);
  expect(tunnelSocket.closes).toEqual([1000]);
});

test("untrusted or malformed capability endpoints and subprotocol tokens never dial", async () => {
  const { dials, layer } = harness();
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        for (const url of [
          `wss://outside.example.test/v1/tunnels/${key}`,
          `wss://fixture.example.test/v1/tunnels/${key}/another`,
          `wss://fixture.example.test/v1/tunnels/${key}%2Fother`,
          `wss://fixture.example.test/v1/tunnels/${key}?`,
          `wss://fixture.example.test/v1/tunnels/${key}#`,
          `wss://fixture.example.test/v1/tunnels/x?q=${key}`,
          `wss://user:${key}@fixture.example.test/v1/tunnels/x`,
          `ws://fixture.example.test/v1/tunnels/${key}`,
          `wss://fixture.example.test/v1/not-tunnel/${key}`,
          key,
        ]) {
          const failure = yield* Effect.flip(openOrcaTunnel(Redacted.make(url)));
          expect(failure._tag).toBe("InvalidInput");
          expect(JSON.stringify(failure)).not.toContain(key);
          expect(String(failure)).not.toContain(key);
        }
        const wiped = Redacted.make(key);
        Redacted.wipeUnsafe(wiped);
        expect((yield* Effect.flip(openOrcaTunnel(wiped)))._tag).toBe("InvalidInput");
        for (const token of [`bad,${key}`, `bad ${key}`]) {
          const failure = yield* Effect.flip(
            openDesktopLinkVnc({ id: "fixture", desktopToken: Redacted.make(token) }),
          );
          expect(failure._tag).toBe("InvalidInput");
          expect(JSON.stringify(failure)).not.toContain(key);
        }
      }),
    ).pipe(Effect.provide(layer)),
  );
  expect(dials).toHaveLength(0);
});

test("capability dial failure or interruption closes its child, not an unrelated connection", async () => {
  const sibling = new Fixture();
  const refused = new Fixture(false);
  const pending = new Fixture(false);
  const latch = Deferred.makeUnsafe<void>();
  const sockets = [sibling, refused, pending];
  let dials = 0;
  const layer = Layer.mergeAll(
    fromApiBaseUrl("http://127.0.0.1:9876"),
    Layer.succeed(Socket.WebSocketConstructor, (_url, options) => {
      const socket = sockets[dials++];
      if (socket === undefined) throw new Error("Unexpected dial");
      if (dials === 2) {
        expect(options).toBeUndefined();
        queueMicrotask(() => refused.emit("error", { error: { status: 401, message: key } }));
      }
      if (dials === 3) Deferred.doneUnsafe(latch, Effect.void);
      return socket;
    }),
  );
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const link = yield* openDesktopLinkVnc({
          id: "fixture",
          desktopToken: Redacted.make("fixture-link"),
        });
        const rejected = yield* Effect.flip(
          openOrcaTunnel(Redacted.make(`ws://127.0.0.1:9876/v1/tunnels/${key}`)),
        );
        expect(rejected._tag).toBe("InstaboxSocketError");
        expect(JSON.stringify(rejected)).not.toContain(key);
        expect(refused.closes).toEqual([1000]);
        const fiber = yield* Effect.forkChild(
          openOrcaTunnel(Redacted.make("ws://127.0.0.1:9876/v1/tunnels/pending")),
        );
        yield* Deferred.await(latch);
        yield* Fiber.interrupt(fiber);
        const exit = yield* Fiber.await(fiber);
        expect(Exit.isFailure(exit) && Cause.hasInterruptsOnly(exit.cause)).toBe(true);
        expect(pending.closes).toEqual([1000]);
        expect(sibling.closes).toEqual([]);
        yield* link.write(bytes);
      }),
    ).pipe(Effect.provide(layer)),
  );
  expect(dials).toBe(3);
  expect(sibling.closes).toEqual([1000]);
  expect(refused.closes).toEqual([1000]);
  expect(pending.closes).toEqual([1000]);
});
