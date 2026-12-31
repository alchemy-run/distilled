import { once } from "node:events";
import type { AddressInfo } from "node:net";
import * as Docker from "@distilled.cloud/docker";
import * as Attach from "@distilled.cloud/docker/WebSocketAttach";
import * as NodeWS from "@effect/platform-node/NodeWS";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Socket from "effect/socket/Socket";
import { expect, it } from "vitest";

type EventName = "open" | "message" | "error" | "close";
type Listener = (event: Socket.WebSocketEvent) => void;

class FixtureSocket implements Socket.WebSocketLike {
  readyState = 1;
  readonly writes: Array<Attach.Frame> = [];
  readonly closeCodes: number[] = [];
  private readonly listeners = new Map<EventName, Set<Listener>>();

  addEventListener(type: EventName, listener: Listener) {
    const listeners = this.listeners.get(type) ?? new Set<Listener>();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: EventName, listener: Listener) {
    this.listeners.get(type)?.delete(listener);
  }

  private emit(type: EventName, event: Socket.WebSocketEvent) {
    for (const listener of this.listeners.get(type) ?? []) listener(event);
  }

  send(data: Attach.Frame) {
    this.writes.push(data);
    this.receive(data);
  }

  receive(data: Attach.Frame) {
    this.emit("message", { data });
  }

  close(code = 1000) {
    if (this.readyState === 3) return;
    this.readyState = 3;
    this.closeCodes.push(code);
    this.emit("close", { code, reason: "private peer reason" });
  }
}

const live = (apiBaseUrl: string, apiKey?: Redacted.Redacted<string>) =>
  Layer.merge(Docker.fromApiKey({ apiBaseUrl, apiKey }), FetchHttpClient.layer);

it("round trips binary and text through a native WebSocket and preserves the peer close code", async () => {
  const server = new NodeWS.WebSocketServer({ host: "127.0.0.1", port: 0 });
  const requests: Array<string | undefined> = [];
  const closed = Promise.withResolvers<void>();
  server.on("connection", (peer, request) => {
    requests.push(request.url);
    peer.on("error", () => {});
    peer.once("close", () => closed.resolve());
    peer.on("message", (data, isBinary) => {
      peer.send(data, { binary: isBinary });
      if (!isBinary) peer.close(1008, "synthetic peer detail");
    });
  });
  try {
    await once(server, "listening");
    const apiBaseUrl = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
    await Effect.runPromise(
      Effect.gen(function* () {
        const binary = Uint8Array.of(255, 0, 13, 10);
        yield* Attach.write({ data: binary });
        expect(yield* Attach.read()).toEqual([binary]);
        yield* Attach.write({ data: "raw text" });
        expect(yield* Attach.read()).toEqual(["raw text"]);
        const error = yield* Attach.read().pipe(Effect.flip);
        expect(error).toMatchObject({ reason: "SocketCloseError", closeCode: 1008 });
        expect(JSON.stringify(error)).not.toContain("synthetic peer detail");
        expect(yield* Attach.write({ data: "late" }).pipe(Effect.flip)).toBe(error);
      }).pipe(
        Effect.provide(Attach.attach({ id: "fixture", stdin: true, stdout: true })),
        Effect.provide(live(apiBaseUrl)),
        Effect.provide(NodeWS.layerWebSocketConstructor),
        Effect.timeout("5 seconds"),
      ),
    );
    await closed.promise;
    expect(requests).toEqual(["/containers/fixture/attach/ws?stream=true&stdin=true&stdout=true"]);
  } finally {
    for (const peer of server.clients) peer.terminate();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}, 10_000);

it("shares one scoped raw attachment, serializes pending reads and closes the entire socket", async () => {
  const fixture = new FixtureSocket();
  const connections: Array<{ url: string; options?: Socket.WebSocketConstructorOptions }> = [];
  let httpCalls = 0;
  const constructor = Layer.succeed(Socket.WebSocketConstructor, (url, options) => {
    connections.push({ url, options });
    return fixture;
  });
  await Effect.runPromise(
    Effect.gen(function* () {
      const first = yield* Attach.read().pipe(Effect.forkChild);
      yield* Effect.yieldNow;
      const second = yield* Attach.read().pipe(Effect.forkChild);
      yield* Effect.yieldNow;
      const binary = Uint8Array.of(0, 255, 7);
      yield* Attach.write({ data: binary });
      expect(yield* Fiber.join(first)).toEqual([binary]);
      yield* Attach.write({ data: "raw text" });
      expect(yield* Fiber.join(second)).toEqual(["raw text"]);
      yield* Attach.close();
      expect(yield* Attach.write({ data: "late" }).pipe(Effect.flip)).toMatchObject({
        reason: "Closed",
      });
      const closed = yield* Attach.read().pipe(Effect.flip);
      expect(closed).toMatchObject({
        _tag: "DockerWebSocketAttachError",
        reason: "SocketCloseError",
        closeCode: 1000,
      });
      expect(JSON.stringify(closed)).not.toContain("private peer reason");
      expect(yield* Attach.write({ data: "late again" }).pipe(Effect.flip)).toBe(closed);
    }).pipe(
      Effect.provide(Attach.attach({ id: "fixture/one", logs: true, stdin: true, stdout: true })),
      Effect.provide(live("http://engine.example.test/proxy/v1.57")),
      Effect.provide(constructor),
      Effect.provideService(FetchHttpClient.Fetch, () => {
        httpCalls++;
        return Promise.resolve(new Response(null));
      }),
      Effect.timeout("5 seconds"),
    ),
  );
  expect(httpCalls).toBe(0);
  expect(connections).toEqual([
    {
      url: "ws://engine.example.test/proxy/v1.57/containers/fixture%2Fone/attach/ws?logs=true&stream=true&stdin=true&stdout=true",
      options: undefined,
    },
  ]);
  expect(fixture.writes).toEqual([Uint8Array.of(0, 255, 7), "raw text"]);
  expect(fixture.closeCodes).toEqual([1000]);
});

it("delivers buffered output before a peer close, then refuses subsequent writes", async () => {
  const fixture = new FixtureSocket();
  const constructor = Layer.succeed(Socket.WebSocketConstructor, () => fixture);
  await Effect.runPromise(
    Effect.gen(function* () {
      yield* Effect.sync(() => {
        fixture.receive(Uint8Array.of(42));
        fixture.close(1008);
      });
      expect(yield* Attach.read()).toEqual([Uint8Array.of(42)]);
      const failure = yield* Attach.read().pipe(Effect.flip);
      expect(failure).toMatchObject({ reason: "SocketCloseError", closeCode: 1008 });
      expect(yield* Attach.write({ data: "late" }).pipe(Effect.flip)).toBe(failure);
    }).pipe(
      Effect.provide(Attach.attach({ id: "fixture", stdout: true })),
      Effect.provide(live("http://engine.example.test")),
      Effect.provide(constructor),
      Effect.timeout("5 seconds"),
    ),
  );
  expect(fixture.writes).toEqual([]);
  expect(fixture.closeCodes).toEqual([1008]);
});

it("preserves WSS bearer headers, refuses unsupported or insecure handshakes, and sanitizes failures", async () => {
  const marker = "synthetic-websocket-credential";
  const key = Redacted.make(marker);
  const attempts: Array<{ url: string; options?: Socket.WebSocketConstructorOptions }> = [];
  const constructor = Layer.succeed(Socket.WebSocketConstructor, (url, options) => {
    attempts.push({ url, options });
    throw new Error(marker);
  });
  const connection = Attach.attach({ id: "fixture", stdout: true });
  const failure = await Effect.runPromise(
    Effect.void.pipe(
      Effect.provide(connection),
      Effect.provide(live("https://engine.example.test/v1.57", key)),
      Effect.provide(constructor),
      Effect.flip,
    ),
  );
  expect(failure).toMatchObject({
    _tag: "DockerWebSocketAttachError",
    reason: "SocketOpenError",
    openKind: "Unknown",
  });
  expect(JSON.stringify(failure)).not.toContain(marker);
  expect(String(failure)).not.toContain(marker);
  expect(attempts).toEqual([
    {
      url: "wss://engine.example.test/v1.57/containers/fixture/attach/ws?stream=true&stdout=true",
      options: { protocols: undefined, headers: { authorization: "Bearer " + marker } },
    },
  ]);
  const unsupported = await Effect.runPromise(
    Effect.void.pipe(
      Effect.provide(connection),
      Effect.provide(live("https://engine.example.test/v1.57", key)),
      Effect.provide(Socket.layerWebSocketConstructorGlobal),
      Effect.flip,
    ),
  );
  expect(unsupported).toMatchObject({
    _tag: "DockerWebSocketAttachError",
    reason: "SocketOpenError",
  });
  for (const base of [
    "http://engine.example.test/v1.57",
    "https://user:password@engine.example.test/v1.57",
    "https://engine.example.test/v1.57#fragment",
  ]) {
    const rejected = await Effect.runPromise(
      Effect.void.pipe(
        Effect.provide(connection),
        Effect.provide(live(base, key)),
        Effect.provide(constructor),
        Effect.flip,
      ),
    );
    expect(rejected).toMatchObject({ _tag: "SdkError" });
    expect(JSON.stringify(rejected)).not.toContain(marker);
  }
  const invalidHeader = await Effect.runPromise(
    Effect.void.pipe(
      Effect.provide(connection),
      Effect.provide(live("https://engine.example.test", Redacted.make(marker + "\n"))),
      Effect.provide(constructor),
      Effect.flip,
    ),
  );
  expect(invalidHeader).toMatchObject({ reason: { _tag: "EncodeError" } });
  expect(JSON.stringify(invalidHeader)).not.toContain(marker);
  expect(attempts).toHaveLength(1);
});
