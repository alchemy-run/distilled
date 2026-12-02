import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import * as Credentials from "../src/credentials.ts";
import {
  connectSandboxEvents,
  decodeServerFrame,
  encodeClientFrame,
  extractRegionFromSandboxId,
  makeVersionFilter,
  MAX_FRAME_BYTES,
  sandboxEventsUrl,
  toSdkState,
  WIRE_TO_SDK_STATE,
  type ServerFrame,
} from "../src/events.ts";
import { failureOf, mockClient, noRetry } from "./helpers.ts";

describe("extractRegionFromSandboxId", () => {
  test("reads the tag after the dash of `<base58>-<region>`", () => {
    expect(extractRegionFromSandboxId("7fJkQ2mN8pL3xR5tV9wA1b-region-a")).toBe("region-a");
    expect(extractRegionFromSandboxId("3bCd4EfG5hJk6LmN7pQr8s-eu")).toBe("eu");
  });

  test("a bare UUID or an id with no tag is `_`", () => {
    expect(extractRegionFromSandboxId("0f8fad5b-d9cb-469f-a165-70867728950e")).toBe("_");
    expect(extractRegionFromSandboxId("7fJkQ2mN8pL3xR5tV9wA1b")).toBe("_");
    expect(extractRegionFromSandboxId("7fJkQ2mN8pL3xR5tV9wA1b-")).toBe("_");
  });
});

describe("states", () => {
  test("decodes wire states as the protocol's sdk_state_decoding, anything else unknown", () => {
    expect(WIRE_TO_SDK_STATE.booting).toBe("starting");
    expect(toSdkState("running")).toBe("started");
    expect(toSdkState("lost")).toBe("error");
    expect(toSdkState("hibernating")).toBe("unknown");
    expect(toSdkState("toString")).toBe("unknown");
  });
});

describe("frames", () => {
  // The protocol document's example server frames, verbatim.
  const examples: Array<ServerFrame> = [
    {
      type: "snapshot",
      id: "7fJkQ2mN8pL3xR5tV9wA1b-region-a",
      status: "pending",
      version: 3,
      error: null,
    },
    {
      type: "event",
      id: "7fJkQ2mN8pL3xR5tV9wA1b-region-a",
      status: "running",
      version: 5,
      error: null,
    },
    {
      type: "event",
      id: "7fJkQ2mN8pL3xR5tV9wA1b-region-a",
      status: "failed",
      version: 6,
      error: "sandbox unavailable",
    },
    { type: "error", id: "3bCd4EfG5hJk6LmN7pQr8s-region-a", code: "NOT_FOUND", was_known: true },
    {
      type: "error",
      id: "7fJkQ2mN8pL3xR5tV9wA1b-region-a",
      code: "LIMIT",
      message: "subscriptions per socket",
    },
    { type: "error", id: null, code: "LIMIT", message: "inbound frame rate" },
    { type: "error", id: null, code: "MALFORMED", message: "frame carries 1001 ids (max 1000)" },
    { type: "error", id: "not-an-id", code: "MALFORMED", message: "invalid sandbox id" },
    { type: "ping" },
    { type: "pong" },
  ];

  test("decodes every example server frame", async () => {
    for (const frame of examples) {
      const decoded = await Effect.runPromise(decodeServerFrame(JSON.stringify(frame)));
      expect(decoded).toEqual(Option.some(frame));
    }
  });

  test("an unknown frame type is skipped; a malformed known one fails", async () => {
    expect(await Effect.runPromise(decodeServerFrame(`{"type":"hello"}`))).toEqual(Option.none());
    for (const bad of [`{"type":"snapshot","id":"a"}`, `not json`, `[1]`]) {
      const exit = await Effect.runPromiseExit(decodeServerFrame(bad));
      expect(failureOf(exit)?._tag).toBe("SandboxEventsError");
    }
  });

  test("encodes client frames as the protocol shows them", async () => {
    const subscribe = await Effect.runPromise(
      encodeClientFrame({
        type: "subscribe",
        ids: [
          { id: "7fJkQ2mN8pL3xR5tV9wA1b-region-a", known: false },
          { id: "3bCd4EfG5hJk6LmN7pQr8s-region-a", known: true },
        ],
      }),
    );
    expect(JSON.parse(subscribe)).toEqual({
      type: "subscribe",
      ids: [
        { id: "7fJkQ2mN8pL3xR5tV9wA1b-region-a", known: false },
        { id: "3bCd4EfG5hJk6LmN7pQr8s-region-a", known: true },
      ],
    });
    expect(
      JSON.parse(await Effect.runPromise(encodeClientFrame({ type: "unsubscribe", ids: ["a"] }))),
    ).toEqual({ type: "unsubscribe", ids: ["a"] });
    expect(await Effect.runPromise(encodeClientFrame({ type: "pong" }))).toBe(`{"type":"pong"}`);
  });
});

describe("makeVersionFilter", () => {
  const state = (type: "snapshot" | "event", version: number, status = "running"): ServerFrame => ({
    type,
    id: "a",
    status,
    version,
    error: null,
  });

  test("applies equal and higher versions, drops lower ones, per id", () => {
    const filter = makeVersionFilter();
    expect(filter.known("a")).toBe(false);
    expect(filter.accept(state("event", 5))).toBe(true);
    expect(filter.known("a")).toBe(true);
    expect(filter.accept(state("snapshot", 3))).toBe(false);
    expect(filter.accept(state("snapshot", 5, "stopped"))).toBe(true);
    expect(filter.accept(state("event", 6))).toBe(true);
    expect(filter.accept({ ...state("event", 1), id: "b" } as ServerFrame)).toBe(true);
    expect(filter.accept({ type: "error", id: "a", code: "NOT_FOUND" })).toBe(true);
    filter.forget("a");
    expect(filter.accept(state("event", 1))).toBe(true);
  });
});

describe("sandboxEventsUrl", () => {
  test("keeps the API base path and switches to ws(s)", () => {
    expect(sandboxEventsUrl("https://api.daytona.com", "eu")).toBe(
      "wss://api.daytona.com/events/eu",
    );
    expect(sandboxEventsUrl("http://localhost:8080/v2/", "_")).toBe(
      "ws://localhost:8080/v2/events/_",
    );
  });
});

/** A WebSocket the test plays the server of. */
class FakeWebSocket {
  static last: FakeWebSocket | undefined;
  readyState = 0;
  readonly sent: Array<string> = [];
  private readonly listeners = new Map<string, Set<(event: unknown) => void>>();

  readonly url: string;
  readonly options: Socket.WebSocketConstructorOptions | undefined;

  constructor(url: string, options: Socket.WebSocketConstructorOptions | undefined) {
    this.url = url;
    this.options = options;
    FakeWebSocket.last = this;
    queueMicrotask(() => {
      this.readyState = 1;
      this.emit("open", {});
    });
  }

  addEventListener(type: string, listener: (event: unknown) => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
  }

  removeEventListener(type: string, listener: (event: unknown) => void) {
    this.listeners.get(type)?.delete(listener);
  }

  send(data: string) {
    this.sent.push(data);
  }

  close(code = 1000, reason = "") {
    if (this.readyState >= 2) return;
    this.readyState = 3;
    this.emit("close", { code, reason });
  }

  serverSend(frame: unknown) {
    this.emit("message", { data: JSON.stringify(frame) });
  }

  private emit(type: string, event: unknown) {
    for (const listener of Array.from(this.listeners.get(type) ?? [])) listener(event);
  }
}

const eventsLayer = () => {
  const http = mockClient(({ url }) =>
    url.pathname === "/v2/events/region-a/ticket"
      ? Response.json({ ticket: "k7Qm", expires_in_ms: 30000, subprotocol: "daytona.events.v1" })
      : Response.json({}, { status: 404 }),
  );
  const layer = Layer.mergeAll(
    http.layer,
    noRetry,
    Layer.succeed(
      Socket.WebSocketConstructor,
      (url, options) => new FakeWebSocket(url, options) as unknown as Socket.WebSocketLike,
    ),
    Layer.orDie(
      Credentials.fromApiKey({ apiKey: Redacted.make("k"), apiBaseUrl: "https://api.test/v2" }),
    ),
  );
  return { http, layer };
};

const waitUntil = (predicate: () => boolean, timeoutMs = 1000) =>
  Effect.promise(
    () =>
      new Promise<void>((resolve) => {
        const deadline = Date.now() + timeoutMs;
        const check = () => {
          if (predicate() || Date.now() >= deadline) resolve();
          else setTimeout(check, 5);
        };
        check();
      }),
  );

describe("connectSandboxEvents", () => {
  test("opens with the ticket, subscribes, answers pings and drops stale versions", async () => {
    const { http, layer } = eventsLayer();
    const frames = await Effect.runPromise(
      Effect.scoped(
        Effect.gen(function* () {
          const connection = yield* connectSandboxEvents({
            initialSubscriptions: [{ id: "7fJkQ2mN8pL3xR5tV9wA1b-region-a" }],
          });
          expect(connection.region).toBe("region-a");
          const ws = FakeWebSocket.last!;
          expect(ws.url).toBe("wss://api.test/v2/events/region-a");
          expect(ws.options).toEqual(["daytona.events.v1", "daytona.ticket.k7Qm"]);
          expect(ws.sent.map((s) => JSON.parse(s))).toEqual([
            { type: "subscribe", ids: [{ id: "7fJkQ2mN8pL3xR5tV9wA1b-region-a", known: false }] },
          ]);
          const id = "7fJkQ2mN8pL3xR5tV9wA1b-region-a";
          ws.serverSend({ type: "snapshot", id, status: "pending", version: 3, error: null });
          ws.serverSend({ type: "ping" });
          ws.serverSend({ type: "event", id, status: "running", version: 5, error: null });
          ws.serverSend({ type: "snapshot", id, status: "pending", version: 4, error: null });
          ws.serverSend({ type: "event", id, status: "stopped", version: 7, error: null });
          const collected = yield* connection.events.pipe(Stream.take(3), Stream.runCollect);
          // A re-subscribe marks an id the connection has seen as known.
          yield* connection.subscribe([id]);
          yield* waitUntil(() => ws.sent.length >= 3);
          expect(ws.sent.slice(1).map((s) => JSON.parse(s))).toEqual([
            { type: "pong" },
            { type: "subscribe", ids: [{ id, known: true }] },
          ]);
          return collected;
        }),
      ).pipe(Effect.provide(layer)),
    );
    expect(
      frames.map((f) => (f.type === "snapshot" || f.type === "event" ? f.version : f.type)),
    ).toEqual([3, 5, 7]);
    expect(http.sent[0]?.url.pathname).toBe("/v2/events/region-a/ticket");
    expect(http.sent[0]?.method).toBe("POST");
  });

  test("a 4401 close fails the stream with the close code; 1000 ends it", async () => {
    const { layer } = eventsLayer();
    const exit = await Effect.runPromiseExit(
      Effect.scoped(
        Effect.gen(function* () {
          const connection = yield* connectSandboxEvents({ region: "region-a" });
          const ws = FakeWebSocket.last!;
          queueMicrotask(() => ws.close(4401, "credential no longer valid"));
          return yield* Stream.runDrain(connection.events);
        }),
      ).pipe(Effect.provide(layer)),
    );
    expect(failureOf(exit)).toMatchObject({ _tag: "SandboxEventsError", closeCode: 4401 });

    const normal = await Effect.runPromiseExit(
      Effect.scoped(
        Effect.gen(function* () {
          const connection = yield* connectSandboxEvents({ region: "region-a" });
          const ws = FakeWebSocket.last!;
          queueMicrotask(() => ws.close(1000));
          return yield* Stream.runDrain(connection.events);
        }),
      ).pipe(Effect.provide(layer)),
    );
    expect(failureOf(normal)).toBeUndefined();
  });

  test("a region that is not one path segment fails before minting", async () => {
    const { http, layer } = eventsLayer();
    for (const region of ["a/b", "", ".", "..", "\ud800", "a?b", "a\nb", "a\u0000b"]) {
      const exit = await Effect.runPromiseExit(
        Effect.scoped(connectSandboxEvents({ region })).pipe(Effect.provide(layer)),
      );
      expect(failureOf(exit)).toMatchObject({ _tag: "SandboxEventsError", code: "INVALID_REGION" });
    }
    expect(http.sent).toHaveLength(0);
  });

  test("an idle connection answers a ping before anyone reads events", async () => {
    const { layer } = eventsLayer();
    const sent = await Effect.runPromise(
      Effect.scoped(
        Effect.gen(function* () {
          yield* connectSandboxEvents({ region: "region-a" });
          const ws = FakeWebSocket.last!;
          ws.serverSend({ type: "ping" });
          yield* waitUntil(() => ws.sent.length > 0);
          return ws.sent.map((s) => JSON.parse(s));
        }),
      ).pipe(Effect.provide(layer)),
    );
    expect(sent).toEqual([{ type: "pong" }]);
  });

  test("frames wait for a reader; too many unread fail the stream with BUFFER_OVERFLOW", async () => {
    const { layer } = eventsLayer();
    const exit = await Effect.runPromiseExit(
      Effect.scoped(
        Effect.gen(function* () {
          const connection = yield* connectSandboxEvents({ region: "region-a" });
          const ws = FakeWebSocket.last!;
          const event = (i: number) =>
            ws.serverSend({
              type: "event",
              id: `s${i}`,
              status: "running",
              version: 1,
              error: null,
            });
          for (let i = 0; i < 1000; i++) event(i);
          // Unread frames do not hold up a pong.
          ws.serverSend({ type: "ping" });
          yield* waitUntil(() => ws.sent.length > 0);
          expect(ws.sent.map((s) => JSON.parse(s))).toEqual([{ type: "pong" }]);
          for (let i = 1000; i < 1100; i++) event(i);
          yield* waitUntil(() => ws.readyState === 3);
          // The WebSocket closes immediately on overflow, before the outer scope ends.
          expect(ws.readyState).toBe(3);
          return yield* Stream.runCount(connection.events);
        }),
      ).pipe(Effect.provide(layer)),
    );
    expect(failureOf(exit)).toMatchObject({ _tag: "SandboxEventsError", code: "BUFFER_OVERFLOW" });
  });

  test("subscribe and unsubscribe split ids by count and by the frame byte cap", async () => {
    const { layer } = eventsLayer();
    const sent = await Effect.runPromise(
      Effect.scoped(
        Effect.gen(function* () {
          const connection = yield* connectSandboxEvents({ region: "region-a" });
          const ws = FakeWebSocket.last!;
          // 1,000 long region-tagged ids: under the count cap, over the byte cap.
          const ids = Array.from(
            { length: 1000 },
            (_, i) => `${String(i).padStart(4, "0")}${"x".repeat(150)}-region-a`,
          );
          yield* connection.subscribe(ids);
          const subscribeFrames = ws.sent.length;
          yield* connection.unsubscribe(ids);
          // 2,500 short ids: under the byte cap per 1,000, over the count cap.
          yield* connection.unsubscribe(Array.from({ length: 2500 }, (_, i) => `s${i}`));
          return { frames: [...ws.sent], subscribeFrames, ids };
        }),
      ).pipe(Effect.provide(layer)),
    );
    const decoded = sent.frames.map((f) => JSON.parse(f));
    const subscribes = decoded.slice(0, sent.subscribeFrames);
    expect(subscribes.length).toBeGreaterThan(1);
    expect(subscribes.flatMap((f) => f.ids.map((e: { id: string }) => e.id))).toEqual(sent.ids);
    for (const frame of sent.frames) {
      expect(new TextEncoder().encode(frame).byteLength).toBeLessThanOrEqual(MAX_FRAME_BYTES);
    }
    const unsubscribes = decoded.slice(sent.subscribeFrames);
    const longIds = unsubscribes.filter((f) => f.ids[0].length > 10);
    expect(longIds.length).toBeGreaterThan(1);
    expect(longIds.flatMap((f) => f.ids)).toEqual(sent.ids);
    const shortIds = unsubscribes.filter((f) => f.ids[0].length <= 10);
    expect(shortIds.map((f) => f.ids.length)).toEqual([1000, 1000, 500]);
  });

  test("an id too large for any frame fails with FRAME_TOO_LARGE and sends nothing", async () => {
    const { layer } = eventsLayer();
    const result = await Effect.runPromise(
      Effect.scoped(
        Effect.gen(function* () {
          const connection = yield* connectSandboxEvents({ region: "region-a" });
          const ws = FakeWebSocket.last!;
          const exit = yield* Effect.exit(
            connection.subscribe(["ok", "x".repeat(MAX_FRAME_BYTES)]),
          );
          return { exit, sent: ws.sent.length };
        }),
      ).pipe(Effect.provide(layer)),
    );
    expect(failureOf(result.exit)).toMatchObject({
      _tag: "SandboxEventsError",
      code: "FRAME_TOO_LARGE",
    });
    expect(result.sent).toBe(0);
  });
});
