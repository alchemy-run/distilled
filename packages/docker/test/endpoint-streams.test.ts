import * as API from "@distilled.cloud/core/api";
import { ConfigError } from "@distilled.cloud/core/config";
import { InvalidInput } from "@distilled.cloud/core/protocol-http";
import * as Retry from "@distilled.cloud/core/retry";
import * as S from "@distilled.cloud/core/schema";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import * as T from "@distilled.cloud/core/trait";
import * as Docker from "@distilled.cloud/docker";
import * as Endpoint from "@distilled.cloud/docker/Endpoint";
import * as Streams from "@distilled.cloud/docker/Streams";
import * as Cause from "effect/Cause";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as FileSystem from "effect/FileSystem";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as EffectHeaders from "effect/http/Headers";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import * as Tracer from "effect/Tracer";
import { expect, it } from "vitest";

const origin = "https://engine.example.test";
const engine = (api = "1.44", minimum = "1.24") => {
  const paths: Array<string> = [];
  const client = HttpClient.make((request, url) => {
    paths.push(url.pathname);
    const response =
      url.pathname === "/version"
        ? Response.json({ ApiVersion: api, MinAPIVersion: minimum })
        : new Response("OK", { headers: { "content-type": "text/plain" } });
    return Effect.succeed(HttpClientResponse.fromWeb(request, response));
  });
  return { paths, client: Layer.succeed(HttpClient.HttpClient, client) };
};

it("negotiates credentials once using an injected HTTP client and skips discovery for a pin", async () => {
  const { paths, client } = engine();
  const run = Effect.gen(function* () {
    expect(yield* Docker.pingSystem({})).toBe("OK");
    expect(yield* Docker.pingSystem({})).toBe("OK");
  });
  await Effect.runPromise(
    run.pipe(Effect.provide(Layer.provideMerge(Endpoint.layerCredentials({ origin }), client))),
  );
  expect(paths).toEqual(["/version", "/v1.44/_ping", "/v1.44/_ping"]);

  paths.length = 0;
  await Effect.runPromise(
    run.pipe(
      Effect.provide(
        Layer.provideMerge(Endpoint.layerCredentials({ origin, apiVersion: "01.0042" }), client),
      ),
    ),
  );
  expect(paths).toEqual(["/v01.0042/_ping", "/v01.0042/_ping"]);
});

it("does not retry failed version discovery even with a caller retry policy", async () => {
  const paths: Array<string> = [];
  const client = HttpClient.make((request, url) => {
    paths.push(url.pathname);
    return Effect.succeed(
      HttpClientResponse.fromWeb(
        request,
        paths.length === 1
          ? Response.json({ message: "Synthetic unavailable daemon" }, { status: 503 })
          : Response.json({ ApiVersion: "1.44", MinAPIVersion: "1.24" }),
      ),
    );
  });
  const error = await Effect.runPromise(
    Docker.pingSystem({}).pipe(
      Effect.provide(
        Layer.provideMerge(
          Endpoint.layerCredentials({ origin }),
          Layer.succeed(HttpClient.HttpClient, client),
        ),
      ),
      Docker.Retry.policy({
        while: () => true,
        backoff: { baseMs: 1, factor: 1, capMs: 1, maxRetries: 2 },
      }),
      Effect.timeout("4 seconds"),
      Effect.flip,
    ),
  );
  expect(error._tag).toBe("ServiceUnavailable");
  expect(paths).toEqual(["/version"]);
});

it("uses the portable credentials layer with Fetch and preserves the configured request options", async () => {
  const paths: Array<string> = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    paths.push(url.pathname);
    expect(init?.redirect).toBe("manual");
    expect(init?.cache).toBe("no-store");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer synthetic-endpoint");
    return url.pathname === "/version"
      ? Response.json({ ApiVersion: "1.58", MinAPIVersion: "1.40" })
      : new Response("OK", { headers: { "content-type": "text/plain" } });
  };
  const live = Layer.provideMerge(
    Endpoint.layerCredentials({ origin, apiKey: Redacted.make("synthetic-endpoint") }),
    FetchHttpClient.layer,
  );
  expect(
    await Effect.runPromise(
      Docker.pingSystem({}).pipe(
        Effect.provide(live),
        Effect.provideService(FetchHttpClient.Fetch, fetch),
        Effect.provideService(FetchHttpClient.RequestInit, { cache: "no-store" }),
      ),
    ),
  ).toBe("OK");
  expect(paths).toEqual(["/version", "/v1.57/_ping"]);
});

it("validates versions safely, compares numeric pairs, and refuses incompatible daemon minima", async () => {
  for (const { api, minimum, expected, reason } of [
    { api: "0.100056", minimum: "0.1", expected: "/v0.100056/_ping" },
    { api: "1.58", minimum: "1.57", expected: "/v1.57/_ping" },
    { api: "1.58", minimum: "1.58", reason: "IncompatibleVersion" },
    { api: "1.57e0", minimum: "1.40", reason: "InvalidDaemonVersion" },
    { api: "9007199254740992.1", minimum: "1.1", reason: "InvalidDaemonVersion" },
    { api: "1.44", minimum: "1.9007199254740992", reason: "InvalidDaemonVersion" },
  ]) {
    const { paths, client } = engine(api, minimum);
    const call = Docker.pingSystem({}).pipe(
      Effect.provide(Layer.provideMerge(Endpoint.layerCredentials({ origin }), client)),
    );
    if (expected) {
      expect(await Effect.runPromise(call)).toBe("OK");
      expect(paths).toEqual(["/version", expected]);
    } else {
      expect(await Effect.runPromise(Effect.flip(call))).toMatchObject({
        _tag: "DockerEndpointError",
        reason,
      });
      expect(paths).toEqual(["/version"]);
    }
  }
  const { paths, client } = engine();
  for (const options of [
    { origin, apiVersion: "1.9007199254740992" },
    { origin: "http://localhost:2375", apiKey: Redacted.make("synthetic") },
    { origin: "https://user:pass@engine.example.test" },
    { origin: origin + "/unexpected" },
  ]) {
    const error = await Effect.runPromise(
      Docker.pingSystem({}).pipe(
        Effect.provide(Layer.provideMerge(Endpoint.layerCredentials(options), client)),
        Effect.flip,
      ),
    );
    expect(error._tag).toBe("ConfigError");
  }
  expect(paths).toEqual([]);
  for (const options of [
    { socketPath: "relative.sock" },
    { socketPath: "/tmp/docker.sock", apiBaseUrl: "not a URL" },
    { socketPath: "/tmp/docker.sock", apiVersion: "bad" },
  ]) {
    expect(
      await Effect.runPromise(Endpoint.resolveUnixSocket(options).pipe(Effect.flip)),
    ).toMatchObject({
      _tag: "ConfigError",
    });
  }
});

it("refuses a discovery redirect without sending a request to the indicated origin", async () => {
  const calls: Array<string> = [];
  const client = HttpClient.make((request, url) => {
    calls.push(url.href);
    return Effect.succeed(
      HttpClientResponse.fromWeb(
        request,
        new Response(null, {
          status: 307,
          headers: { location: "https://another.example.test/version" },
        }),
      ),
    );
  });
  const failure = await Effect.runPromise(
    Docker.pingSystem({}).pipe(
      Effect.provide(
        Layer.provideMerge(
          Endpoint.layerCredentials({ origin }),
          Layer.succeed(HttpClient.HttpClient, client),
        ),
      ),
      Effect.flip,
    ),
  );
  expect(failure._tag).toBe("HttpClientError");
  expect(calls).toEqual([origin + "/version"]);
});

it("resolves environment with injected Path, FileSystem, and ConfigProvider; TLS '0' is verified", async () => {
  const reads: Array<string> = [];
  const fs = FileSystem.layerNoop({
    readFileString: (file) =>
      Effect.sync(() => {
        reads.push(file);
        return file.endsWith("key.pem") ? "synthetic-private-key" : "synthetic-pem";
      }),
  });
  const provider = ConfigProvider.fromUnknown({
    DOCKER_HOST: "tcp://engine.example.test:2376",
    DOCKER_CONFIG: "/custom/docker",
    DOCKER_TLS_VERIFY: "0",
    DOCKER_API_KEY: "synthetic-api-key",
  });
  const resolved = await Effect.runPromise(
    Endpoint.resolveEnvironment({
      defaultHost: "unix:///default.sock",
      homeDirectory: "/unused/home",
    }).pipe(
      Effect.provide(Layer.merge(fs, Path.layer)),
      Effect.provideService(ConfigProvider.ConfigProvider, provider),
    ),
  );
  expect(resolved.host).toBe("tcp://engine.example.test:2376");
  expect(reads.toSorted()).toEqual([
    "/custom/docker/ca.pem",
    "/custom/docker/cert.pem",
    "/custom/docker/key.pem",
  ]);
  expect(Redacted.isRedacted(resolved.apiKey)).toBe(true);
  expect(resolved).toHaveProperty("tls");
  if ("tls" in resolved) expect(Redacted.isRedacted(resolved.tls.key)).toBe(true);
  expect(JSON.stringify(resolved)).not.toContain("synthetic-private-key");
  expect(JSON.stringify(resolved)).not.toContain("synthetic-api-key");
});

it("fails closed on source and file errors, and reads a saved context from DOCKER_CONFIG", async () => {
  const broken = ConfigProvider.make(() =>
    Effect.fail(new ConfigProvider.SourceError({ message: "synthetic-source-secret" })),
  );
  const defaults = { defaultHost: "unix:///default.sock", homeDirectory: "/home/user" };
  const noFs = Layer.merge(FileSystem.layerNoop({}), Path.layer);
  for (const context of ["production", "default"]) {
    const error = await Effect.runPromise(
      Endpoint.resolveEnvironment({
        ...defaults,
        env: { DOCKER_CONTEXT: context, DOCKER_HOST: "unix:///fixture.sock" },
      }).pipe(Effect.provide(noFs), Effect.flip),
    );
    expect(error).toMatchObject({ _tag: "ConfigError", message: "UnsupportedContext" });
  }
  const sourceError = await Effect.runPromise(
    Endpoint.resolveEnvironment(defaults).pipe(
      Effect.provide(noFs),
      Effect.provideService(ConfigProvider.ConfigProvider, broken),
      Effect.flip,
    ),
  );
  expect(sourceError._tag).toBe("ConfigError");
  expect(JSON.stringify(sourceError)).not.toContain("synthetic-source-secret");

  const missingCert = await Effect.runPromise(
    Endpoint.resolveEnvironment({
      ...defaults,
      env: { DOCKER_HOST: "tcp://engine.example.test:2376", DOCKER_TLS_VERIFY: "0" },
    }).pipe(Effect.provide(noFs), Effect.flip),
  );
  expect(missingCert).toMatchObject({ _tag: "ConfigError", message: "InvalidTlsConfiguration" });

  const exists: Array<string> = [];
  const contextFs = Layer.merge(
    FileSystem.layerNoop({
      exists: (file) =>
        Effect.sync(() => {
          exists.push(file);
          return true;
        }),
      readFileString: () => Effect.succeed('{"currentContext":"production"}'),
    }),
    Path.layer,
  );
  const context = await Effect.runPromise(
    Endpoint.resolveEnvironment({ ...defaults, env: { DOCKER_CONFIG: "/override" } }).pipe(
      Effect.provide(contextFs),
      Effect.flip,
    ),
  );
  expect(context).toMatchObject({ _tag: "ConfigError", message: "UnsupportedContext" });
  expect(exists).toEqual(["/override/config.json"]);
});

const join = (...parts: ReadonlyArray<Uint8Array>) => {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    result.set(part, at);
    at += part.length;
  }
  return result;
};
const header = (type: number, size: number) => {
  const bytes = new Uint8Array(8);
  bytes[0] = type;
  new DataView(bytes.buffer).setUint32(4, size, false);
  return bytes;
};
const frame = (type: number, bytes: Uint8Array) => join(header(type, bytes.length), bytes);
const decode = (chunks: ReadonlyArray<Uint8Array>) =>
  Streams.demultiplex(Stream.fromIterable(chunks)).pipe(Stream.runCollect);

class EncoderFixtureRetry extends Retry.makeRetryService("Docker/EncoderFixtureRetry") {}

it("preserves typed encoder failures and sanitizes unknown failures without sending a request", async () => {
  const known = [
    new ConfigError({ message: "Synthetic configuration error" }),
    new InvalidInput({ member: "fixture", message: "Synthetic invalid input" }),
    new SdkError({ message: "Synthetic SDK failure" }),
  ];
  const unknown = { synthetic: "private-encoder-fixture" };
  const request = HttpClientRequest.post(origin).pipe(
    HttpClientRequest.setHeader("authorization", "Bearer private-encoder-fixture"),
  );
  const httpError = new HttpClientError.HttpClientError({
    reason: new HttpClientError.EncodeError({
      request,
      description: "Synthetic HTTP encoding error",
    }),
  });
  let calls = 0;
  const client = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) => {
      calls++;
      return Effect.succeed(HttpClientResponse.fromWeb(request, new Response("unexpected")));
    }),
  );
  const fixture = (encoder: Effect.Effect<never, unknown>) => {
    const operation = API.make(() => ({
      input: S.Struct({}).pipe(T.Http({ method: "POST", uri: "/fixture" })),
      output: S.Struct({}),
      operationName: "EncodeFixture",
      protocol: {
        encode: () => encoder,
        decode: () => Effect.succeed({}),
      },
      retry: EncoderFixtureRetry,
    }));
    return Streams.response(operation, {}).pipe(Stream.runDrain, Effect.provide(client));
  };
  const run = (error: unknown) => Effect.runPromise(fixture(Effect.fail(error)).pipe(Effect.flip));
  for (const error of known) expect(await run(error)).toBe(error);
  const sanitized = await run(unknown);
  expect(sanitized).toMatchObject({
    _tag: "SdkError",
    message: "Could not encode Docker Engine request",
  });
  expect(JSON.stringify(sanitized)).not.toContain(unknown.synthetic);
  const http = await run(httpError);
  expect(HttpClientError.isHttpClientError(http)).toBe(true);
  if (HttpClientError.isHttpClientError(http)) {
    expect(http.reason.request.headers.authorization).not.toContain(unknown.synthetic);
  }
  const interrupted = await Effect.runPromiseExit(fixture(Effect.interrupt));
  expect(Exit.isFailure(interrupted)).toBe(true);
  if (Exit.isFailure(interrupted)) expect(Cause.hasInterruptsOnly(interrupted.cause)).toBe(true);
  expect(calls).toBe(0);
});

it("preserves binary, zero-length, multiple and split frames for every input boundary", async () => {
  const all = join(
    frame(1, Uint8Array.of(0, 255, 37)),
    frame(0, Uint8Array.of()),
    frame(2, Uint8Array.of(9, 0)),
  );
  const expected = [
    { channel: "stdout", bytes: Uint8Array.of(0, 255, 37) },
    { channel: "stdin", bytes: Uint8Array.of() },
    { channel: "stderr", bytes: Uint8Array.of(9, 0) },
  ];
  for (let i = 0; i <= all.length; i++) {
    expect(await Effect.runPromise(decode([all.subarray(0, i), all.subarray(i)]))).toEqual(
      expected,
    );
  }
  const oneByte = Array.from(all, (byte) => Uint8Array.of(byte));
  const stream = Streams.demultiplex(Stream.fromIterable(oneByte));
  const twice = await Effect.runPromise(
    Effect.all([Stream.runCollect(stream), Stream.runCollect(stream)], { concurrency: 2 }),
  );
  expect(twice).toEqual([expected, expected]);
});

it("emits a valid prefix before malformed or daemon-error frames regardless of fragmentation", async () => {
  const first = frame(1, Uint8Array.of(42));
  for (const [bad, reason] of [
    [header(4, 0), "InvalidHeader"],
    [Uint8Array.of(1, 1, 0, 0, 0, 0, 0, 0), "InvalidHeader"],
    [frame(3, Uint8Array.of(10, 11)), "DaemonError"],
    [header(3, 0), "DaemonError"],
    [header(1, 16 * 1024 * 1024 + 1), "FrameTooLarge"],
  ] as const) {
    const coalesced = join(first, bad);
    for (const chunks of [
      [coalesced],
      [first, bad],
      Array.from(coalesced, (byte) => Uint8Array.of(byte)),
    ]) {
      const seen: Array<Streams.Frame> = [];
      const error = await Effect.runPromise(
        Streams.demultiplex(Stream.fromIterable(chunks)).pipe(
          Stream.runForEach((item) =>
            Effect.sync(() => {
              seen.push(item);
            }),
          ),
          Effect.flip,
        ),
      );
      expect(error).toMatchObject({ _tag: "DockerFrameError", reason });
      expect(seen).toEqual([{ channel: "stdout", bytes: Uint8Array.of(42) }]);
    }
    const early = await Effect.runPromise(
      Streams.demultiplex(Stream.fromIterable([coalesced])).pipe(Stream.take(1), Stream.runCollect),
    );
    expect(early).toEqual([{ channel: "stdout", bytes: Uint8Array.of(42) }]);
  }
});

it("retains the frame size limit, fails on partial EOF, and preserves upstream typed failures", async () => {
  const cap = 16 * 1024 * 1024;
  const payload = new Uint8Array(cap);
  payload[0] = 255;
  payload[cap - 1] = 37;
  const result = await Effect.runPromise(
    decode([header(1, cap), payload.subarray(0, cap / 2), payload.subarray(cap / 2)]),
  );
  expect(result).toHaveLength(1);
  expect(result[0]!.bytes.length).toBe(cap);
  expect(result[0]!.bytes[0]).toBe(255);
  expect(result[0]!.bytes[cap - 1]).toBe(37);
  for (const partial of [
    Uint8Array.of(1, 0, 0),
    header(1, 2),
    join(header(1, 2), Uint8Array.of(42)),
    join(header(3, 2), Uint8Array.of(1)),
  ]) {
    expect(await Effect.runPromise(Effect.flip(decode([partial])))).toMatchObject({
      _tag: "DockerFrameError",
      reason: "TruncatedFrame",
    });
  }
  class SourceFailure extends Data.TaggedError("SourceFailure")<{}> {}
  const original = new SourceFailure();
  const source = Stream.concat(Stream.make(header(1, 2)), Stream.fail(original));
  expect(await Effect.runPromise(Effect.flip(Stream.runCollect(Streams.demultiplex(source))))).toBe(
    original,
  );
});

it("raw streaming refuses implicit Fetch redirects and redacts both bearer and registry credentials", async () => {
  const calls: Array<string> = [];
  const bearer = "synthetic-bearer";
  const registry = "synthetic-registry";
  const fetch: typeof globalThis.fetch = async (input, init) => {
    calls.push(String(input));
    expect(init?.redirect).toBe("manual");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer " + bearer);
    expect(new Headers(init?.headers).get("x-registry-auth")).toBe(registry);
    return new Response(null, {
      status: 307,
      headers: { location: "https://another.example.test/push" },
    });
  };
  const live = Layer.provideMerge(
    Endpoint.layerCredentials({ origin, apiVersion: "1.44", apiKey: Redacted.make(bearer) }),
    FetchHttpClient.layer,
  );
  const failure = await Effect.runPromise(
    Streams.response(Docker.imagePush, {
      name: "synthetic/image",
      xRegistryAuth: Redacted.make(registry),
    }).pipe(
      Stream.runDrain,
      Effect.provide(live),
      Effect.provideService(FetchHttpClient.Fetch, fetch),
      Effect.provideService(FetchHttpClient.RequestInit, { redirect: "follow" }),
      Effect.flip,
    ),
  );
  expect(calls).toHaveLength(1);
  expect(HttpClientError.isHttpClientError(failure)).toBe(true);
  if (HttpClientError.isHttpClientError(failure)) {
    expect(failure.reason._tag).toBe("StatusCodeError");
    expect(failure.reason.request.headers.authorization).not.toContain(bearer);
    expect(failure.reason.request.headers["x-registry-auth"]).not.toContain(registry);
    expect(failure.reason.request.body._tag).toBe("Empty");
  }
});

it("raw Fetch cancellation closes its request scope while keeping the client layer reusable", async () => {
  let signal: AbortSignal | null | undefined;
  let cancelled = false;
  const fetch: typeof globalThis.fetch = async (input, init) => {
    if (String(input).endsWith("/_ping")) return new Response("OK");
    signal = init?.signal;
    return new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(Uint8Array.of(0, 255));
        },
        cancel() {
          cancelled = true;
        },
      }),
    );
  };
  const live = Layer.provideMerge(
    Endpoint.layerCredentials({ origin, apiVersion: "1.44" }),
    FetchHttpClient.layer,
  );
  const run = Effect.gen(function* () {
    const chunks = yield* Streams.response(Docker.systemEvents, {}).pipe(
      Stream.take(1),
      Stream.runCollect,
    );
    expect(chunks).toEqual([Uint8Array.of(0, 255)]);
    expect(signal?.aborted).toBe(true);
    expect(cancelled).toBe(true);
    expect(yield* Docker.pingSystem({})).toBe("OK");
  });
  await Effect.runPromise(
    run.pipe(
      Effect.provide(live),
      Effect.provideService(FetchHttpClient.Fetch, fetch),
      Effect.timeout("4 seconds"),
    ),
  );
});

it("keeps Docker wire authorization intact but redacts opt-in HTTP span headers", async () => {
  const bearer = "synthetic-trace-bearer";
  const registryAuth = "synthetic-trace-registry";
  const registryConfig = "synthetic-trace-config";
  const custom = "synthetic-caller-secret";
  const visible = "synthetic-visible-header";
  const spans: Array<Tracer.NativeSpan> = [];
  const tracer = Tracer.make({
    span(options) {
      const span = new Tracer.NativeSpan(options);
      spans.push(span);
      return span;
    },
  });
  const wire: Array<EffectHeaders.Headers> = [];
  const client = HttpClient.make((request) => {
    wire.push(request.headers);
    return Effect.succeed(HttpClientResponse.fromWeb(request, new Response("{}")));
  }).pipe(
    HttpClient.mapRequest(
      HttpClientRequest.setHeaders({ "x-private-fixture": custom, "x-visible-fixture": visible }),
    ),
  );
  const live = Layer.provideMerge(
    Endpoint.layerCredentials({ origin, apiVersion: "1.44", apiKey: Redacted.make(bearer) }),
    Layer.succeed(HttpClient.HttpClient, client),
  );
  await Effect.runPromise(
    Effect.gen(function* () {
      yield* Streams.response(Docker.imagePush, {
        name: "synthetic",
        xRegistryAuth: Redacted.make(registryAuth),
      }).pipe(Stream.runDrain);
      yield* Streams.response(Docker.imageBuild, {
        xRegistryConfig: registryConfig,
      }).pipe(Stream.runDrain);
    }).pipe(
      Effect.provide(live),
      Effect.provideService(Tracer.Tracer, tracer),
      Effect.provideService(HttpClient.TracerHeaderFilter, () => true),
      Effect.provideService(EffectHeaders.CurrentRedactedNames, ["x-private-fixture"]),
    ),
  );
  expect(wire).toHaveLength(2);
  expect(wire[0]?.authorization).toBe("Bearer " + bearer);
  expect(wire[1]?.authorization).toBe("Bearer " + bearer);
  expect(wire[0]?.["x-registry-auth"]).toBe(registryAuth);
  expect(wire[1]?.["x-registry-config"]).toBe(registryConfig);
  for (const header of [
    "authorization",
    "x-registry-auth",
    "x-registry-config",
    "x-private-fixture",
  ]) {
    expect(
      spans.some((span) => span.attributes.get("http.request.header." + header) === "<redacted>"),
    ).toBe(true);
  }
  expect(
    spans.some((span) => span.attributes.get("http.request.header.x-visible-fixture") === visible),
  ).toBe(true);
  const attributes = JSON.stringify(spans.map((span) => [...span.attributes]));
  for (const secret of [bearer, registryAuth, registryConfig, custom]) {
    expect(attributes).not.toContain(secret);
  }
});
