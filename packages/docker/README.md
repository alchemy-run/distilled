# @distilled.cloud/docker

Effect-native SDK for [docker](https://www.npmjs.com/package/@distilled.cloud/docker).

## Installation

```bash
npm install @distilled.cloud/docker effect @effect/platform-node
```

## Quick start

Docker listens on a Unix socket, so give the SDK an HTTP client that connects to it:

```ts
import * as Docker from "@distilled.cloud/docker";
import * as NodeHttpClient from "@effect/platform-node/NodeHttpClient";
import { Effect, Layer } from "effect";

const program = Effect.gen(function* () {
  const containers = yield* Docker.listContainer({ all: true });
  return containers;
});

const Live = Layer.mergeAll(
  NodeHttpClient.layerNodeHttpOptions({ socketPath: "/var/run/docker.sock" }),
  Docker.fromApiKey({ apiBaseUrl: "http://localhost" }),
);

program.pipe(Effect.provide(Live), Effect.runPromise).then(console.log);
```

With no version in `apiBaseUrl`, the daemon uses its own API version. To pin one, add it to the URL: `http://localhost/v1.56`.

## Auth

The local socket needs no credentials. `Docker.CredentialsFromEnv` reads two optional variables:

- `DOCKER_API_KEY`: sent as `Authorization: Bearer`, for a daemon behind a proxy that checks it.
- `DOCKER_API_BASE_URL`: defaults to `http://localhost/v1.56`.
