# @distilled.cloud/docker

Effect-native SDK for [docker](https://www.npmjs.com/package/@distilled.cloud/docker).

## Installation

```bash
npm install @distilled.cloud/docker effect
```

## Quick start (Node.js and Bun)

```ts
import * as Docker from "@distilled.cloud/docker";
import * as DockerNodeHttpClient from "@distilled.cloud/docker/NodeHttpClient";
import * as Effect from "effect/Effect";

const Live = DockerNodeHttpClient.layerFromEnvironment();
const containers = Docker.listContainer({ all: true }).pipe(Effect.provide(Live));
Effect.runPromise(containers);
```

Install `@effect/platform-node` alongside `@distilled.cloud/docker` and `effect`
for the Node adapter. It also supports upgraded connections on Bun through
Bun's Node compatibility layer.

For native Bun REST and streaming HTTP responses, install
`@effect/platform-bun` and use the independent Bun subpath with the same
generated calls:

```ts
import * as Docker from "@distilled.cloud/docker";
import * as DockerBunHttpClient from "@distilled.cloud/docker/BunHttpClient";
import * as Effect from "effect/Effect";

const Live = DockerBunHttpClient.layerFromEnvironment();
const containers = Docker.listContainer({ all: true }).pipe(Effect.provide(Live));
Effect.runPromise(containers);
```

Both platform packages are optional peers. The package root remains an
independent, generated HTTP SDK usable with other Effect clients, including
workers, without either platform package.

## Use a platform-independent HTTP client

The Endpoint subpath resolves Docker credentials, negotiates the Engine API
version and guards the supplied Effect HTTP client. Supply a transport, for
example Fetch for an HTTPS Engine proxy:

```ts
import * as Docker from "@distilled.cloud/docker";
import * as DockerEndpoint from "@distilled.cloud/docker/Endpoint";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

const Live = DockerEndpoint.layer({
  origin: "https://docker.example.com:2376",
  apiKey: Redacted.make("proxy-token"),
}).pipe(Layer.provide(FetchHttpClient.layer));
const containers = Docker.listContainer({ all: true }).pipe(
  Effect.provide(Live),
  Effect.provideService(FetchHttpClient.RequestInit, { redirect: "error" }),
);
Effect.runPromise(containers);
```

Fetch supplies the HTTP transport, not Unix sockets or client certificates.
Use a platform-specific HTTP client for those capabilities. The Endpoint
module does not import either platform adapter or require its optional peer.

`Endpoint.layer` supplies both credentials and the guarded client; it refuses
requests to another origin and prevents Fetch from implicitly following
redirects. Use it as the sole HTTP client layer for Engine operations, not
alongside an unguarded layer that can replace it. Custom clients must not
follow redirects internally. Header stripping alone cannot protect a replayed
body or an agent's client TLS identity.
`Endpoint.layerCredentials` is also available when you need only credentials
and version discovery; it does not guard subsequent calls by itself.
Native Fetch and Bun's Fetch-based client support REST and streaming
responses, not the Engine's TCP upgrade. For upgraded sessions on Node.js
or Bun, use the Node adapter. The Bun adapter refuses non-Bun runtimes
rather than falling back to another transport.

## Engine endpoints, sockets and versions

Both adapters recognize `DOCKER_HOST` (`unix://` and `tcp://`),
`DOCKER_API_VERSION`, `DOCKER_TLS_VERIFY` and `DOCKER_CERT_PATH`. Only the Node
adapter supports Windows named pipes (`npipe://`); the native Bun adapter
rejects them at setup.
For TLS-verified TCP it loads `ca.pem`, `cert.pem` and `key.pem` from
`DOCKER_CERT_PATH`, then `DOCKER_CONFIG`, falling back to `~/.docker`.
A nonempty `DOCKER_TLS_VERIFY` value (including `0`) enables verification.
TLS requested without verification is refused by the environment helper rather
than silently using plaintext. Without an explicit
host, it uses the local socket (`/var/run/docker.sock` on Unix, the Docker
named pipe on Windows with the Node adapter).
The connection is made directly to Docker Engine; no Docker CLI executable
is involved.

New endpoint layers probe the daemon's unversioned `/version` endpoint **once
per Layer construction**, use the lower of the daemon's supported API and
the generated SDK's API (`1.57`), and reject incompatible minimum versions.
An explicit version skips the probe. Negotiation does not retry or follow
redirects and does not make unsupported operations available on an older daemon.
For example:

```ts
import * as DockerNodeHttpClient from "@distilled.cloud/docker/NodeHttpClient";

const local = DockerNodeHttpClient.layerUnixSocket({
  socketPath: "/var/run/docker.sock",
  apiVersion: "auto",
});

const remote = DockerNodeHttpClient.layerTcp({
  origin: "https://docker.example.com:2376",
  tls: { ca: caPem, cert: clientCertPem, key: clientKeyPem },
});

const fromHost = DockerNodeHttpClient.layerDockerHost({
  host: "tcp://docker.example.com:2376",
  tls: { ca: caPem, cert: clientCertPem, key: clientKeyPem },
});
```

The Bun adapter exposes the same layer constructors for its supported
transports. Here `caPem`, `clientCertPem` and `clientKeyPem` are PEM strings
supplied by the application. A client private key may be passed as a redacted
string (the original Node TLS key type remains supported). The environment helper
keeps its private key redacted until constructing the native TLS context.
Malformed client key/certificate material fails during layer setup;
certificate trust and hostname checks still occur at the TLS handshake.
`layerTcp` also accepts an optional redacted `apiKey` for HTTPS reverse
proxies. A bearer token on plain HTTP is rejected.
Both transports refuse cross-origin requests (including redirected generated
operations) before the second request is sent, while preserving same-origin
HTTP behavior. The native Bun layer fixes its Unix socket, TLS options and
redirect policy, disables proxy and native verbose logging, and does not use
inherited connection sessions or default headers. Invalid outgoing headers
fail as typed HTTP errors. Docker authorization and registry headers remain redacted in
opt-in HTTP span header capture.

For compatibility, `layerUnixSocket({ socketPath })` without `apiVersion`
preserves the SDK's original fixed API base URL (`http://localhost/v1.56`).
Opt into negotiation with `apiVersion: "auto"`, or select a version such as
`"1.43"`. Its original `apiBaseUrl` override is also preserved.

Docker CLI context names, SSH hosts and Podman-specific CLI behavior are not
resolved by this HTTP transport. `layerFromEnvironment()` checks
`DOCKER_CONTEXT` and Docker's saved `currentContext`; it fails rather than
silently connecting to a different daemon. Callers using those transports
must supply an Engine-compatible endpoint or use their separate CLI adapter.
`Endpoint.resolveEnvironment` is also available for callers supplying their
own Effect `Path`, `FileSystem` and `ConfigProvider` with explicit host
defaults; it only resolves connection settings, not a transport.

## Streaming Engine responses

Use the generated operation normally for typed JSON responses. For Engine
operations that stream logs, tar archives, JSON Lines or progress events, use
`@distilled.cloud/docker/Streams` to avoid buffering the entire response:

```ts
import * as Docker from "@distilled.cloud/docker";
import * as DockerStreams from "@distilled.cloud/docker/Streams";

const bytes = DockerStreams.response(Docker.containerLogs, {
  id: "web", stdout: true, stderr: true, follow: true,
});
// Consume raw Uint8Array chunks, or decode Docker's non-TTY stdcopy frames.
const frames = DockerStreams.demultiplex(bytes);
```

The stream uses the generated request encoder and the same endpoint and
credentials. It preserves Docker's raw bytes (including multiplexed log
frames), and fails with Effect HTTP errors with request credentials redacted.
Request encoding can also fail before sending. These helpers preserve the
generated encoder's `ConfigError`, `InvalidInput`, `SdkError` and redacted
`HttpClientError` failures; an unrecognized encoding failure becomes an
`SdkError` without exposing its contents.
The request and body are scoped to the stream; interruption or early
termination releases the response, not the shared client layer. There is no
automatic retry or redirect following in this helper; any custom client
must not follow redirects or retry on its behalf.
Opt-in Effect HTTP header tracing preserves caller redaction settings and
always redacts Docker authorization and registry headers.

The optional `demultiplex` stream parser separates stdin/stdout/stderr,
handles arbitrary chunk fragmentation, and fails on malformed or incomplete
frames or a Docker system-error frame. It emits a valid prefix before a later
malformed frame, retains at most one incomplete frame, and caps the declared
payload at 16 MiB per frame (not per HTTP chunk or per stream). Use raw
`bytes` instead for TTY streams.
The raw HTTP helper does not translate HTTP failures into the generated
Docker error union or interpret progress events such as an embedded error in
an HTTP 200 response. It does not change generated upload body contracts.
For upgraded sessions, use the following APIs instead.

## Attached exec and container sessions

`@distilled.cloud/docker/Exec` and `@distilled.cloud/docker/Attach` use the
generated Engine requests and the HTTP client's native TCP upgrade. Select
an upgrade-capable transport before creating an exec. The generated
`Docker.execContainer` (create) and detached `Docker.execStart` operations
remain available; use `Docker.Retry.none` for those non-idempotent calls.

Given an existing full exec ID created with stdout/stderr attached and
`Tty: false`:

```ts
import * as Exec from "@distilled.cloud/docker/Exec";
import * as DockerStreams from "@distilled.cloud/docker/Streams";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";

const run = (id: string, onFrame: (frame: DockerStreams.Frame) => Effect.Effect<void>) =>
  Effect.scoped(
    Effect.gen(function* () {
      const socket = yield* Exec.startAttached({ id, Tty: false });
      yield* DockerStreams.demultiplex(DockerStreams.socketBytes(socket)).pipe(
        Stream.runForEach(onFrame),
      );
      return yield* Exec.inspectExit({ id });
    }),
  ).pipe(Effect.timeout("30 seconds"));
```

For live attachment to a container, use `Attach.open({ id, stdout: true,
stderr: true, logs: true })`; use `Streams.socketBytes(socket)` directly for a
TTY session. Match the exec start's TTY setting to its creation settings.
Both helpers return Effect's native scoped `Socket`. For full duplex use
its native reader/writer or `Socket.toChannel`. When using the writer
directly, keep the reader active and run the writer in its own scope to
half-close stdin when that scope ends:

```ts
const sendInput = (socket: Socket.Socket, bytes: Uint8Array) =>
  Effect.scoped(
    Effect.gen(function* () {
      const writer = yield* socket.writer;
      yield* writer.write(bytes);
    }),
  );
```

Here `Socket` is imported from `effect/socket/Socket`. Only a normal read
close is treated as end-of-stream by `socketBytes`; abnormal closes and
write failures remain errors, and the non-TTY parser still rejects truncated
frames. Releasing or interrupting the session closes the local connection,
not necessarily the remote process.

The upgrade helper accepts only a confirmed HTTP 101 TCP upgrade, never
replays a failed start or attach, and rejects legacy 200 hijacks. HTTP
failures use credential-redacted Effect HTTP errors; the generated request
encoder's typed failures are handled as above. `Exec.inspectExit` performs
one inspection, requires the same full exec ID and a confirmed stopped
process with a valid integer exit code, and returns nonzero codes as results.
A running or incomplete inspection is a typed `DockerExecError`; the caller
owns any bounded follow-up inspection. This is not container wait or a
guarantee of process termination.

## Auth

When using a custom HTTP client with `CredentialsFromEnv`, the
`DOCKER_API_BASE_URL` variable selects the API endpoint, and the optional
`DOCKER_API_KEY` supplies a bearer token. `layerFromEnvironment` instead
resolves `DOCKER_HOST` and its transport options, permitting bearer tokens
only over HTTPS. The local Engine socket normally needs no bearer token:
protect it using OS filesystem permissions. Never expose an unauthenticated
Docker Engine endpoint on a public TCP interface.
