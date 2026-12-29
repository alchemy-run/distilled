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
for this Node/Bun transport. The package root remains an independent,
generated HTTP SDK usable with other Effect HTTP clients (including workers).

## Use a platform-independent HTTP client

The Endpoint subpath resolves Docker credentials and negotiates the Engine API
version independently of a transport. Supply an Effect HTTP client, for
example Fetch for an HTTPS Engine proxy:

```ts
import * as Docker from "@distilled.cloud/docker";
import * as DockerEndpoint from "@distilled.cloud/docker/Endpoint";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

const Live = Layer.provideMerge(
  DockerEndpoint.layerCredentials({
    origin: "https://docker.example.com:2376",
    apiKey: Redacted.make("proxy-token"),
  }),
  FetchHttpClient.layer,
);
const containers = Docker.listContainer({ all: true }).pipe(
  Effect.provide(Live),
  Effect.provideService(FetchHttpClient.RequestInit, { redirect: "error" }),
);
Effect.runPromise(containers);
```

Fetch supplies the HTTP transport, not Unix sockets or client certificates.
Use a platform-specific HTTP client for those capabilities;
`Endpoint.layerCredentials` works with the supplied client without importing
the Node adapter or requiring its optional peer.

Bun applications can instead supply Effect's native Bun client from
`@effect/platform-bun`, which supports Unix sockets and TLS options:

```ts
import * as DockerEndpoint from "@distilled.cloud/docker/Endpoint";
import * as BunHttpClient from "@effect/platform-bun/BunHttpClient";
import * as Layer from "effect/Layer";

const Live = Layer.provideMerge(
  DockerEndpoint.layerCredentials({ origin: "http://localhost" }),
  BunHttpClient.layerOptions({ unix: "/var/run/docker.sock", redirect: "error" }),
);
```

This optional client is supplied by the application, not installed by the SDK.

This layer guards version discovery, not subsequent calls made with the
supplied client. Use a client that restricts requests to the intended Engine
origin and does not automatically follow redirects to other origins. In
particular, stripping credential headers alone does not protect a replayed
request body or an agent's client TLS identity. Fetch redirect behavior
also depends on the runtime and the caller's request options.

## Engine endpoints, sockets and versions

`layerFromEnvironment()` recognizes `DOCKER_HOST` (`unix://`, `npipe://` and
`tcp://`), `DOCKER_API_VERSION`, `DOCKER_TLS_VERIFY` and `DOCKER_CERT_PATH`.
For TLS-verified TCP it loads `ca.pem`, `cert.pem` and `key.pem` from
`DOCKER_CERT_PATH`, then `DOCKER_CONFIG`, falling back to `~/.docker`.
A nonempty `DOCKER_TLS_VERIFY` value (including `0`) enables verification.
TLS requested without verification is refused by the environment helper rather
than silently using plaintext. Without an explicit
host, it uses the local socket (`/var/run/docker.sock` on Unix, the Docker
named pipe on Windows).
The connection is made directly to Docker Engine; no Docker CLI executable
is involved.

New endpoint layers probe the daemon's unversioned `/version` endpoint **once
per Layer construction**, use the lower of the daemon's supported API and
the generated SDK's API (`1.56`), and reject incompatible minimum versions.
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

Here `caPem`, `clientCertPem` and `clientKeyPem` are PEM values supplied by
the application. A client private key may be passed as a redacted string
(the original Node TLS key type remains supported). The environment helper
keeps its private key redacted until constructing the native TLS context.
Malformed client key/certificate material fails during layer setup;
certificate trust and hostname checks still occur at the TLS handshake.
`layerTcp` also accepts an optional redacted `apiKey` for HTTPS reverse
proxies. A bearer token on plain HTTP is rejected.
The Node/Bun transport refuses cross-origin requests (including redirected
generated operations) before the native agent sends them, while preserving
same-origin HTTP behavior. Invalid outgoing headers fail as typed HTTP
encoding errors. Docker authorization and registry headers remain redacted
in opt-in HTTP span header capture.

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
Request encoding can also fail before sending. Core's `API.encodeRequest`
exposes those failures as `unknown` because the operation type does not
distinguish pre-send errors from response errors.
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
Neither API performs bidirectional connection hijacking (`attach`/interactive
`exec`) or translates HTTP failures into the generated Docker error union.

## Auth

When using a custom HTTP client with `CredentialsFromEnv`, the
`DOCKER_API_BASE_URL` variable selects the API endpoint, and the optional
`DOCKER_API_KEY` supplies a bearer token. `layerFromEnvironment` instead
resolves `DOCKER_HOST` and its transport options, permitting bearer tokens
only over HTTPS. The local Engine socket normally needs no bearer token:
protect it using OS filesystem permissions. Never expose an unauthenticated
Docker Engine endpoint on a public TCP interface.
