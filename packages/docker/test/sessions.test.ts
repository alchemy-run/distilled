import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { Duplex } from "node:stream";
import * as Docker from "@distilled.cloud/docker";
import * as Attach from "@distilled.cloud/docker/Attach";
import * as Endpoint from "@distilled.cloud/docker/Endpoint";
import * as Exec from "@distilled.cloud/docker/Exec";
import * as DockerNodeHttpClient from "@distilled.cloud/docker/NodeHttpClient";
import * as Streams from "@distilled.cloud/docker/Streams";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Headers from "effect/http/Headers";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { expect, it } from "vitest";

const origin = "https://engine.example.test";
const upgradeHead = Buffer.from(
  "HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\n",
);
const frame = (type: number, payload: Uint8Array) => {
  const header = Buffer.alloc(8);
  header[0] = type;
  header.writeUInt32BE(payload.length, 4);
  return Buffer.concat([header, payload]);
};

it("keeps the upgraded socket scoped, including prefetch and a native stdin half-close", async () => {
  const peers = new Set<Duplex>();
  const received: Array<Buffer> = [];
  const closed = Promise.withResolvers<void>();
  let halfClosed = false;
  let upgrades = 0;
  const server = createServer((_request, response) => response.end("OK"));
  server.on("upgrade", (_request, socket, head) => {
    upgrades++;
    peers.add(socket);
    socket.allowHalfOpen = true;
    socket.on("error", () => {});
    socket.once("close", () => {
      peers.delete(socket);
      closed.resolve();
    });
    if (head.length) received.push(head);
    // One write deliberately includes data beyond the HTTP response head.
    socket.write(Buffer.concat([upgradeHead, frame(1, Uint8Array.of(0, 255, 42))]));
    socket.on("data", (chunk: Buffer) => received.push(chunk));
    socket.once("end", () => {
      halfClosed = true;
      socket.end(frame(2, Uint8Array.of(7)));
    });
  });
  server.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const base = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
    await Effect.runPromise(
      Effect.scoped(
        Effect.gen(function* () {
          const socket = yield* Attach.open({
            id: "fixture",
            stdin: true,
            stdout: true,
            stderr: true,
          });
          const reader = yield* Streams.demultiplex(Streams.socketBytes(socket)).pipe(
            Stream.runCollect,
            Effect.forkChild,
          );
          yield* Effect.scoped(
            Effect.gen(function* () {
              const writer = yield* socket.writer;
              yield* writer.write(Uint8Array.of(17, 0, 255));
            }),
          );
          expect(yield* Fiber.join(reader)).toEqual([
            { channel: "stdout", bytes: Uint8Array.of(0, 255, 42) },
            { channel: "stderr", bytes: Uint8Array.of(7) },
          ]);
          yield* Effect.promise(() => closed.promise);
          expect(halfClosed).toBe(true);
          expect(Buffer.concat(received)).toEqual(Buffer.from([17, 0, 255]));
          // The agent remains usable; the scope released the connection.
          expect(yield* Docker.pingSystem({})).toBe("OK");
        }),
      ).pipe(
        Effect.provide(DockerNodeHttpClient.layerTcp({ origin: base, apiVersion: "1.44" })),
        Effect.timeout("5 seconds"),
      ),
    );
    expect(upgrades).toBe(1);
  } finally {
    for (const peer of peers) peer.destroy();
    server.close();
    server.closeAllConnections();
  }
}, 10_000);

it("preserves raw TTY bytes and interrupts an upgraded read without closing the shared layer", async () => {
  const peers = new Set<Duplex>();
  const received = Promise.withResolvers<void>();
  const closed = Promise.withResolvers<void>();
  const seen: Array<Uint8Array> = [];
  const server = createServer((_request, response) => response.end("OK"));
  server.on("upgrade", (_request, socket) => {
    peers.add(socket);
    socket.on("error", () => {});
    socket.once("close", () => {
      peers.delete(socket);
      closed.resolve();
    });
    socket.write(Buffer.concat([upgradeHead, Buffer.from([0, 255, 13, 10])]));
    // Observe the client's FIN and reciprocally close this synthetic server.
    socket.once("end", () => socket.end());
    socket.resume();
  });
  server.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const base = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
    await Effect.runPromise(
      Effect.gen(function* () {
        const reader = yield* Effect.scoped(
          Effect.gen(function* () {
            const socket = yield* Exec.startAttached({ id: "fixture", Tty: true });
            yield* Streams.socketBytes(socket).pipe(
              Stream.runForEach((bytes) =>
                Effect.sync(() => {
                  seen.push(bytes);
                  if (seen.reduce((n, chunk) => n + chunk.length, 0) >= 4) received.resolve();
                }),
              ),
            );
          }),
        ).pipe(Effect.forkChild);
        yield* Effect.promise(() => received.promise);
        yield* Fiber.interrupt(reader);
        yield* Effect.promise(() => closed.promise);
        expect(Buffer.concat(seen)).toEqual(Buffer.from([0, 255, 13, 10]));
        expect(yield* Docker.pingSystem({})).toBe("OK");
      }).pipe(
        Effect.provide(DockerNodeHttpClient.layerTcp({ origin: base, apiVersion: "1.44" })),
        Effect.timeout("5 seconds"),
      ),
    );
  } finally {
    for (const peer of peers) peer.destroy();
    server.close();
    server.closeAllConnections();
  }
}, 10_000);

it("rejects refused or invalid upgrades once, closes failed request scopes, and redacts acquisition errors", async () => {
  const bearer = "synthetic-upgrade-bearer";
  const statuses = [200, 401, 307, 101, 101];
  const signals: Array<AbortSignal> = [];
  let acquisitions = 0;
  const client = HttpClient.make((request, _url, signal) => {
    const status = statuses[signals.length]!;
    signals.push(signal);
    expect(request.headers.authorization).toBe("Bearer " + bearer);
    expect(request.headers.upgrade).toBe("tcp");
    const response = HttpClientResponse.fromWeb(
      request,
      new Response(null, {
        status: status === 101 ? 200 : status,
        headers: { location: "https://other.example.test/never" },
      }),
    );
    if (status === 101) {
      Object.defineProperties(response, {
        status: { value: 101 },
        headers: {
          value: Headers.fromInput({
            connection: "keep-alive, Upgrade",
            upgrade: signals.length === 4 ? "websocket" : "TCP",
          }),
        },
        upgrade: {
          value: Effect.suspend(() => {
            acquisitions++;
            return Effect.fail(
              new HttpClientError.HttpClientError({
                reason: new HttpClientError.TransportError({
                  request,
                  description: "Synthetic upgrade acquisition failure",
                }),
              }),
            );
          }),
        },
      });
    }
    return Effect.succeed(response);
  });
  const live = Endpoint.layer({
    origin,
    apiVersion: "1.44",
    apiKey: Redacted.make(bearer),
  }).pipe(Layer.provide(Layer.succeed(HttpClient.HttpClient, client)));
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        for (const [i, reason] of [
          "StatusCodeError",
          "StatusCodeError",
          "StatusCodeError",
          "DecodeError",
          "TransportError",
        ].entries()) {
          const error = yield* Exec.startAttached({ id: "fixture" }).pipe(Effect.flip);
          expect(HttpClientError.isHttpClientError(error)).toBe(true);
          if (HttpClientError.isHttpClientError(error)) {
            expect(error.reason._tag).toBe(reason);
            expect(error.reason.request.headers.authorization).not.toContain(bearer);
            expect(error.reason.request.body._tag).toBe("Empty");
          }
          expect(signals).toHaveLength(i + 1);
          // Rejection releases the request even while the caller scope lives.
          expect(signals[i]?.aborted).toBe(true);
        }
        expect(acquisitions).toBe(1);
      }),
    ).pipe(Effect.provide(live), Effect.timeout("5 seconds")),
  );
});

it("normalizes only a normal socket read close before Docker demultiplexing", async () => {
  const normal = new Socket.SocketError({ reason: new Socket.SocketCloseError({ code: 1000 }) });
  const abnormal = new Socket.SocketError({ reason: new Socket.SocketCloseError({ code: 1006 }) });
  const writeError = new Socket.SocketError({
    reason: new Socket.SocketWriteError({ cause: new Error("Synthetic write failure") }),
  });
  const fixture = (terminal: Socket.SocketError, prefix?: Uint8Array) => {
    let sent = false;
    return Socket.make({
      reader: Effect.succeed({
        pull: Effect.suspend(() => {
          if (prefix !== undefined && !sent) {
            sent = true;
            return Effect.succeed([prefix] as const);
          }
          return Effect.fail(terminal);
        }),
        upgrade: Socket.SocketUpgradeError.unsupported,
      }),
      writer: Effect.succeed({ write: () => Effect.void, writeAll: () => Effect.void }),
    });
  };
  expect(
    await Effect.runPromise(Streams.socketBytes(fixture(normal)).pipe(Stream.runCollect)),
  ).toEqual([]);
  const partial = Uint8Array.of(1, 0, 0, 0, 0, 0, 0, 2, 42);
  expect(
    await Effect.runPromise(
      Streams.demultiplex(Streams.socketBytes(fixture(normal, partial))).pipe(
        Stream.runCollect,
        Effect.flip,
      ),
    ),
  ).toMatchObject({ _tag: "DockerFrameError", reason: "TruncatedFrame" });
  for (const error of [abnormal, writeError]) {
    expect(
      await Effect.runPromise(
        Streams.socketBytes(fixture(error)).pipe(Stream.runCollect, Effect.flip),
      ),
    ).toBe(error);
  }
});

it("reports only the exact terminated exec's real exit code", async () => {
  const id = "fixture-id";
  const reports: Array<unknown> = [
    { ID: id, Running: false, ExitCode: 0 },
    { ID: id, Running: false, ExitCode: 7 },
    { ID: id, Running: true, ExitCode: -1 },
    { ID: id, Running: false },
    { ID: "other", Running: false, ExitCode: 0 },
    { ID: id, ExitCode: 0 },
    { ID: id, Running: false, ExitCode: -1 },
    { ID: id, Running: false, ExitCode: 1.5 },
    { ID: id, Running: false, ExitCode: 9007199254740992 },
    null,
  ];
  let calls = 0;
  const client = HttpClient.make((request) =>
    Effect.succeed(HttpClientResponse.fromWeb(request, Response.json(reports[calls++]))),
  );
  const live = Endpoint.layer({ origin, apiVersion: "1.44" }).pipe(
    Layer.provide(Layer.succeed(HttpClient.HttpClient, client)),
  );
  await Effect.runPromise(
    Effect.gen(function* () {
      expect(yield* Exec.inspectExit({ id })).toBe(0);
      expect(yield* Exec.inspectExit({ id })).toBe(7);
      expect(yield* Exec.inspectExit({ id }).pipe(Effect.flip)).toMatchObject({
        _tag: "DockerExecError",
        reason: "Running",
      });
      for (const _ of reports.slice(3)) {
        expect(yield* Exec.inspectExit({ id }).pipe(Effect.flip)).toMatchObject({
          _tag: "DockerExecError",
          reason: "InvalidInspection",
        });
      }
    }).pipe(Effect.provide(live)),
  );
  expect(calls).toBe(reports.length);
});

it("provides the guarded portable client instead of the injected raw transport", async () => {
  const calls: Array<string> = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    calls.push(String(input));
    expect(init?.redirect).toBe("manual");
    expect(init?.cache).toBe("no-store");
    return new Response(null, {
      status: 307,
      headers: { location: "https://other.example.test/never" },
    });
  };
  const live = Endpoint.layer({ origin, apiVersion: "1.44" }).pipe(
    Layer.provide(FetchHttpClient.layer),
  );
  const error = await Effect.runPromise(
    Docker.createContainer({ Image: "synthetic", Env: ["MARKER=synthetic-body"] }).pipe(
      Effect.provide(live),
      Effect.provideService(FetchHttpClient.Fetch, fetch),
      Effect.provideService(FetchHttpClient.RequestInit, { redirect: "follow", cache: "no-store" }),
      Effect.flip,
    ),
  );
  expect(HttpClientError.isHttpClientError(error)).toBe(true);
  if (HttpClientError.isHttpClientError(error)) {
    expect(error.reason._tag).toBe("InvalidUrlError");
    expect(error.reason.request.body._tag).toBe("Empty");
    expect(JSON.stringify(error)).not.toContain("synthetic-body");
  }
  expect(calls).toHaveLength(1);
});
