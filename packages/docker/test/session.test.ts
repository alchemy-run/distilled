import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { Duplex } from "node:stream";
import * as Docker from "@distilled.cloud/docker";
import * as Session from "@distilled.cloud/docker/Session";
import * as NodeHttpClient from "@effect/platform-node/NodeHttpClient";
import * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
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

const upgradeHead = Buffer.from(
  "HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\n",
);
const frame = (type: number, payload: Uint8Array) => {
  const header = Buffer.alloc(8);
  header[0] = type;
  header.writeUInt32BE(payload.length, 4);
  return Buffer.concat([header, payload]);
};

const liveAt = (apiBaseUrl: string) =>
  Layer.merge(Docker.fromApiKey({ apiBaseUrl }), NodeHttpClient.layerNodeHttp);

it("opens the reader before writes, preserves prefetched output and half-closes only stdin", async () => {
  const peers = new Set<Duplex>();
  const received: Array<Buffer> = [];
  const closed = Promise.withResolvers<void>();
  let upgrades = 0;
  let halfClosed = false;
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
    const live = liveAt("http://127.0.0.1:" + (server.address() as AddressInfo).port);
    await Effect.runPromise(
      Effect.gen(function* () {
        yield* Effect.gen(function* () {
          yield* Session.write({ data: Uint8Array.of(17, 0, 255) });
          yield* Session.closeStdin();
          yield* Session.closeStdin();
          expect(yield* Session.write({ data: "late" }).pipe(Effect.flip)).toMatchObject({
            reason: "StdinClosed",
          });
          expect(yield* Session.output().pipe(Stream.runCollect)).toEqual([
            { channel: "stdout", bytes: Uint8Array.of(0, 255, 42) },
            { channel: "stderr", bytes: Uint8Array.of(7) },
          ]);
          expect(yield* Session.output().pipe(Stream.runCollect, Effect.flip)).toMatchObject({
            reason: "OutputAlreadyRead",
          });
        }).pipe(
          Effect.provide(
            Session.attach({
              id: "fixture",
              tty: false,
              stdin: true,
              stdout: true,
              stderr: true,
            }),
          ),
        );
        yield* Effect.promise(() => closed.promise);
        expect(halfClosed).toBe(true);
        expect(Buffer.concat(received)).toEqual(Buffer.from([17, 0, 255]));
        expect(yield* Docker.pingSystem({})).toBe("OK");
      }).pipe(Effect.provide(live), Effect.timeout("5 seconds")),
    );
    expect(upgrades).toBe(1);
  } finally {
    for (const peer of peers) peer.destroy();
    server.close();
    server.closeAllConnections();
  }
}, 10_000);

it("preserves raw TTY bytes and interrupts the connection scope without closing the HTTP layer", async () => {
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
    socket.once("end", () => socket.end());
    socket.resume();
  });
  server.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const live = liveAt("http://127.0.0.1:" + (server.address() as AddressInfo).port);
    await Effect.runPromise(
      Effect.gen(function* () {
        const reader = yield* Session.output().pipe(
          Stream.runForEach(({ channel, bytes }) =>
            Effect.sync(() => {
              expect(channel).toBe("tty");
              seen.push(bytes);
              if (seen.reduce((n, chunk) => n + chunk.length, 0) >= 4) received.resolve();
            }),
          ),
          Effect.provide(Session.exec({ id: "fixture", Tty: true })),
          Effect.forkChild,
        );
        yield* Effect.promise(() => received.promise);
        yield* Fiber.interrupt(reader);
        yield* Effect.promise(() => closed.promise);
        expect(Buffer.concat(seen)).toEqual(Buffer.from([0, 255, 13, 10]));
        expect(yield* Docker.pingSystem({})).toBe("OK");
      }).pipe(Effect.provide(live), Effect.timeout("5 seconds")),
    );
  } finally {
    for (const peer of peers) peer.destroy();
    server.close();
    server.closeAllConnections();
  }
}, 10_000);

const mockLive = (client: HttpClient.HttpClient, apiKey?: string) =>
  Layer.merge(
    Docker.fromApiKey({
      apiBaseUrl: "https://engine.example.test/v1.57",
      apiKey: apiKey === undefined ? undefined : Redacted.make(apiKey),
    }),
    Layer.succeed(HttpClient.HttpClient, client),
  );

const upgraded = (
  request: Parameters<typeof HttpClientResponse.fromWeb>[0],
  socket: Effect.Effect<Socket.Socket, HttpClientError.HttpClientError>,
  protocol = "TCP",
) =>
  Object.defineProperties(HttpClientResponse.fromWeb(request, new Response(null)), {
    status: { value: 101 },
    headers: { value: Headers.fromInput({ connection: "keep-alive, Upgrade", upgrade: protocol }) },
    upgrade: { value: socket },
  });

it("rejects non-101 and invalid upgrades once, releases refused scopes, and redacts failed acquisition", async () => {
  const bearer = "synthetic-upgrade-bearer";
  const statuses = [200, 401, 307, 308, 101, 101];
  const signals: Array<AbortSignal> = [];
  let acquisitions = 0;
  const client = HttpClient.make((request, _url, signal) => {
    const status = statuses[signals.length]!;
    signals.push(signal);
    expect(request.headers.authorization).toBe("Bearer " + bearer);
    expect(request.headers.upgrade).toBe("tcp");
    return Effect.succeed(
      status !== 101
        ? HttpClientResponse.fromWeb(
            request,
            new Response(null, {
              status,
              headers: { location: "https://other.example.test/never" },
            }),
          )
        : upgraded(
            request,
            Effect.suspend(() => {
              acquisitions++;
              return Effect.fail(
                new HttpClientError.HttpClientError({
                  reason: new HttpClientError.TransportError({
                    request,
                    description: "Synthetic refusal",
                  }),
                }),
              );
            }),
            signals.length === 5 ? "websocket" : "TCP",
          ),
    );
  });
  await Effect.runPromise(
    Effect.gen(function* () {
      for (const [i, status] of statuses.entries()) {
        const error = yield* Effect.void.pipe(
          Effect.provide(Session.exec({ id: "fixture" })),
          Docker.Retry.transient,
          Effect.flip,
        );
        if (i < 4) {
          expect(error).toMatchObject({ reason: "UnexpectedStatus", status });
        } else if (i === 4) {
          expect(error).toMatchObject({ reason: "InvalidUpgrade", status });
        } else {
          expect(HttpClientError.isHttpClientError(error)).toBe(true);
          if (HttpClientError.isHttpClientError(error)) {
            expect(error.reason.request.headers.authorization).not.toContain(bearer);
            expect(error.reason.request.body._tag).toBe("Empty");
          }
        }
        expect(signals).toHaveLength(i + 1);
        expect(signals[i]?.aborted).toBe(true);
      }
      expect(acquisitions).toBe(1);
    }).pipe(Effect.provide(mockLive(client, bearer)), Effect.timeout("5 seconds")),
  );
  const malformed = await Effect.runPromise(
    Effect.void.pipe(
      Effect.provide(Session.exec({ id: "fixture" })),
      Effect.provide(mockLive(client, bearer + "\n")),
      Effect.flip,
    ),
  );
  expect(HttpClientError.isHttpClientError(malformed)).toBe(true);
  expect(signals).toHaveLength(6);
});

it("redacts the encoded request and native URL-bearing causes at both upgrade boundaries", async () => {
  const id = "synthetic-private-path";
  const query = "synthetic-private-query";
  const bearer = "synthetic-private-bearer";
  const signals: Array<AbortSignal> = [];
  let acquisitions = 0;
  const client = HttpClient.make((request, url, signal) => {
    if (url.pathname.endsWith("/_ping")) {
      return Effect.succeed(HttpClientResponse.fromWeb(request, new Response("OK")));
    }
    signals.push(signal);
    expect(url.pathname).toContain(id);
    expect(request.headers.authorization).toBe("Bearer " + bearer);
    if (url.pathname.endsWith("/attach")) {
      expect(url.searchParams.get("detachKeys")).toBe(query);
    } else {
      expect(request.body._tag).not.toBe("Empty");
    }
    const failure = new HttpClientError.HttpClientError({
      reason: new HttpClientError.TransportError({
        request,
        description: "Could not open " + url.href,
        cause: new Error("Native failure " + url.href, {
          cause: new Error("Nested failure " + url.href),
        }),
      }),
    });
    return signals.length % 2 === 1
      ? Effect.fail(failure)
      : Effect.succeed(
          upgraded(
            request,
            Effect.suspend(() => {
              acquisitions++;
              return Effect.fail(failure);
            }),
          ),
        );
  });
  await Effect.runPromise(
    Effect.gen(function* () {
      for (const layer of [
        Session.attach({ id, detachKeys: query, tty: false }),
        Session.exec({ id, Tty: false, ConsoleSize: [24, 80] }),
      ]) {
        for (let attempt = 0; attempt < 2; attempt++) {
          const exit = yield* Effect.void.pipe(Effect.provide(layer), Effect.exit);
          expect(Exit.isFailure(exit)).toBe(true);
          if (Exit.isFailure(exit)) {
            const error = Cause.findErrorOption(exit.cause);
            expect(error._tag).toBe("Some");
            if (error._tag === "Some" && HttpClientError.isHttpClientError(error.value)) {
              expect(error.value.reason._tag).toBe("TransportError");
              expect(error.value.reason.request.url).toBe("https://engine.example.test/<redacted>");
              expect(error.value.reason.request.body._tag).toBe("Empty");
              expect(error.value.reason.request.headers.authorization).not.toContain(bearer);
            } else {
              expect.fail("Expected a typed HttpClientError");
            }
            for (const marker of [id, query, bearer]) {
              expect(JSON.stringify(exit.cause)).not.toContain(marker);
              expect(Cause.pretty(exit.cause)).not.toContain(marker);
            }
          }
          expect(signals.at(-1)?.aborted).toBe(true);
          expect(yield* Docker.pingSystem({})).toBe("OK");
        }
      }
    }).pipe(Effect.provide(mockLive(client, bearer)), Effect.timeout("5 seconds")),
  );
  expect(signals).toHaveLength(4);
  expect(acquisitions).toBe(2);
});

const normal = new Socket.SocketError({ reason: new Socket.SocketCloseError({ code: 1000 }) });
const abnormal = new Socket.SocketError({ reason: new Socket.SocketCloseError({ code: 1006 }) });

it("serializes a half-close behind a pending write even when peer output ends first", async () => {
  const order: Array<string> = [];
  await Effect.runPromise(
    Effect.gen(function* () {
      const writing = yield* Deferred.make<void>();
      const resume = yield* Deferred.make<void>();
      const closing = yield* Deferred.make<void>();
      const socket = Socket.make({
        reader: Effect.succeed({
          pull: Effect.fail(normal),
          upgrade: Socket.SocketUpgradeError.unsupported,
        }),
        writer: Effect.acquireRelease(
          Effect.succeed({
            write: () =>
              Effect.gen(function* () {
                order.push("write");
                yield* Deferred.succeed(writing, undefined);
                yield* Deferred.await(resume);
                order.push("written");
              }),
            writeAll: () => Effect.void,
          }),
          () =>
            Effect.sync(() => {
              order.push("half-close");
            }),
        ),
      });
      const client = HttpClient.make((request) =>
        Effect.succeed(upgraded(request, Effect.succeed(socket))),
      );
      yield* Effect.gen(function* () {
        const writer = yield* Session.write({ data: Uint8Array.of(255, 0) }).pipe(Effect.forkChild);
        yield* Deferred.await(writing);
        const closer = yield* Deferred.succeed(closing, undefined).pipe(
          Effect.andThen(Session.closeStdin()),
          Effect.forkChild,
        );
        yield* Deferred.await(closing);
        expect(yield* Session.output().pipe(Stream.runCollect)).toEqual([]);
        expect(order).toEqual(["write"]);
        yield* Deferred.succeed(resume, undefined);
        yield* Fiber.join(writer);
        yield* Fiber.join(closer);
        expect(order).toEqual(["write", "written", "half-close"]);
        yield* Session.closeStdin();
        expect(yield* Session.write({ data: "late" }).pipe(Effect.flip)).toMatchObject({
          reason: "StdinClosed",
        });
      }).pipe(
        Effect.provide(Session.exec({ id: "fixture", Tty: true })),
        Effect.provide(mockLive(client)),
      );
    }).pipe(Effect.timeout("5 seconds")),
  );
  expect(order).toEqual(["write", "written", "half-close"]);
});

const socketLive = (chunks: ReadonlyArray<Uint8Array>, terminal = normal) => {
  let index = 0;
  const socket = Socket.make({
    reader: Effect.succeed({
      pull: Effect.suspend(() =>
        index === chunks.length
          ? Effect.fail(terminal)
          : Effect.succeed([chunks[index++]!] as const),
      ),
      upgrade: Socket.SocketUpgradeError.unsupported,
    }),
    writer: Effect.succeed({
      write: () => Effect.fail(abnormal),
      writeAll: () => Effect.fail(abnormal),
    }),
  });
  return mockLive(
    HttpClient.make((request) => Effect.succeed(upgraded(request, Effect.succeed(socket)))),
  );
};

it("preserves frame errors as SessionError and socket failures as the original error", async () => {
  const good = frame(1, Uint8Array.of(0, 255, 7));
  const bytes = Buffer.concat([good, good.subarray(0, 7)]);
  const seen: Array<Session.Output> = [];
  const truncated = await Effect.runPromise(
    Session.output().pipe(
      Stream.runForEach((value) => Effect.sync(() => seen.push(value))),
      Effect.provide(Session.attach({ id: "fixture", tty: false })),
      Effect.provide(socketLive([bytes])),
      Effect.flip,
    ),
  );
  expect(seen).toEqual([{ channel: "stdout", bytes: Uint8Array.of(0, 255, 7) }]);
  expect(truncated).toBeInstanceOf(Session.SessionError);
  expect(truncated).toMatchObject({ _tag: "DockerSessionError", reason: "TruncatedFrame" });
  expect(
    await Effect.runPromise(
      Session.output().pipe(
        Stream.runDrain,
        Effect.provide(Session.exec({ id: "fixture" })),
        Effect.provide(socketLive([good], abnormal)),
        Effect.flip,
      ),
    ),
  ).toBe(abnormal);
  expect(
    await Effect.runPromise(
      Session.write({ data: "fixture" }).pipe(
        Effect.provide(Session.exec({ id: "fixture" })),
        Effect.provide(socketLive([])),
        Effect.flip,
      ),
    ),
  ).toBe(abnormal);
});

it("reports only a matching stopped exec's natural exit code, never EOF or missing state", async () => {
  const id = "fixture-id";
  const reports = [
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
  const live = mockLive(
    HttpClient.make((request) =>
      Effect.succeed(HttpClientResponse.fromWeb(request, Response.json(reports[calls++]))),
    ),
  );
  await Effect.runPromise(
    Effect.gen(function* () {
      expect(yield* Session.inspectExit({ id })).toBe(0);
      expect(yield* Session.inspectExit({ id })).toBe(7);
      expect(yield* Session.inspectExit({ id }).pipe(Effect.flip)).toMatchObject({
        reason: "Running",
      });
      for (const _ of reports.slice(3)) {
        expect(yield* Session.inspectExit({ id }).pipe(Effect.flip)).toMatchObject({
          reason: "InvalidInspection",
        });
      }
    }).pipe(Effect.provide(live)),
  );
  expect(calls).toBe(reports.length);
});

it("does not send a start request through native Fetch, which cannot upgrade", async () => {
  let calls = 0;
  const live = Layer.merge(
    FetchHttpClient.layer,
    Docker.fromApiKey({
      apiBaseUrl: "https://engine.example.test/v1.57",
    }),
  );
  const error = await Effect.runPromise(
    Effect.void.pipe(
      Effect.provide(Session.exec({ id: "fixture" })),
      Effect.provide(live),
      Effect.provideService(FetchHttpClient.Fetch, () => {
        calls++;
        return Promise.resolve(new Response(null));
      }),
      Effect.flip,
    ),
  );
  expect(HttpClientError.isHttpClientError(error)).toBe(true);
  expect(calls).toBe(0);
});
