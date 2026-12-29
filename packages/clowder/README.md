# @distilled.cloud/clowder

Effect-native [Clowder](https://clowder.run) SDK, generated from the OpenAPI
document of Clowder's versioned API (`/api/v1`),
[`apps/docs/openapi-v1.json`](https://github.com/clowder-run/clowder/blob/master/apps/docs/openapi-v1.json).

## Installation

```bash
npm install @distilled.cloud/clowder effect
```

## Quick start

Create a project on the first cluster, add a Compose resource to it and
deploy it:

```ts
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schedule from "effect/Schedule";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Clowder from "@distilled.cloud/clowder";

const program = Effect.gen(function* () {
  const [cluster] = yield* Clowder.listClusters({});
  const project = yield* Clowder.createProject({ name: "shop", clusterId: cluster!.id });

  const resource = yield* Clowder.createResource({
    projectId: project.id,
    name: "web",
    spec: "services:\n  web:\n    image: nginx\n",
    variables: { GREETING: "hello" },
  });

  const { id } = yield* Clowder.deployResource({ resourceId: resource.id });

  // Deployments run in the background: poll until one finishes.
  return yield* Clowder.getDeployment({ deploymentId: id }).pipe(
    Effect.repeat({
      schedule: Schedule.spaced("2 seconds"),
      until: (deployment) => deployment.status !== "queued" && deployment.status !== "running",
    }),
  );
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Clowder.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

Each operation fails with the errors it can return, so
`Effect.catchTag("NotFound", ...)` on `getResource` type-checks. Resource
`variables` and `builtins`, and bucket credentials, come back as `Redacted`.

## Auth

Clowder is self-hosted. `CredentialsFromEnv` reads `CLOWDER_URL`, the
instance's URL (for example `https://clowder.example.com`), and
`CLOWDER_API_KEY`, sent as `x-api-key`. Create a key in the dashboard under
Settings > API keys. `Clowder.credentials({ url, apiKey })` takes them
directly.
