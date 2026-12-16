# @distilled.cloud/gitlab

Effect-native GitLab REST API SDK, generated from GitLab's
[OpenAPI 3 description](https://docs.gitlab.com/api/openapi/)
(`doc/api/openapi/openapi_v3.yaml` in
[gitlab-org/gitlab](https://gitlab.com/gitlab-org/gitlab)). It works with
GitLab.com and with self-managed and Dedicated instances.

## Installation

```bash
npm install @distilled.cloud/gitlab effect
```

## Quick start

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as GitLab from "@distilled.cloud/gitlab";
import * as Projects from "@distilled.cloud/gitlab/projects";
import * as MergeRequests from "@distilled.cloud/gitlab/merge_requests";

const program = Effect.gen(function* () {
  const project = yield* Projects.getProject({ id: "gitlab-org/cli" });
  console.log(project.path_with_namespace, project.default_branch);

  // Follows the `Link` header from page to page.
  const merged = yield* MergeRequests.getProjectMergeRequests
    .items({ id: "gitlab-org/cli", state: "merged", per_page: 20 })
    .pipe(Stream.take(5), Stream.runCollect);
  for (const mr of merged) console.log(`!${mr.iid} ${mr.title}`);
});

const Live = Layer.mergeAll(FetchHttpClient.layer, GitLab.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

Each tag of GitLab's API reference is its own module, imported from its
subpath: `@distilled.cloud/gitlab/projects`, `/merge_requests`, `/pipelines`,
`/issues`, `/repositories`, `/users`, and so on. Operation names come from
the route (`GET /projects/{id}/merge_requests` → `getProjectMergeRequests`).

## Auth

`GITLAB_TOKEN` is sent as `Authorization: Bearer`: a personal, project or
group access token, or an OAuth 2.0 access token. `GITLAB_BASE_URL` points at
a self-managed instance (`https://gitlab.example.com`); it defaults to
`https://gitlab.com`.

```ts
import * as Redacted from "effect/Redacted";

GitLab.credentials({
  token: Redacted.make(process.env.GITLAB_TOKEN!),
  baseUrl: "https://gitlab.example.com",
});

// Public projects, files, issues and merge requests need no token.
GitLab.anonymous();
```

## Errors

A failed call fails with core's status classes (`NotFound`, `Forbidden`,
`Unauthorized`, `Conflict`, `UnprocessableEntity`, `TooManyRequests`, ...),
with GitLab's `message` as the error message. A validation failure such as
`{ "message": { "name": ["has already been taken"] } }` reads
`name has already been taken`.
