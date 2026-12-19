# @distilled.cloud/braintrust

Effect-native SDK for the [Braintrust](https://www.braintrust.dev) API, generated from Braintrust's
[OpenAPI description](https://github.com/braintrustdata/braintrust-openapi/blob/main/openapi/spec.json).

## Installation

```bash
npm install @distilled.cloud/braintrust effect
```

## Quick start

```ts
import { Effect, Layer, Redacted } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Braintrust from "@distilled.cloud/braintrust";
import * as EnvVars from "@distilled.cloud/braintrust/env_vars";
import * as ProjectScores from "@distilled.cloud/braintrust/project_scores";
import * as Projects from "@distilled.cloud/braintrust/projects";

const program = Effect.gen(function* () {
  // createProject returns an existing project of the same name, so a fixed
  // name would delete that project below.
  const project = yield* Projects.createProject({ name: `distilled-example-${crypto.randomUUID()}` });

  const score = yield* ProjectScores.createProjectScore({
    project_id: project.id,
    name: "accuracy",
    score_type: "slider",
  });

  const envVar = yield* EnvVars.createEnvVar({
    object_type: "project",
    object_id: project.id,
    name: "OPENAI_BASE_URL",
    value: Redacted.make("https://example.com/v1"),
  });

  const found = yield* Projects.getProjectByProjectId({ project_id: project.id });
  // Deleting a project leaves its env vars behind.
  yield* EnvVars.deleteEnvVar({ env_var_id: envVar.id });
  yield* Projects.deleteProject({ project_id: project.id });

  // A deleted (or never created) object fails with ResourceInaccessible.
  const gone = yield* Projects.getProjectByProjectId({ project_id: project.id }).pipe(
    Effect.as(false),
    Effect.catchTag("ResourceInaccessible", () => Effect.succeed(true)),
  );

  return { project: found.name, score: score.name, gone };
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Braintrust.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

There is one module per tag of the API reference (`projects`, `experiments`, `datasets`,
`prompts`, `functions`, `env_vars`, `project_scores`, …), imported from
`@distilled.cloud/braintrust/<tag>`. Operations keep the spec's names: `getProject` lists projects,
`getProjectByProjectId` reads one, and `put*` creates or replaces.

The list operations page by keyset (`starting_after` is the last object's `id`), and the POST
event fetches (`createDatasetFetch`, `createExperimentFetch`, `createProjectLogFetch`) page by
cursor, so `.pages()` and `.items()` stream every page:

```ts
import * as Stream from "effect/Stream";

const projects = yield* Projects.getProject.items({ limit: 100 }).pipe(Stream.runCollect);
```

They page forward only. To read the page before an id, call the list once with `ending_before`.
`getCustomColumn`, `getEnvVar`, `listEnvironments` and `listEnvironmentObjects` take no
`starting_after` and answer in one response, so they have no `.items()`. `getApiKey` and
`getServiceToken` ignore theirs, so `.items()` makes one request.

Secrets are `Redacted`: AI secret and env var values on the way in, and env var and AI secret
previews, the one-time service token key, the temporary proxy credential, ingest key URLs (which
carry the key) and a websocket agent's `credentials_secret` on the way out.

## Streaming

`createFunctionInvoke` (`@distilled.cloud/braintrust/functions`) and `evalLaunch`
(`@distilled.cloud/braintrust/evals`) answer with server-sent events when the request sets
`stream: true`. Only `.stream(input)` sets it, and emits each event as `{ event, data }`; an
`error` event fails the stream with `UnknownBraintrustError`. The plain call's input has no
`stream`, so it returns the unstreamed result: an invoke's output, an eval's summary.

## Auth

`BRAINTRUST_API_KEY` as `Authorization: Bearer`. `BRAINTRUST_API_URL` (or `BRAINTRUST_API_BASE_URL`)
points it at another API origin, such as `https://api-eu.braintrust.dev` for EU Cloud or a
self-hosted data plane, and defaults to `https://api.braintrust.dev`. To pass a key directly, use
`Braintrust.fromApiKey({ apiKey: Redacted.make(key), apiBaseUrl })` (`apiBaseUrl` is optional).

## Not supported

- **Proxy bodies are untyped.** The proxy operations forward an OpenAI-shaped request as `body`
  (`proxyChatCompletions({ body: { model, messages } })`), and read the response as `unknown`.
- **`deleteServiceToken`** (`DELETE /v1/service_token`). The hosted API answers 404. Use
  `deleteServiceTokenByServiceTokenId`.
- **`proxyCredentials`.** The hosted API answers 405.

## Errors

For a missing id, Braintrust almost always answers 400 or 403 instead of 404. The body is JSON
`{ Code, Message }` or plain text, depending on the resource and method, with a message such as
"Missing read access to project id …, or the project does not exist". Every operation types these
answers as `ResourceInaccessible`, including `createFunctionInvoke`'s 404 for a missing function and
the environment assignment routes' "No association found" and "Environment … not found". The same
message comes back when the caller lacks access, so the class covers both. Feedback operations
succeed for a missing row id.

Other errors any operation can return: `PaymentRequired` (402, or a 403 that names a billing or plan
limit), `DataPlaneRedirectError` (421, the organization is on another data plane),
`AIProviderNotConfigured` (404, no AI provider for the model) and
`ServiceTokenRequiresServiceToken`. None of them is retried. Everything else fails with the statuses
the spec declares (`BadRequest`, `Forbidden`), then the shared HTTP status classes, then
`UnknownBraintrustError`.
