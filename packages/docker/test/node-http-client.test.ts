import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as Docker from "@distilled.cloud/docker";
import * as DockerEndpoint from "@distilled.cloud/docker/Endpoint";
import * as DockerNode from "@distilled.cloud/docker/NodeHttpClient";
import * as DockerStreams from "@distilled.cloud/docker/Streams";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { expect, it } from "vitest";

/**
 * Exercise the actual Node HTTP agent over a private Unix socket, not a
 * mocked Effect HttpClient. This test never contacts the host Docker daemon.
 */
const engineHandler =
  (
    requests: Array<string>,
    version: { readonly api: string; readonly minimum: string } = {
      api: "1.44",
      minimum: "1.24",
    },
  ) =>
  (request: import("node:http").IncomingMessage, response: import("node:http").ServerResponse) => {
    requests.push(`${request.method} ${request.url}`);
    if (request.url === "/version") {
      response
        .writeHead(200, { "content-type": "application/json" })
        .end(JSON.stringify({ ApiVersion: version.api, MinAPIVersion: version.minimum }));
    } else if (request.url?.endsWith("/_ping")) {
      response.writeHead(200, { "content-type": "text/plain" }).end("OK");
    } else if (request.url?.startsWith("/v1.44/containers/log-demo/logs?")) {
      response.writeHead(200, { "content-type": "application/vnd.docker.multiplexed-stream" });
      response.write(Buffer.from([1, 0, 0, 0, 0, 0, 0, 2, 0, 255]));
      response.end(Buffer.from([2, 0, 0, 0, 0, 0, 0, 1, 42]));
    } else if (request.url?.endsWith("/containers/not-found/json")) {
      response
        .writeHead(404, { "content-type": "application/json" })
        .end('{"message":"No such container: not-found"}');
    } else {
      response.writeHead(500).end("Unexpected Engine request");
    }
  };

const mockEngine = (
  requests: Array<string>,
  version?: { readonly api: string; readonly minimum: string },
) =>
  Effect.acquireRelease(
    Effect.promise(async () => {
      // CI can set TMPDIR to a deeply nested path. Unix sockaddr.sun_path is
      // typically capped at 108 bytes, so sockets need a short absolute path.
      const dir = await mkdtemp("/tmp/dsdk-");
      const socketPath = join(dir, "engine.sock");
      const server = createServer(engineHandler(requests, version));
      try {
        await new Promise<void>((resolve, reject) => {
          server.once("error", reject);
          server.listen(socketPath, resolve);
        });
      } catch (error) {
        await rm(dir, { recursive: true, force: true });
        throw error;
      }
      return { dir, server, socketPath };
    }),
    ({ dir, server }) =>
      Effect.promise(async () => {
        await new Promise<void>((resolve) => server.close(() => resolve()));
        await rm(dir, { recursive: true, force: true });
      }),
  );

const unixTest = process.platform === "win32" ? it.skip : it;

const mockTcpEngine = (requests: Array<string>) =>
  Effect.acquireRelease(
    Effect.promise(async () => {
      const server = createServer(engineHandler(requests));
      await new Promise<void>((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
      });
      return { server, origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
    }),
    ({ server }) =>
      Effect.promise(() => new Promise<void>((resolve) => server.close(() => resolve()))),
  );

unixTest("reuses the Engine SDK over a Unix socket with typed HTTP errors", async () => {
  const requests: Array<string> = [];
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const { socketPath } = yield* mockEngine(requests);
        const defaultLayer = DockerNode.layerUnixSocket({ socketPath });
        expect(yield* Docker.pingSystem({}).pipe(Effect.provide(defaultLayer))).toBe("OK");

        const failure = yield* Docker.containerInspect({ id: "not-found" }).pipe(
          Effect.provide(defaultLayer),
          Effect.flip,
        );
        expect(failure._tag).toBe("NotFound");

        const customLayer = DockerNode.layerUnixSocket({
          socketPath,
          apiBaseUrl: "http://not-a-real-host.invalid/v1.43",
        });
        expect(yield* Docker.pingSystem({}).pipe(Effect.provide(customLayer))).toBe("OK");
      }),
    ),
  );

  expect(requests).toEqual([
    "GET /v1.56/_ping",
    "GET /v1.56/containers/not-found/json",
    "GET /v1.43/_ping",
  ]);
});

unixTest(
  "negotiates the Engine API version once per layer and reuses the generated operations",
  async () => {
    const requests: Array<string> = [];
    await Effect.runPromise(
      Effect.scoped(
        Effect.gen(function* () {
          const { socketPath } = yield* mockEngine(requests);
          const layer = DockerNode.layerDockerHost({ host: `unix://${socketPath}` });
          yield* Effect.gen(function* () {
            expect(yield* Docker.pingSystem({})).toBe("OK");
            expect(yield* Docker.pingSystem({})).toBe("OK");
          }).pipe(Effect.provide(layer));
        }),
      ),
    );
    expect(requests).toEqual(["GET /version", "GET /v1.44/_ping", "GET /v1.44/_ping"]);
  },
);

unixTest("rejects a daemon requiring a newer API than the generated SDK supports", async () => {
  const requests: Array<string> = [];
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const { socketPath } = yield* mockEngine(requests, {
          api: "1.61",
          minimum: "1.57",
        });
        const failure = yield* Effect.flip(
          Docker.pingSystem({}).pipe(
            Effect.provide(DockerNode.layerDockerHost({ host: `unix://${socketPath}` })),
          ),
        );
        expect(failure).toMatchObject({
          _tag: "DockerEndpointError",
          reason: "IncompatibleVersion",
        });
      }),
    ),
  );
  expect(requests).toEqual(["GET /version"]);
});

unixTest("caps a newer daemon API to the SDK's generated version", async () => {
  const requests: Array<string> = [];
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const { socketPath } = yield* mockEngine(requests, {
          api: "1.58",
          minimum: "1.40",
        });
        expect(
          yield* Docker.pingSystem({}).pipe(
            Effect.provide(DockerNode.layerUnixSocket({ socketPath, apiVersion: "auto" })),
          ),
        ).toBe("OK");
      }),
    ),
  );
  expect(requests).toEqual(["GET /version", "GET /v1.56/_ping"]);
});

it("rejects unsupported SSH and invalid TCP endpoints without silently falling back", async () => {
  const ssh = await Effect.runPromise(
    Effect.flip(
      Docker.pingSystem({}).pipe(
        Effect.provide(
          DockerNode.layerDockerHost({
            host: "ssh://deploy@example.com",
          }),
        ),
      ),
    ),
  );
  expect(ssh).toMatchObject({ _tag: "ConfigError", message: "UnsupportedHost" });

  const withCredentials = await Effect.runPromise(
    Effect.flip(
      Docker.pingSystem({}).pipe(
        Effect.provide(
          DockerNode.layerTcp({
            origin: "http://user:password@localhost:2375",
          }),
        ),
      ),
    ),
  );
  expect(withCredentials).toMatchObject({ _tag: "ConfigError", message: "InvalidHost" });

  const token = await Effect.runPromise(
    Effect.flip(
      Docker.pingSystem({}).pipe(
        Effect.provide(
          DockerNode.layerTcp({
            origin: "http://127.0.0.1:2375",
            apiKey: Redacted.make("example-sensitive-token"),
          }),
        ),
      ),
    ),
  );
  expect(token).toMatchObject({ _tag: "ConfigError", message: "InvalidHost" });
  expect(JSON.stringify(token)).not.toContain("example-sensitive-token");
});

it("uses the same generated SDK over TCP with negotiated and explicit API versions", async () => {
  const requests: Array<string> = [];
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const { origin } = yield* mockTcpEngine(requests);
        expect(
          yield* Docker.pingSystem({}).pipe(Effect.provide(DockerNode.layerTcp({ origin }))),
        ).toBe("OK");
        expect(
          yield* Docker.pingSystem({}).pipe(
            Effect.provide(
              DockerNode.layerDockerHost({
                host: origin.replace("http://", "tcp://"),
                apiVersion: "1.43",
              }),
            ),
          ),
        ).toBe("OK");
      }),
    ),
  );
  expect(requests).toEqual(["GET /version", "GET /v1.44/_ping", "GET /v1.43/_ping"]);
});

unixTest(
  "honors DOCKER_HOST and DOCKER_API_VERSION without consulting the Docker CLI",
  async () => {
    const requests: Array<string> = [];
    await Effect.runPromise(
      Effect.scoped(
        Effect.gen(function* () {
          const { socketPath } = yield* mockEngine(requests);
          const layer = DockerNode.layerFromEnvironment({
            env: { DOCKER_HOST: `unix://${socketPath}`, DOCKER_API_VERSION: "1.42" },
          });
          expect(yield* Docker.pingSystem({}).pipe(Effect.provide(layer))).toBe("OK");
        }),
      ),
    );
    expect(requests).toEqual(["GET /v1.42/_ping"]);
  },
);

it("resolves a TCP DOCKER_HOST from the environment with version negotiation", async () => {
  const requests: Array<string> = [];
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const { origin } = yield* mockTcpEngine(requests);
        const layer = DockerNode.layerFromEnvironment({
          env: { DOCKER_HOST: origin.replace("http://", "tcp://") },
        });
        expect(yield* Docker.pingSystem({}).pipe(Effect.provide(layer))).toBe("OK");
      }),
    ),
  );
  expect(requests).toEqual(["GET /version", "GET /v1.44/_ping"]);
});

it("resolves the endpoint and pinned version from the caller's ConfigProvider", async () => {
  const requests: string[] = [];
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const { origin } = yield* mockTcpEngine(requests);
        yield* Docker.pingSystem({}).pipe(
          Effect.provide(DockerNode.layerFromEnvironment()),
          Effect.provide(
            ConfigProvider.layer(
              ConfigProvider.fromUnknown({
                DOCKER_HOST: origin,
                DOCKER_API_VERSION: "1.43",
              }),
            ),
          ),
        );
      }),
    ),
  );
  expect(requests).toEqual(["GET /v1.43/_ping"]);
});

it("rejects invalid socket configuration before connecting", async () => {
  for (const options of [
    { socketPath: "relative.sock" },
    { socketPath: "/tmp/docker.sock", apiBaseUrl: "not a URL" },
    { socketPath: "/tmp/docker.sock", apiVersion: "bad" },
  ]) {
    const failure = await Effect.runPromise(
      Docker.pingSystem({}).pipe(Effect.provide(DockerNode.layerUnixSocket(options)), Effect.flip),
    );
    expect(failure._tag).toBe("ConfigError");
  }
});

it("fails closed for unsupported contexts and incomplete TLS configuration", async () => {
  const context = await Effect.runPromise(
    Effect.flip(
      Docker.pingSystem({}).pipe(
        Effect.provide(
          DockerNode.layerFromEnvironment({
            env: { DOCKER_CONTEXT: "production", DOCKER_HOST: "unix:///var/run/docker.sock" },
          }),
        ),
      ),
    ),
  );
  expect(context).toMatchObject({ _tag: "ConfigError", message: "UnsupportedContext" });

  const defaultContextConflict = await Effect.runPromise(
    Effect.flip(
      Docker.pingSystem({}).pipe(
        Effect.provide(
          DockerNode.layerFromEnvironment({
            env: { DOCKER_CONTEXT: "default", DOCKER_HOST: "tcp://example.com:2375" },
          }),
        ),
      ),
    ),
  );
  expect(defaultContextConflict).toMatchObject({
    _tag: "ConfigError",
    message: "UnsupportedContext",
  });

  const tls = await Effect.runPromise(
    Effect.flip(
      Docker.pingSystem({}).pipe(
        Effect.provide(
          DockerNode.layerFromEnvironment({
            env: { DOCKER_HOST: "tcp://127.0.0.1:2376", DOCKER_TLS_VERIFY: "1" },
          }),
        ),
      ),
    ),
  );
  expect(tls).toMatchObject({ _tag: "ConfigError", message: "InvalidTlsConfiguration" });
});

it("does not ignore the active Docker context from DOCKER_CONFIG", async () => {
  const dir = await mkdtemp(join(tmpdir(), "dsdk-config-"));
  try {
    await writeFile(
      join(dir, "config.json"),
      JSON.stringify({ currentContext: "production", auths: {} }),
    );
    const failure = await Effect.runPromise(
      Effect.flip(
        Docker.pingSystem({}).pipe(
          Effect.provide(
            DockerNode.layerFromEnvironment({
              env: { DOCKER_CONFIG: dir },
            }),
          ),
        ),
      ),
    );
    expect(failure).toMatchObject({ _tag: "ConfigError", message: "UnsupportedContext" });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

unixTest("streams unmodified Docker Engine bytes using the generated request schema", async () => {
  const requests: Array<string> = [];
  const chunks = await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const { socketPath } = yield* mockEngine(requests);
        return yield* DockerStreams.response(Docker.containerLogs, {
          id: "log-demo",
          stdout: true,
          stderr: true,
        }).pipe(
          Stream.runCollect,
          Effect.provide(DockerNode.layerUnixSocket({ socketPath, apiVersion: "1.44" })),
        );
      }),
    ),
  );
  expect(Array.from(Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))))).toEqual([
    1, 0, 0, 0, 0, 0, 0, 2, 0, 255, 2, 0, 0, 0, 0, 0, 0, 1, 42,
  ]);
  expect(requests).toHaveLength(1);
  expect(requests[0]).toContain("/v1.44/containers/log-demo/logs?");
  const frames = await Effect.runPromise(
    DockerStreams.demultiplex(Stream.fromIterable(chunks)).pipe(Stream.runCollect),
  );
  expect(frames).toEqual([
    { channel: "stdout", bytes: Uint8Array.from([0, 255]) },
    { channel: "stderr", bytes: Uint8Array.from([42]) },
  ]);
});

it("closes a cancelled response while the transport layer remains active", async () => {
  const started = Promise.withResolvers<void>();
  const closed = Promise.withResolvers<void>();
  const server = createServer((req, res) => {
    if (req.url?.endsWith("/_ping")) {
      res.end("OK");
      return;
    }
    res.once("close", () => closed.resolve());
    res.writeHead(200, { "content-type": "application/json" });
    res.write("{}\n");
  });
  server.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    await Effect.runPromise(
      Effect.gen(function* () {
        const reader = yield* DockerStreams.response(Docker.systemEvents, {}).pipe(
          Stream.runForEach(() => Effect.sync(() => started.resolve())),
          Effect.forkChild,
        );
        yield* Effect.promise(() => started.promise);
        yield* Fiber.interrupt(reader);
        // Waiting inside the layer rules out agent shutdown as the cause of close.
        yield* Effect.promise(() => closed.promise);
        expect(yield* Docker.pingSystem({})).toBe("OK");
      }).pipe(
        Effect.provide(DockerNode.layerTcp({ origin, apiVersion: "1.44" })),
        Effect.timeout("4 seconds"),
      ),
    );
  } finally {
    server.close();
    server.closeAllConnections();
  }
});

it("aborts a response deadline before headers without closing the transport layer", async () => {
  const started = Promise.withResolvers<void>();
  const closed = Promise.withResolvers<void>();
  const server = createServer((request, response) => {
    if (request.url?.endsWith("/_ping")) {
      response.end("OK");
      return;
    }
    response.once("close", () => closed.resolve());
    started.resolve();
    // Intentionally leave the response pending.
  });
  server.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const origin = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
    await Effect.runPromise(
      Effect.gen(function* () {
        const reader = yield* DockerStreams.response(Docker.systemEvents, {}).pipe(
          Stream.runDrain,
          Effect.timeout("2 seconds"),
          Effect.flip,
          Effect.forkChild,
        );
        yield* Effect.promise(() => started.promise);
        expect((yield* Fiber.join(reader))._tag).toBe("TimeoutError");
        yield* Effect.promise(() => closed.promise);
        expect(yield* Docker.pingSystem({})).toBe("OK");
      }).pipe(
        Effect.provide(DockerNode.layerTcp({ origin, apiVersion: "1.44" })),
        Effect.timeout("7 seconds"),
      ),
    );
  } finally {
    server.close();
    server.closeAllConnections();
  }
}, 10_000);

it("does not redirect a raw Engine request and redacts a failed body for real Node and Fetch transports", async () => {
  const auth = "synthetic-registry-token";
  const seen: Array<string | undefined> = [];
  let redirected = 0;
  const target = createServer((_req, res) => {
    redirected++;
    res.end("unexpected redirect");
  });
  target.listen(0, "127.0.0.1");
  try {
    await once(target, "listening");
    const location = "http://127.0.0.1:" + (target.address() as AddressInfo).port + "/redirect";
    const source = createServer((req, res) => {
      const value = req.headers["x-registry-auth"];
      seen.push(typeof value === "string" ? value : undefined);
      if (req.url?.includes("/images/redirect/push")) {
        res.writeHead(307, { location });
        res.end("redirect");
      } else {
        res.writeHead(200, { "content-length": "500" });
        res.write("partial");
        setTimeout(() => req.socket.destroy(), 20);
      }
    });
    source.listen(0, "127.0.0.1");
    try {
      await once(source, "listening");
      const origin = "http://127.0.0.1:" + (source.address() as AddressInfo).port;
      const clients = [
        DockerNode.layerTcp({ origin, apiVersion: "1.44" }),
        Layer.provideMerge(
          DockerEndpoint.layerCredentials({ origin, apiVersion: "1.44" }),
          FetchHttpClient.layer,
        ),
      ];
      for (const client of clients) {
        for (const name of ["redirect", "partial"]) {
          const error = await Effect.runPromise(
            DockerStreams.response(Docker.imagePush, {
              name,
              xRegistryAuth: Redacted.make(auth),
            }).pipe(
              Stream.runDrain,
              Effect.provide(client),
              Effect.provideService(FetchHttpClient.RequestInit, { redirect: "follow" }),
              Effect.timeout("4 seconds"),
              Effect.flip,
            ),
          );
          expect(error._tag).toBe("HttpClientError");
          if (error._tag === "HttpClientError") {
            expect(error.reason.request.headers["x-registry-auth"]).not.toContain(auth);
            expect(error.reason.request.body._tag).toBe("Empty");
          }
        }
      }
      expect(seen).toEqual([auth, auth, auth, auth]);
      expect(redirected).toBe(0);
    } finally {
      source.close();
      source.closeAllConnections();
    }
  } finally {
    target.close();
    target.closeAllConnections();
  }
}, 12_000);

it("uses typed errors for invalid native request headers before sending anything", async () => {
  const received: Array<string | undefined> = [];
  const server = createServer((request, response) => {
    const value = request.headers["x-registry-auth"];
    received.push(typeof value === "string" ? value : undefined);
    response.end("{}");
  });
  server.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const origin = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
    const run = Effect.gen(function* () {
      for (const token of ["synthetic\nheader", "synthetic-trailing\n", "synthetic-unicode🚫"]) {
        const error = yield* DockerStreams.response(Docker.imagePush, {
          name: "synthetic",
          xRegistryAuth: Redacted.make(token),
        }).pipe(Stream.runDrain, Effect.flip);
        expect(error._tag).toBe("HttpClientError");
        if (error._tag === "HttpClientError") {
          expect(error.reason._tag).toBe("EncodeError");
          expect(error.reason.request.body._tag).toBe("Empty");
          expect(JSON.stringify(error)).not.toContain(token);
        }
      }
      expect(received).toEqual([]);
      yield* DockerStreams.response(Docker.imagePush, {
        name: "synthetic",
        xRegistryAuth: Redacted.make("synthetic-valid"),
      }).pipe(Stream.runDrain);
      expect(received).toEqual(["synthetic-valid"]);
    });
    await Effect.runPromise(
      run.pipe(
        Effect.provide(DockerNode.layerTcp({ origin, apiVersion: "1.44" })),
        Effect.timeout("4 seconds"),
      ),
    );
  } finally {
    server.close();
    server.closeAllConnections();
  }
});

it.skipIf(process.platform !== "linux")(
  "uses the configured CA and client identity for mutual TLS",
  async () => {
    const dir = await mkdtemp(join(tmpdir(), "docker-mtls-"));
    const openssl = (...args: string[]) =>
      execFileSync("openssl", args, { cwd: dir, stdio: "pipe", timeout: 5000 });
    const pem = (name: string) => readFile(join(dir, name), "utf8");
    try {
      // Ephemeral identities avoid committing keys or time-sensitive fixtures.
      openssl(
        "req",
        "-x509",
        "-newkey",
        "ec",
        "-pkeyopt",
        "ec_paramgen_curve:prime256v1",
        "-nodes",
        "-days",
        "1",
        "-subj",
        "/CN=transport-test",
        "-keyout",
        "ca.key",
        "-out",
        "ca.pem",
        "-addext",
        "basicConstraints=critical,CA:TRUE",
      );
      for (const role of ["server", "client"]) {
        openssl(
          "req",
          "-newkey",
          "ec",
          "-pkeyopt",
          "ec_paramgen_curve:prime256v1",
          "-nodes",
          "-subj",
          "/CN=" + role,
          "-keyout",
          role === "server" ? "server.key" : "key.pem",
          "-out",
          "request.csr",
        );
        await writeFile(
          join(dir, "extensions"),
          `extendedKeyUsage=${role}Auth\n` +
            (role === "server" ? "subjectAltName=IP:127.0.0.1\n" : ""),
        );
        openssl(
          "x509",
          "-req",
          "-in",
          "request.csr",
          "-CA",
          "ca.pem",
          "-CAkey",
          "ca.key",
          "-CAcreateserial",
          "-days",
          "1",
          "-extfile",
          "extensions",
          "-out",
          role === "server" ? "server.pem" : "cert.pem",
        );
      }
      const requests: string[] = [];
      const ca = await pem("ca.pem");
      const serverOptions = {
        ca,
        cert: await pem("server.pem"),
        key: await pem("server.key"),
        requestCert: true,
        rejectUnauthorized: true,
      };
      const server = createHttpsServer(serverOptions, engineHandler(requests));
      server.listen(0, "127.0.0.1");
      try {
        await once(server, "listening");
        const host = `127.0.0.1:${(server.address() as AddressInfo).port}`;
        const layer = DockerNode.layerFromEnvironment({
          env: { DOCKER_HOST: "tcp://" + host, DOCKER_TLS_VERIFY: "1", DOCKER_CERT_PATH: dir },
        });
        expect(await Effect.runPromise(Docker.pingSystem({}).pipe(Effect.provide(layer)))).toBe(
          "OK",
        );
        const fromConfig = DockerNode.layerFromEnvironment({
          env: { DOCKER_HOST: "tcp://" + host, DOCKER_TLS_VERIFY: "0", DOCKER_CONFIG: dir },
        });
        expect(
          await Effect.runPromise(Docker.pingSystem({}).pipe(Effect.provide(fromConfig))),
        ).toBe("OK");
        const origin = "https://" + host;
        for (const tls of [{ ca }, { cert: await pem("cert.pem"), key: await pem("key.pem") }]) {
          const failure = await Effect.runPromise(
            Docker.pingSystem({}).pipe(
              Effect.provide(DockerNode.layerTcp({ origin, tls, apiVersion: "1.44" })),
              Effect.flip,
              Effect.timeout("4 seconds"),
            ),
          );
          expect(failure._tag).toBe("HttpClientError");
        }
        const cert = await pem("cert.pem");
        const key = await pem("key.pem");
        for (const tls of [
          { ca, cert, key: Redacted.make("synthetic-malformed-secret-key") },
          { ca, cert: "invalid-certificate", key },
        ]) {
          const failure = await Effect.runPromise(
            Docker.pingSystem({}).pipe(
              Effect.provide(DockerNode.layerTcp({ origin, tls, apiVersion: "1.44" })),
              Effect.flip,
            ),
          );
          expect(failure).toMatchObject({
            _tag: "ConfigError",
            message: "InvalidTlsConfiguration",
          });
          expect(JSON.stringify(failure)).not.toContain("synthetic-malformed-secret-key");
        }
        // Node can construct a context from an unrecognised CA, but it must
        // fail the peer trust check during the TLS handshake.
        const trust = await Effect.runPromise(
          Docker.pingSystem({}).pipe(
            Effect.provide(
              DockerNode.layerTcp({
                origin,
                tls: { ca: "invalid-ca", cert, key: Redacted.make(key) },
                apiVersion: "1.44",
              }),
            ),
            Effect.flip,
            Effect.timeout("4 seconds"),
          ),
        );
        expect(trust._tag).toBe("HttpClientError");
        expect(requests).toEqual([
          "GET /version",
          "GET /v1.44/_ping",
          "GET /version",
          "GET /v1.44/_ping",
        ]);

        // Both peers accept the fixture's TLS identity. The second peer must
        // receive neither a handshake nor the replayed generated request.
        let peerConnections = 0;
        let peerRequests = 0;
        const peer = createHttpsServer(serverOptions, (_request, response) => {
          peerRequests++;
          response.end('{"Id":"unexpected","Warnings":[]}');
        });
        peer.on("secureConnection", () => peerConnections++);
        peer.listen(0, "127.0.0.1");
        try {
          await once(peer, "listening");
          const location = "https://127.0.0.1:" + (peer.address() as AddressInfo).port + "/other";
          const seen: Array<{ path: string; body: string; bearer: string | undefined }> = [];
          const gateway = createHttpsServer(serverOptions, (request, response) => {
            let body = "";
            request.setEncoding("utf8");
            request.on("data", (part: string) => {
              body += part;
            });
            request.once("end", () => {
              const path = request.url ?? "";
              seen.push({ path, body, bearer: request.headers.authorization });
              if (path.includes("name=cross-origin-307")) {
                response.writeHead(307, { location }).end();
              } else if (path.includes("name=cross-origin-308")) {
                response.writeHead(308, { location }).end();
              } else if (path.includes("name=same-origin")) {
                response.writeHead(307, { location: "/same" }).end();
              } else if (path === "/same") {
                response
                  .writeHead(200, { "content-type": "application/json" })
                  .end('{"Id":"fixture","Warnings":[]}');
              } else if (path.endsWith("/containers/fixture/start")) {
                response.writeHead(304, { location }).end();
              } else {
                response.writeHead(500).end();
              }
            });
          });
          gateway.listen(0, "127.0.0.1");
          try {
            await once(gateway, "listening");
            const gatewayOrigin = "https://127.0.0.1:" + (gateway.address() as AddressInfo).port;
            await Effect.runPromise(
              Effect.gen(function* () {
                for (const status of [307, 308]) {
                  const error = yield* Docker.createContainer({
                    name: "cross-origin-" + status,
                    Image: "synthetic",
                    Env: ["MARKER=synthetic-body-marker"],
                  }).pipe(Effect.flip);
                  expect(error._tag).toBe("HttpClientError");
                  if (error._tag === "HttpClientError") {
                    expect(error.reason._tag).toBe("InvalidUrlError");
                    expect(error.reason.request.body._tag).toBe("Empty");
                    expect(JSON.stringify(error)).not.toContain("synthetic-body-marker");
                  }
                }
                expect(
                  yield* Docker.createContainer({
                    name: "same-origin",
                    Image: "synthetic",
                    Env: ["MARKER=same-origin-body"],
                  }),
                ).toEqual({ Id: "fixture", Warnings: [] });
                expect(yield* Docker.startContainer({ id: "fixture" })).toEqual({});
              }).pipe(
                Effect.provide(
                  DockerNode.layerTcp({
                    origin: gatewayOrigin,
                    apiVersion: "1.44",
                    apiKey: Redacted.make("synthetic-mtls-bearer"),
                    tls: { ca, cert, key: Redacted.make(key) },
                  }),
                ),
                Effect.timeout("4 seconds"),
              ),
            );
            expect(seen).toHaveLength(5);
            expect(seen[0]?.body).toContain("synthetic-body-marker");
            expect(seen[1]?.body).toContain("synthetic-body-marker");
            expect(seen[2]?.body).toContain("same-origin-body");
            expect(seen[3]?.body).toBe(seen[2]?.body);
            expect(seen.every((item) => item.bearer === "Bearer synthetic-mtls-bearer")).toBe(true);
            expect(peerConnections).toBe(0);
            expect(peerRequests).toBe(0);
          } finally {
            gateway.close();
            gateway.closeAllConnections();
          }
        } finally {
          peer.close();
          peer.closeAllConnections();
        }
      } finally {
        server.close();
        server.closeAllConnections();
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  },
  15000,
);

it("decodes Docker frames across split headers and payloads without losing binary data", async () => {
  const bytes = Uint8Array.from([1, 0, 0, 0, 0, 0, 0, 3, 0, 255, 42, 2, 0, 0, 0, 0, 0, 0, 1, 19]);
  const split = [
    bytes.slice(0, 3),
    bytes.slice(3, 7),
    bytes.slice(7, 9),
    bytes.slice(9, 12),
    bytes.slice(12, 16),
    bytes.slice(16),
  ];
  const frames = await Effect.runPromise(
    Stream.runCollect(DockerStreams.demultiplex(Stream.fromIterable(split))),
  );
  expect(frames).toEqual([
    { channel: "stdout", bytes: Uint8Array.from([0, 255, 42]) },
    { channel: "stderr", bytes: Uint8Array.from([19]) },
  ]);
});

it("rejects malformed, oversized and truncated Docker multiplexed frames", async () => {
  const invalid = [
    { bytes: [7, 0, 0, 0, 0, 0, 0, 0], reason: "InvalidHeader" },
    { bytes: [1, 1, 0, 0, 0, 0, 0, 0], reason: "InvalidHeader" },
    { bytes: [1, 0, 0, 0, 1, 0, 0, 1], reason: "FrameTooLarge" },
    { bytes: [1, 0, 0, 0, 0, 0, 0, 2, 42], reason: "TruncatedFrame" },
    { bytes: [1, 0, 0], reason: "TruncatedFrame" },
  ] as const;
  for (const { bytes, reason } of invalid) {
    const error = await Effect.runPromise(
      Effect.flip(
        DockerStreams.demultiplex(Stream.fromIterable([Uint8Array.from(bytes)])).pipe(
          Stream.runCollect,
        ),
      ),
    );
    expect(error).toMatchObject({ _tag: "DockerFrameError", reason });
  }
});
