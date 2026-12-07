# @distilled.cloud/depot

Effect-native SDK for Depot, generated from the [Depot API definitions](https://buf.build/depot/api) and [Depot CLI protobuf files](https://github.com/depot/cli/tree/main/proto/depot).

```sh
npm install @distilled.cloud/depot effect
```

Set `DEPOT_TOKEN` to an organization token for project management. Each service is available at its own subpath.

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { CredentialsFromEnv } from "@distilled.cloud/depot";
import { getProject } from "@distilled.cloud/depot/projects";

getProject({ projectId: "your-depot-project-id" }).pipe(
  Effect.provide(Layer.mergeAll(CredentialsFromEnv, FetchHttpClient.layer)),
  Effect.runPromise,
);
```

## Regenerating the SDK

Run `pnpm specs:local depot` at the Distilled repository root to fetch the
public API descriptions into the local mirror. To reproduce the versions in
`sources.json`, run the following from the Depot SDK directory after that step.

```sh
node specs/.local/.meta/fetch-specs.ts specs/.local/specs sources.json
DISTILLED_SPECS_LOCAL=1 pnpm generate
```
