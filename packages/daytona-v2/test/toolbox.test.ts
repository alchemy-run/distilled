import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import * as Credentials from "../src/credentials.ts";
import {
  attachPty,
  decodeSse,
  downloadFiles,
  extractBoundary,
  isMultipartComplete,
  parseMultipart,
  parseSseEvents,
  streamProcessLogs,
  uploadFiles,
  watchFiles,
  withSandboxToken,
} from "../src/toolbox.ts";
import { failureOf, mockClient, noRetry, sandboxCredentials, sseResponse } from "./helpers.ts";

const bytes = (...parts: Array<string | number[]>) =>
  new Uint8Array(
    parts.flatMap((part) =>
      typeof part === "string" ? Array.from(new TextEncoder().encode(part)) : part,
    ),
  );

const run = <A, E>(effect: Effect.Effect<A, E>) => Effect.runPromiseExit(effect);

describe("parseSseEvents", () => {
  test("reads event, multi-line data, id and retry; CRLF and LF line ends", () => {
    expect(
      parseSseEvents(
        ": comment\r\nevent: log\r\nid: c1\r\ndata: a\r\ndata: b\r\n\r\n" +
          "retry: 1500\nevent: eof\ndata: {}\n\n",
      ),
    ).toEqual([
      { event: "log", data: "a\nb", id: "c1" },
      // `id` persists until the stream sets another.
      { event: "eof", data: "{}", id: "c1", retry: 1500 },
    ]);
  });

  test("an unnamed event is `message`", () => {
    expect(parseSseEvents("data: x\n\n")).toEqual([{ event: "message", data: "x" }]);
  });

  test("flushes a last event the text does not end with a blank line", () => {
    expect(parseSseEvents('event: eof\ndata: {"cursor":"c9"}')).toEqual([
      { event: "eof", data: '{"cursor":"c9"}' },
    ]);
    expect(parseSseEvents("event: start\n")).toEqual([{ event: "start", data: "" }]);
  });
});

describe("decodeSse", () => {
  test("chunks may split lines, CRLFs and UTF-8 characters", async () => {
    const euro = Array.from(new TextEncoder().encode("€"));
    const chunks = [
      bytes("event: lo"),
      bytes("g\r"),
      bytes("\ndata: ", euro.slice(0, 2)),
      bytes(euro.slice(2), "\r\n\r"),
      bytes("\nevent: eof\ndata: {}"),
    ];
    const events = await Effect.runPromise(
      Stream.runCollect(decodeSse(Stream.fromIterable(chunks))),
    );
    expect(events).toEqual([
      { event: "log", data: "€" },
      { event: "eof", data: "{}" },
    ]);
  });

  test("an event over maxEventSize fails the stream after the events before it", async () => {
    const exit = await run(
      Stream.runCollect(
        decodeSse(Stream.make(bytes("data: ok\n\ndata: " + "x".repeat(64))), {
          maxEventSize: 16,
        }),
      ),
    );
    expect(failureOf(exit)?._tag).toBe("ToolboxStreamError");
  });
});

const logEvents = [
  `event: log\nid: c1\ndata: {"cursor":"c1","channel":"stdout","timestamp":1,"data":"hi\\n"}\n\n`,
  `event: state\ndata: {"cursor":"c2","id":"p1","state":"exited","exitCode":0,"createdAt":"t","cwd":"/","keepLogs":"always","kind":"exec","stdin":"closed","truncatedHead":false}\n\n`,
  `event: future\ndata: {}\n\n`,
  `event: warning\ndata: {"cursor":"c0","message":"expired","firstAvailableCursor":"c1"}\n\n`,
  `event: eof\ndata: {"cursor":"c3"}\n\n`,
  `event: log\ndata: {"cursor":"c4","channel":"stdout","timestamp":2,"data":"after eof"}\n\n`,
];

describe("streamProcessLogs", () => {
  test("follows the logs as typed events and ends at eof", async () => {
    const http = mockClient(() => sseResponse(logEvents));
    const events = await Effect.runPromise(
      Stream.runCollect(
        streamProcessLogs({ id: "p1", cursor: "c0", encoding: "base64", lastEventId: "c0" }),
      ).pipe(Effect.provide(Layer.mergeAll(http.layer, sandboxCredentials()))),
    );
    expect(events.map((e) => e.event)).toEqual(["log", "state", "warning", "eof"]);
    expect(events[0]).toEqual({
      event: "log",
      id: "c1",
      data: { cursor: "c1", channel: "stdout", timestamp: 1, data: "hi\n" },
    });
    expect(events[1]?.event === "state" && events[1].data.exitCode).toBe(0);
    const [sent] = http.sent;
    expect(sent?.method).toBe("GET");
    expect(sent?.url.origin + sent?.url.pathname).toBe(
      "https://api.example.test/toolbox/sbx/processes/p1/logs",
    );
    expect(Object.fromEntries(sent!.url.searchParams)).toEqual({
      follow: "true",
      cursor: "c0",
      encoding: "base64",
    });
    expect(sent?.headers["last-event-id"]).toBe("c0");
    expect(sent?.headers["accept"]).toBe("text/event-stream");
    expect(sent?.headers["authorization"]).toBe("Bearer key-123");
  });

  test("a refused stream fails with the envelope's status and code", async () => {
    const http = mockClient(() =>
      Response.json({ code: "PROCESS_NOT_FOUND", message: "no such process" }, { status: 404 }),
    );
    const exit = await run(
      Stream.runCollect(streamProcessLogs({ id: "p1" })).pipe(
        Effect.provide(Layer.mergeAll(http.layer, sandboxCredentials())),
      ),
    );
    expect(failureOf(exit)).toMatchObject({
      _tag: "ToolboxStreamError",
      status: 404,
      code: "PROCESS_NOT_FOUND",
      message: "no such process",
    });
  });

  test("a 200 that is not an event stream fails", async () => {
    const http = mockClient(() => Response.json({ items: [] }));
    const exit = await run(
      Stream.runCollect(streamProcessLogs({ id: "p1" })).pipe(
        Effect.provide(Layer.mergeAll(http.layer, sandboxCredentials())),
      ),
    );
    expect(failureOf(exit)).toMatchObject({ _tag: "ToolboxStreamError", status: 200 });
  });

  test("a malformed known event fails the stream", async () => {
    const http = mockClient(() => sseResponse([`event: log\ndata: {"cursor":1}\n\n`]));
    const exit = await run(
      Stream.runCollect(streamProcessLogs({ id: "p1" })).pipe(
        Effect.provide(Layer.mergeAll(http.layer, sandboxCredentials())),
      ),
    );
    expect(failureOf(exit)?._tag).toBe("ToolboxStreamError");
  });

  test("no sandbox fails with ConfigError and sends nothing", async () => {
    const http = mockClient(() => sseResponse([]));
    const exit = await run(
      Stream.runCollect(streamProcessLogs({ id: "p1" })).pipe(
        Effect.provide(
          Layer.mergeAll(
            http.layer,
            Layer.orDie(Credentials.fromApiKey({ apiKey: Redacted.make("k") })),
          ),
        ),
      ),
    );
    expect(failureOf(exit)?._tag).toBe("ConfigError");
    expect(http.sent).toHaveLength(0);
  });

  test("an id that would address another resource fails with InvalidInput", async () => {
    const http = mockClient(() => sseResponse([]));
    const exit = await run(
      Stream.runCollect(streamProcessLogs({ id: ".." })).pipe(
        Effect.provide(Layer.mergeAll(http.layer, sandboxCredentials())),
      ),
    );
    expect(failureOf(exit)?._tag).toBe("InvalidInput");
    expect(http.sent).toHaveLength(0);
  });
});

describe("watchFiles", () => {
  test("reads start, fs, overflow and a terminal error", async () => {
    const http = mockClient(() =>
      sseResponse([
        "event: start\ndata: {}\n\n",
        `event: fs\ndata: {"type":"create","name":"a.txt","isDir":false,"timestamp":5}\n\n`,
        `event: overflow\ndata: {"dropped":true}\n\n`,
        `event: error\ndata: {"code":"FILE_ACCESS_DENIED","message":"denied","source":"DAYTONA_DAEMON"}\n\n`,
        `event: fs\ndata: {"type":"write","name":"b","isDir":false,"timestamp":6}\n\n`,
      ]),
    );
    const events = await Effect.runPromise(
      Stream.runCollect(watchFiles({ path: "/home/daytona", recursive: true })).pipe(
        Effect.provide(Layer.mergeAll(http.layer, sandboxCredentials())),
      ),
    );
    expect(events).toEqual([
      { event: "start" },
      { event: "fs", data: { type: "create", name: "a.txt", isDir: false, timestamp: 5 } },
      { event: "overflow", data: { dropped: true } },
      {
        event: "error",
        data: { code: "FILE_ACCESS_DENIED", message: "denied", source: "DAYTONA_DAEMON" },
      },
    ]);
    expect(http.sent[0]?.url.pathname).toBe("/toolbox/sbx/files/watch");
    expect(Object.fromEntries(http.sent[0]!.url.searchParams)).toEqual({
      path: "/home/daytona",
      recursive: "true",
    });
  });
});

describe("multipart", () => {
  const boundary = "DAYTONA-FILE-BOUNDARY";
  const body = bytes(
    `--${boundary}\r\n`,
    `Content-Disposition: form-data; name="file"; filename="/tmp/a.txt"; filename*=utf-8''%2Ftmp%2Fa.txt\r\n`,
    "Content-Type: text/plain; charset=utf-8\r\n\r\n",
    "alpha\r\n",
    `--${boundary}\r\n`,
    `Content-Disposition: form-data; name="file"; filename="/tmp/b.bin"\r\n\r\n`,
    // Binary data holding a CRLF and a boundary-like run not at a line start.
    [0, 1, 13, 10, 255],
    `x--${boundary}`,
    "\r\n",
    `--${boundary}\r\n`,
    `Content-Disposition: form-data; name="error"; filename="/tmp/m"\r\n`,
    "Content-Type: application/json\r\n\r\n",
    `{"code":"FILE_NOT_FOUND","message":"no such file","source":"DAYTONA_DAEMON"}\r\n`,
    `--${boundary}--\r\n`,
  );

  test("extractBoundary reads quoted and bare boundaries", () => {
    expect(extractBoundary(`multipart/form-data; boundary=${boundary}`)).toBe(boundary);
    expect(extractBoundary(`multipart/mixed; charset=utf-8; boundary="a b"`)).toBe("a b");
    expect(extractBoundary("application/json")).toBeUndefined();
    expect(extractBoundary(undefined)).toBeUndefined();
  });

  test("parseMultipart reads each part's name, filename and exact bytes", () => {
    const parts = parseMultipart(body, boundary);
    expect(parts.map((p) => [p.name, p.filename])).toEqual([
      ["file", "/tmp/a.txt"],
      ["file", "/tmp/b.bin"],
      ["error", "/tmp/m"],
    ]);
    expect(new TextDecoder().decode(parts[0]!.data)).toBe("alpha");
    expect(Array.from(parts[1]!.data)).toEqual(
      Array.from(bytes([0, 1, 13, 10, 255], `x--${boundary}`)),
    );
    expect(parts[0]!.headers["content-type"]).toBe("text/plain; charset=utf-8");
    expect(isMultipartComplete(body, boundary)).toBe(true);
  });

  test("a part with no headers, and a body cut before its closing delimiter", () => {
    const cut = bytes(
      `--b\r\n\r\nraw\r\n--b\r\nContent-Disposition: form-data; name="x"\r\n\r\npartial`,
    );
    const parts = parseMultipart(cut, "b");
    expect(parts).toHaveLength(1);
    expect(new TextDecoder().decode(parts[0]!.data)).toBe("raw");
    expect(isMultipartComplete(cut, "b")).toBe(false);
  });

  test("a boundary-like run at a line start that is not a delimiter stays file data", () => {
    // `--b-extra` and `--b--not-end` start a line but are neither a part
    // delimiter (padding, then a line end) nor the close (`--`, then padding
    // and a line end or the end of the body).
    const payload = `one\r\n--${boundary}-extra\r\n--${boundary}--not-end\r\ntwo`;
    const tricky = bytes(
      `--${boundary}\r\n`,
      `Content-Disposition: form-data; name="file"; filename="/tmp/t"\r\n\r\n`,
      payload,
      "\r\n",
      `--${boundary} \t\r\n`,
      `Content-Disposition: form-data; name="file"; filename="/tmp/u"\r\n\r\n`,
      "last",
      `\r\n--${boundary}--`,
    );
    const parts = parseMultipart(tricky, boundary);
    expect(parts.map((p) => p.filename)).toEqual(["/tmp/t", "/tmp/u"]);
    expect(new TextDecoder().decode(parts[0]!.data)).toBe(payload);
    expect(new TextDecoder().decode(parts[1]!.data)).toBe("last");
    // The close may end the body with no line end.
    expect(isMultipartComplete(tricky, boundary)).toBe(true);
    // A body whose only close-like run is file data is not complete.
    const unfinished = bytes(
      `--${boundary}\r\n\r\n`,
      `data\r\n--${boundary}--not-end\r\n--${boundary}-extra`,
    );
    expect(isMultipartComplete(unfinished, boundary)).toBe(false);
    expect(parseMultipart(unfinished, boundary)).toEqual([]);
  });

  test("bare LF inside a CRLF-framed body does not split or close a part", () => {
    const payload = `first\n--${boundary}--\nlast`;
    const framed = bytes(
      `--${boundary}\r\n`,
      `Content-Disposition: form-data; name="file"; filename="/tmp/lf.txt"\r\n\r\n`,
      payload,
      `\r\n--${boundary}--\r\n`,
    );
    const parts = parseMultipart(framed, boundary);
    expect(parts).toHaveLength(1);
    expect(new TextDecoder().decode(parts[0]!.data)).toBe(payload);
    expect(isMultipartComplete(framed, boundary)).toBe(true);

    // Without the real CRLF closing delimiter, the bare-LF marker inside data
    // must not mark the body complete.
    const truncated = bytes(
      `--${boundary}\r\n`,
      `Content-Disposition: form-data; name="file"; filename="/tmp/lf.txt"\r\n\r\n`,
      payload,
    );
    expect(isMultipartComplete(truncated, boundary)).toBe(false);
    expect(parseMultipart(truncated, boundary)).toHaveLength(0);
  });

  test("LF-framed body keeps a trailing CR in file data before the LF boundary", () => {
    const lfFramed = bytes(
      `--${boundary}\n`,
      `Content-Disposition: form-data; name="file"; filename="/tmp/cr.bin"\n\n`,
      "ends-with-cr\r",
      `\n--${boundary}--\n`,
    );
    expect(isMultipartComplete(lfFramed, boundary)).toBe(true);
    const parts = parseMultipart(lfFramed, boundary);
    expect(parts).toHaveLength(1);
    expect(new TextDecoder().decode(parts[0]!.data)).toBe("ends-with-cr\r");
  });

  test("a quoted filename keeps its escaped quotes and backslashes", () => {
    const quoted = bytes(
      `--b\r\n`,
      `Content-Disposition: form-data; name="file"; filename="/tmp/say \\"hi\\" \\\\ x.txt"\r\n\r\n`,
      `x\r\n--b--\r\n`,
    );
    expect(parseMultipart(quoted, "b")[0]?.filename).toBe('/tmp/say "hi" \\ x.txt');
  });

  test("downloadFiles keeps per-file errors beside the files read", async () => {
    const http = mockClient(
      () =>
        new Response(body, {
          headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
        }),
    );
    const results = await Effect.runPromise(
      downloadFiles({ paths: ["/tmp/a.txt", "/tmp/b.bin", "/tmp/m"] }).pipe(
        Effect.provide(Layer.mergeAll(http.layer, sandboxCredentials())),
      ),
    );
    expect(results.map((r) => ("error" in r ? r : { path: r.path }))).toEqual([
      { path: "/tmp/a.txt" },
      { path: "/tmp/b.bin" },
      { path: "/tmp/m", error: "no such file", code: "FILE_NOT_FOUND" },
    ]);
    const sent = http.sent[0]!;
    expect(sent.method).toBe("POST");
    expect(sent.url.pathname).toBe("/toolbox/sbx/files/bulk-download");
    const sentBody = sent.request.body;
    expect(
      sentBody._tag === "Uint8Array" && JSON.parse(new TextDecoder().decode(sentBody.body)),
    ).toEqual({
      paths: ["/tmp/a.txt", "/tmp/b.bin", "/tmp/m"],
    });
  });

  test("downloadFiles fails on a refused request and on a truncated body", async () => {
    const refused = mockClient(() =>
      Response.json({ code: "FILE_ACCESS_DENIED", message: "denied" }, { status: 403 }),
    );
    const refusedExit = await run(
      downloadFiles({ paths: ["/root/x"] }).pipe(
        Effect.provide(Layer.mergeAll(refused.layer, sandboxCredentials())),
      ),
    );
    expect(failureOf(refusedExit)).toMatchObject({
      _tag: "BulkTransferFailed",
      status: 403,
      code: "FILE_ACCESS_DENIED",
    });
    const truncated = mockClient(
      () =>
        new Response(body.slice(0, body.length - 30), {
          headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
        }),
    );
    const truncatedExit = await run(
      downloadFiles({ paths: ["/tmp/a.txt"] }).pipe(
        Effect.provide(Layer.mergeAll(truncated.layer, sandboxCredentials())),
      ),
    );
    expect(failureOf(truncatedExit)).toMatchObject({ _tag: "BulkTransferFailed", status: 200 });
  });

  test("uploadFiles sends paired path and file parts and decodes the result", async () => {
    const http = mockClient(() =>
      Response.json({ files: [{ path: "/tmp/a", bytes: 5 }], errors: ["/tmp/b: denied"] }),
    );
    const result = await Effect.runPromise(
      uploadFiles({
        files: [
          { path: "/tmp/a", content: "hello" },
          { path: "/tmp/b", content: new Uint8Array([1, 2]) },
        ],
        atomic: true,
      }).pipe(Effect.provide(Layer.mergeAll(http.layer, sandboxCredentials()))),
    );
    expect(result).toEqual({ files: [{ path: "/tmp/a", bytes: 5 }], errors: ["/tmp/b: denied"] });
    const sent = http.sent[0]!;
    expect(sent.url.pathname).toBe("/toolbox/sbx/files/bulk-upload");
    expect(sent.url.searchParams.get("atomic")).toBe("true");
    const form = sent.request.body;
    expect(form._tag).toBe("FormData");
    if (form._tag !== "FormData") return;
    expect(form.formData.get("files[0].path")).toBe("/tmp/a");
    expect(form.formData.get("files[1].path")).toBe("/tmp/b");
    const file = form.formData.get("files[0].file");
    expect(file instanceof Blob && (await file.text())).toBe("hello");
  });

  test("uploadFiles fails with BulkTransferFailed on a refused request", async () => {
    const http = mockClient(() =>
      Response.json(
        { code: "INVALID_FILE_PATH", message: "path must be absolute" },
        { status: 400 },
      ),
    );
    const exit = await run(
      uploadFiles({ files: [{ path: "rel", content: "x" }] }).pipe(
        Effect.provide(Layer.mergeAll(http.layer, sandboxCredentials())),
      ),
    );
    expect(failureOf(exit)).toMatchObject({
      _tag: "BulkTransferFailed",
      status: 400,
      code: "INVALID_FILE_PATH",
      message: "path must be absolute",
    });
  });
});

describe("withSandboxToken", () => {
  const expiresAt = () => new Date(Date.now() + 3_600_000).toISOString();

  const tokenRoutes = (mint: () => Response) =>
    mockClient(({ url }) =>
      url.pathname === "/sandboxes/sbx-1/access-token"
        ? mint()
        : sseResponse([`event: eof\ndata: {"cursor":"c"}\n\n`]),
    );

  const layerFor = (http: ReturnType<typeof mockClient>, scope = {}) =>
    withSandboxToken({
      sandboxId: "sbx-1",
      operations: ["toolbox"],
      ttlSeconds: 600,
      ...scope,
    }).pipe(
      Layer.provideMerge(
        Layer.mergeAll(
          Layer.orDie(
            Credentials.fromApiKey({
              apiKey: Redacted.make("parent-key"),
              apiBaseUrl: "https://api.example.test",
            }),
          ),
          http.layer,
        ),
      ),
      Layer.provideMerge(noRetry),
    );

  test("concurrent calls on a cold cache mint once and send the sandbox token", async () => {
    const http = tokenRoutes(() =>
      Response.json({
        access_token: "sandbox-token",
        expires_at: expiresAt(),
        operations: ["toolbox"],
        token_type: "Bearer",
      }),
    );
    await Effect.runPromise(
      Effect.all(
        Array.from({ length: 20 }, () => Stream.runDrain(streamProcessLogs({ id: "p" }))),
        { concurrency: "unbounded" },
      ).pipe(Effect.provide(layerFor(http))),
    );
    const mints = http.sent.filter((s) => s.url.pathname.endsWith("/access-token"));
    expect(mints).toHaveLength(1);
    expect(mints[0]?.headers["authorization"]).toBe("Bearer parent-key");
    const mintBody = mints[0]!.request.body;
    expect(
      mintBody._tag === "Uint8Array" && JSON.parse(new TextDecoder().decode(mintBody.body)),
    ).toEqual({ operations: ["toolbox"], ttl_seconds: 600 });
    const toolbox = http.sent.filter((s) => s.url.pathname.includes("/toolbox/"));
    expect(toolbox).toHaveLength(20);
    expect(toolbox.every((s) => s.headers["authorization"] === "Bearer sandbox-token")).toBe(true);
    expect(toolbox[0]?.url.pathname).toBe("/toolbox/sbx-1/processes/p/logs");
  });

  test("a deployment without sandbox tokens (501) keeps the parent token", async () => {
    const http = tokenRoutes(() =>
      Response.json(
        { code: "NOT_IMPLEMENTED", message: "no", source: "DAYTONA_API" },
        { status: 501 },
      ),
    );
    await Effect.runPromise(
      Stream.runDrain(streamProcessLogs({ id: "p" })).pipe(Effect.provide(layerFor(http))),
    );
    const toolbox = http.sent.find((s) => s.url.pathname.includes("/toolbox/"));
    expect(toolbox?.headers["authorization"]).toBe("Bearer parent-key");
  });

  test("a refused mint fails the call with TokenRequestFailed, and is not cached", async () => {
    const http = tokenRoutes(() =>
      Response.json({ code: "FORBIDDEN", message: "no", source: "DAYTONA_API" }, { status: 403 }),
    );
    const layer = layerFor(http);
    const exit = await run(
      Effect.gen(function* () {
        yield* Effect.exit(Stream.runDrain(streamProcessLogs({ id: "p" })));
        return yield* Stream.runDrain(streamProcessLogs({ id: "p" }));
      }).pipe(Effect.provide(layer)),
    );
    expect(failureOf(exit)?._tag).toBe("TokenRequestFailed");
    expect(http.sent.filter((s) => s.url.pathname.endsWith("/access-token"))).toHaveLength(2);
    expect(http.sent.some((s) => s.url.pathname.includes("/toolbox/"))).toBe(false);
  });

  test("repeated per-call provide shares one mint for the same outer credentials (rule 16)", async () => {
    const http = mockClient(({ url }) =>
      url.pathname === "/sandboxes/sbx-1/access-token"
        ? Response.json({
            access_token: "minted-shared",
            expires_at: expiresAt(),
            operations: ["toolbox"],
            token_type: "Bearer",
          })
        : sseResponse([`event: eof\ndata: {"cursor":"c"}\n\n`]),
    );
    const scoped = withSandboxToken({ sandboxId: "sbx-1" });
    const base = Layer.mergeAll(
      Layer.orDie(
        Credentials.fromApiKey({ apiKey: Redacted.make("key-a"), apiBaseUrl: "https://a.test" }),
      ),
      http.layer,
      noRetry,
    );
    const call = Stream.runDrain(streamProcessLogs({ id: "p" }));
    await Effect.runPromise(
      Effect.gen(function* () {
        yield* call.pipe(Effect.provide(scoped));
        yield* call.pipe(Effect.provide(scoped));
      }).pipe(Effect.provide(base)),
    );
    expect(http.sent.filter((s) => s.url.pathname.endsWith("/access-token"))).toHaveLength(1);
    const toolbox = http.sent.filter((s) => s.url.pathname.includes("/toolbox/"));
    expect(toolbox.map((t) => t.headers["authorization"])).toEqual([
      "Bearer minted-shared",
      "Bearer minted-shared",
    ]);
  });

  test("distinct tenants stay isolated across separate builds and merged layer graphs", async () => {
    // The minted token names the bearer it was minted with.
    const http = mockClient(({ url, headers }) =>
      url.pathname === "/sandboxes/sbx-1/access-token"
        ? Response.json({
            access_token: `sandbox-for-${headers["authorization"]?.slice("Bearer ".length)}`,
            expires_at: expiresAt(),
            operations: ["toolbox"],
            token_type: "Bearer",
          })
        : sseResponse([`event: eof\ndata: {"cursor":"c"}\n\n`]),
    );
    // One layer value, built over two tenants' credentials and endpoints.
    const scoped = withSandboxToken({ sandboxId: "sbx-1" });
    const tenant = (apiKey: string, apiBaseUrl: string) =>
      scoped.pipe(
        Layer.provideMerge(
          Layer.mergeAll(
            Layer.orDie(Credentials.fromApiKey({ apiKey: Redacted.make(apiKey), apiBaseUrl })),
            http.layer,
          ),
        ),
        Layer.provideMerge(noRetry),
      );
    const call = Stream.runDrain(streamProcessLogs({ id: "p" }));
    // Exercise two tenant branches sharing the same layer instance inside one
    // merged graph (verifying Layer.fresh prevents cross-tenant memoization).
    class TenantA extends Context.Service<TenantA, string>()("TenantA") {}
    class TenantB extends Context.Service<TenantB, string>()("TenantB") {}
    const branchA = Layer.effect(TenantA, Effect.as(call, "a")).pipe(
      Layer.provide(tenant("key-a", "https://a.test")),
    );
    const branchB = Layer.effect(TenantB, Effect.as(call, "b")).pipe(
      Layer.provide(tenant("key-b", "https://b.test")),
    );
    await Effect.runPromise(
      Effect.gen(function* () {
        yield* TenantA;
        yield* TenantB;
      }).pipe(Effect.provide(Layer.merge(branchA, branchB))),
    );
    const mints = http.sent.filter((s) => s.url.pathname.endsWith("/access-token"));
    expect(mints.map((m) => `${m.url.host} ${m.headers["authorization"]}`)).toEqual([
      "a.test Bearer key-a",
      "b.test Bearer key-b",
    ]);
    const toolbox = http.sent.filter((s) => s.url.pathname.includes("/toolbox/"));
    expect(toolbox.map((t) => `${t.url.host} ${t.headers["authorization"]}`)).toEqual([
      "a.test Bearer sandbox-for-key-a",
      "b.test Bearer sandbox-for-key-b",
    ]);
  });

  test("rotating outer credentials pin the mint to the snapshot that computed the cache key", async () => {
    const http = mockClient(({ url, headers }) =>
      url.pathname === "/sandboxes/sbx-1/access-token"
        ? Response.json({
            access_token: `sandbox-for-${headers["authorization"]?.slice("Bearer ".length)}`,
            expires_at: expiresAt(),
            operations: ["toolbox"],
            token_type: "Bearer",
          })
        : sseResponse([`event: eof\ndata: {"cursor":"c"}\n\n`]),
    );
    const scoped = withSandboxToken({ sandboxId: "sbx-1" });
    let reads = 0;
    const rotating = Layer.effect(
      Credentials.Credentials,
      Effect.gen(function* () {
        const a = yield* Credentials.check({
          token: Redacted.make("key-a"),
          apiBaseUrl: "https://a.test",
          toolboxBaseUrl: "https://a.test/toolbox",
        });
        const b = yield* Credentials.check({
          token: Redacted.make("key-b"),
          apiBaseUrl: "https://b.test",
          toolboxBaseUrl: "https://b.test/toolbox",
        });
        return Effect.sync(() => (++reads === 1 ? a : b));
      }),
    );
    const call = Stream.runDrain(streamProcessLogs({ id: "p" }));
    await Effect.runPromise(
      call.pipe(
        Effect.provide(
          scoped.pipe(
            Layer.provideMerge(Layer.mergeAll(Layer.orDie(rotating), http.layer)),
            Layer.provideMerge(noRetry),
          ),
        ),
      ),
    );
    const mint = http.sent.find((s) => s.url.pathname.endsWith("/access-token"));
    expect(mint?.url.host).toBe("a.test");
    expect(mint?.headers["authorization"]).toBe("Bearer key-a");
    const toolbox = http.sent.find((s) => s.url.pathname.includes("/toolbox/"));
    expect(toolbox?.headers["authorization"]).toBe("Bearer sandbox-for-key-a");
  });

  test("a misrouted mint (WORKLOAD_PLANE_ELSEWHERE) fails, and does not keep the parent token", async () => {
    const http = tokenRoutes(() =>
      Response.json(
        { code: "WORKLOAD_PLANE_ELSEWHERE", message: "elsewhere", source: "DAYTONA_API" },
        { status: 501 },
      ),
    );
    const exit = await run(
      Stream.runDrain(streamProcessLogs({ id: "p" })).pipe(Effect.provide(layerFor(http))),
    );
    expect(failureOf(exit)).toMatchObject({ _tag: "TokenRequestFailed" });
    expect(String(failureOf(exit)?.message)).toContain("WorkloadPlaneElsewhere");
    expect(http.sent.some((s) => s.url.pathname.includes("/toolbox/"))).toBe(false);
  });

  test("an invalid scope fails the layer with ConfigError", async () => {
    const http = tokenRoutes(() => Response.json({}));
    for (const scope of [{ ttlSeconds: 0 }, { ports: [70000] }, { sandboxId: "a/b" }]) {
      const exit = await run(
        Stream.runDrain(streamProcessLogs({ id: "p" })).pipe(Effect.provide(layerFor(http, scope))),
      );
      expect(failureOf(exit)?._tag).toBe("ConfigError");
    }
    expect(http.sent).toHaveLength(0);
  });
});

/** A WebSocket the test plays the daemon of; it records every frame sent. */
class FakeWebSocket {
  static last: FakeWebSocket | undefined;
  readyState = 0;
  readonly sent: Array<string | Uint8Array> = [];
  closedWith: number | undefined;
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

  send(data: string | Uint8Array) {
    this.sent.push(data);
  }

  close(code = 1000, reason = "") {
    if (this.readyState >= 2) return;
    this.readyState = 3;
    this.closedWith = code;
    this.emit("close", { code, reason });
  }

  serverSend(data: string | Uint8Array) {
    this.emit("message", { data: typeof data === "string" ? data : data.slice().buffer });
  }

  private emit(type: string, event: unknown) {
    for (const listener of Array.from(this.listeners.get(type) ?? [])) listener(event);
  }
}

describe("attachPty", () => {
  const sockets = Layer.succeed(
    Socket.WebSocketConstructor,
    (url, options) => new FakeWebSocket(url, options) as unknown as Socket.WebSocketLike,
  );

  const layerOver = (
    http: ReturnType<typeof mockClient>,
    credentials: Layer.Layer<Credentials.Credentials, never>,
  ) => Layer.mergeAll(http.layer, noRetry, sockets, credentials);

  const okClient = () => mockClient(() => Response.json({}));

  /** The socket an attach opened: its URL and handshake headers. */
  const opened = () => {
    const ws = FakeWebSocket.last!;
    const url = new URL(ws.url);
    const options = ws.options;
    const headers =
      options !== undefined && !Array.isArray(options) && typeof options === "object"
        ? ((options as { headers?: Record<string, string> }).headers ?? {})
        : {};
    return { ws, url, headers };
  };

  const attach = (request: Parameters<typeof attachPty>[0], layer: Layer.Layer<any, never>) =>
    run(Effect.scoped(Effect.asVoid(attachPty(request))).pipe(Effect.provide(layer)));

  test("an API key goes as an Authorization header by default, never in the URL", async () => {
    const exit = await attach({ id: "p1" }, layerOver(okClient(), sandboxCredentials()));
    expect(failureOf(exit)).toBeUndefined();
    const { url, headers } = opened();
    expect(`${url.protocol}//${url.host}${url.pathname}`).toBe(
      "wss://api.example.test/toolbox/sbx/processes/p1/attach",
    );
    expect(url.searchParams.has("daytona_token")).toBe(false);
    expect(headers["Authorization"]).toBe("Bearer key-123");
  });

  test("a sandbox access token goes as ?daytona_token= by default", async () => {
    const scoped = Credentials.withSandbox({
      sandboxId: "sbx",
      sandboxToken: Redacted.make("sandbox-tok"),
    }).pipe(Layer.provide(sandboxCredentials()), Layer.orDie);
    await attach({ id: "p1", cursor: "c9" }, layerOver(okClient(), scoped));
    const first = opened();
    expect(first.url.searchParams.get("daytona_token")).toBe("sandbox-tok");
    expect(first.url.searchParams.get("cursor")).toBe("c9");
    expect(first.headers["Authorization"]).toBeUndefined();

    // So does an explicit token.
    await attach(
      { id: "p1", token: Redacted.make("explicit-tok") },
      layerOver(okClient(), sandboxCredentials()),
    );
    expect(opened().url.searchParams.get("daytona_token")).toBe("explicit-tok");

    // And one withSandboxToken minted.
    const http = mockClient(({ url }) =>
      url.pathname === "/sandboxes/sbx/access-token"
        ? Response.json({
            access_token: "minted-tok",
            expires_at: new Date(Date.now() + 3_600_000).toISOString(),
            operations: ["toolbox"],
            token_type: "Bearer",
          })
        : Response.json({}),
    );
    const minted = withSandboxToken({ sandboxId: "sbx" }).pipe(
      Layer.provide(Layer.mergeAll(sandboxCredentials(), http.layer, noRetry)),
      Layer.orDie,
    );
    await attach({ id: "p1" }, layerOver(http, minted));
    expect(opened().url.searchParams.get("daytona_token")).toBe("minted-tok");
  });

  test("explicit query auth without a sandbox access token fails with InvalidInput", async () => {
    FakeWebSocket.last = undefined;
    const exit = await attach(
      { id: "p1", auth: "query" },
      layerOver(okClient(), sandboxCredentials()),
    );
    expect(failureOf(exit)).toMatchObject({ _tag: "InvalidInput", member: "auth" });
    expect(FakeWebSocket.last).toBeUndefined();
  });

  test("raw bytes both ways, resize, and a 1000 close ends the output", async () => {
    const http = okClient();
    const output = await Effect.runPromise(
      Effect.scoped(
        Effect.gen(function* () {
          const pty = yield* attachPty({ id: "p1" });
          const { ws } = opened();
          yield* pty.write("ls\n");
          yield* pty.write(new Uint8Array([3]));
          yield* pty.resize(120, 40);
          ws.serverSend(new Uint8Array([0, 255, 10]));
          ws.serverSend("text");
          queueMicrotask(() => ws.close(1000));
          const chunks = yield* Stream.runCollect(pty.output);
          expect(
            ws.sent.map((d) => Array.from(bytes(typeof d === "string" ? d : Array.from(d)))),
          ).toEqual([Array.from(bytes("ls\n")), [3]]);
          return chunks;
        }),
      ).pipe(Effect.provide(layerOver(http, sandboxCredentials()))),
    );
    expect(output.map((c) => Array.from(c))).toEqual([[0, 255, 10], Array.from(bytes("text"))]);
    const resize = http.sent.find((s) => s.url.pathname.endsWith("/resize"))!;
    expect(resize.url.pathname).toBe("/toolbox/sbx/processes/p1/resize");
    const body = resize.request.body;
    expect(body._tag === "Uint8Array" && JSON.parse(new TextDecoder().decode(body.body))).toEqual({
      cols: 120,
      rows: 40,
    });
  });

  test("a 1008 close fails the output with the close code", async () => {
    const exit = await run(
      Effect.scoped(
        Effect.gen(function* () {
          const pty = yield* attachPty({ id: "p1", cursor: "expired" });
          const { ws } = opened();
          queueMicrotask(() => ws.close(1008, "cursor expired"));
          return yield* Stream.runDrain(pty.output);
        }),
      ).pipe(Effect.provide(layerOver(okClient(), sandboxCredentials()))),
    );
    expect(failureOf(exit)).toMatchObject({ _tag: "ToolboxSocketError", closeCode: 1008 });
  });

  test("a 1005 close (empty close frame on PTY exit) ends output cleanly", async () => {
    const exit = await run(
      Effect.scoped(
        Effect.gen(function* () {
          const pty = yield* attachPty({ id: "p1" });
          const { ws } = opened();
          queueMicrotask(() => {
            ws.serverSend("done\n");
            ws.close(1005);
          });
          const chunks = yield* Stream.runCollect(pty.output);
          return chunks.map((c) => new TextDecoder().decode(c)).join("");
        }),
      ).pipe(Effect.provide(layerOver(okClient(), sandboxCredentials()))),
    );
    expect(exit._tag).toBe("Success");
    if (exit._tag === "Success") expect(exit.value).toBe("done\n");
  });
});
