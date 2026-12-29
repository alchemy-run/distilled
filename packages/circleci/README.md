# @distilled.cloud/circleci

Effect-native CircleCI SDK, generated from CircleCI's API v3 description, https://circleci.com/fullopenapi.json.

## Installation

```bash
npm install @distilled.cloud/circleci effect
```

## Quick start

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as CircleCI from "@distilled.cloud/circleci";

// The stdout of the first failed step in a project's latest run.
const program = Effect.gen(function* () {
  const { data: projects } = yield* CircleCI.listProjects({ filter_slug_: "gh/my-org/my-repo" });
  const { data: runs } = yield* CircleCI.listRuns({
    filter_project_id_: projects[0]!.id,
    page_limit_: 1,
  });
  const { data: workflows } = yield* CircleCI.listWorkflows({ filter_run_id_: runs[0]!.id });
  const { data: jobs } = yield* CircleCI.listJobs({ filter_workflow_id_: workflows[0]!.id });
  const failed = jobs.find((job) => job.attributes.outcome === "failed");
  if (!failed) return "no failed job";

  const { data: job } = yield* CircleCI.getJob({ id: failed.id });
  const step = job.attributes.parallel_executions?.[0]?.steps.find((s) => s.outcome === "failed");
  if (!step) return "no failed step";

  const log = yield* CircleCI.getJobStdout({ id: failed.id, filter_step_num_: step.num });
  return new TextDecoder().decode(yield* Stream.mkUint8Array(log.body));
});

const Live = Layer.mergeAll(FetchHttpClient.layer, CircleCI.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

- `CIRCLECI_TOKEN` (required): a CircleCI personal or project API token, sent as `Authorization: Bearer`. The v3 API rejects a token in the query string.
- `CIRCLECI_API_BASE_URL` (optional): overrides the default `https://circleci.com` origin. Every route already carries `/api/v3`.

Use `CircleCI.fromToken({ token: Redacted.make("...") })` to pass the token in code.

## Notes

- Paging: the 38 GET list operations take `page_cursor_` and `page_limit_` and have `.pages()` and `.items()`, which follow `page.next` until it is `null`. The 8 POST search and analysis operations (`searchRuns`, `queryAnalysisCharges`, ...) take their cursor in the `page` body object, so you page them yourself.
- Logs and JSON Lines: `getJobStdout`, `getJobStderr`, `getJobStdoutCondensed`, `getJobTests` and `getOrbVersionSource` return the raw body as a `BinaryStream` (`res.body`) with `res.contentType`. Collect it with `Stream.mkUint8Array(res.body)`. `getSidecarCommandOutput` returns its Server-Sent Events stream the same way.
- Experimental operations: CircleCI marks 30 operations EXPERIMENTAL ("may change without notice"). They live in `@distilled.cloud/circleci/unstable/circleci` (for example `getJobTestAtoms`, `listTestFlakes`, `queryAnalysisCharges`).
- CircleCI Server (self-hosted) serves only API v2, which this package does not cover.
