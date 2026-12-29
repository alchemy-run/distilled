# @distilled.cloud/seqera

Effect-native [Seqera Platform](https://seqera.io/platform) SDK, generated from
Seqera's [OpenAPI document](https://cloud.seqera.io/openapi/seqera-api-latest.yml).

Each tag of the document is its own module, imported from its subpath:
`@distilled.cloud/seqera/workflows`, `@distilled.cloud/seqera/compute_envs`,
`@distilled.cloud/seqera/data_links` and so on.

## Installation

```bash
npm install @distilled.cloud/seqera effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Seqera from "@distilled.cloud/seqera";
import * as ComputeEnvs from "@distilled.cloud/seqera/compute_envs";

const workspaceId = 123456789;

const program = Effect.gen(function* () {
  const { computeEnvs } = yield* ComputeEnvs.listComputeEnvs({
    workspaceId,
    status: "AVAILABLE",
  });
  const computeEnvId = computeEnvs?.[0]?.id;
  if (!computeEnvId) return undefined;
  const { computeEnv } = yield* ComputeEnvs.describeComputeEnv({ computeEnvId, workspaceId });
  return { name: computeEnv?.name, workDir: computeEnv?.config?.workDir };
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Seqera.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

- `TOWER_ACCESS_TOKEN` (required): a personal or service account access token,
  sent as `Authorization: Bearer <token>`.
- `TOWER_API_ENDPOINT` (optional): the API endpoint, default
  `https://api.cloud.seqera.io`. An Enterprise installation serves it under
  `/api`: `https://seqera.example.com/api`.

These are the variables the [`tw` CLI](https://github.com/seqeralabs/tower-cli)
reads. Or build the layer yourself with
`Seqera.fromAccessToken({ accessToken: Redacted.make(token), apiBaseUrl })`.

## Workspaces

Most operations take an optional `workspaceId`. Without it a call reads or
writes the user's personal workspace.

## Pagination

Lists that take `max` and `offset`, or a page token, have `.pages(input)` and
`.items(input)` streams:

```ts
import * as Stream from "effect/Stream";
import * as Workflows from "@distilled.cloud/seqera/workflows";

const failed = Workflows.listWorkflows
  .items({ workspaceId, search: "status:failed", max: 100 })
  .pipe(Stream.take(500), Stream.runCollect);
```

## Errors

A failure's `{ message }` is the error's `message`. Each operation's documented
statuses are typed classes (`BadRequest`, `Forbidden`, `NotFound`,
`Conflict`); anything else is core's status class or `UnknownSeqeraError`.

## Notes

- Operations the document marks `deprecated` are not generated.
- Compute environment configs and credentials keys are unions on
  `discriminator` (`"aws-batch"`, `"github"`, ...).
