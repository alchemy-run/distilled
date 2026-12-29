# @distilled.cloud/multica

Effect-native [Multica](https://multica.ai) SDK, generated from Multica's official TypeScript API
client ([`packages/core/api/client.ts`](https://github.com/multica-ai/multica/blob/main/packages/core/api/client.ts)
in multica-ai/multica). Multica publishes an OpenAPI document only for its Plugin API; its main
REST API is described by the typed client its own apps use, which `scripts/client-to-openapi.ts`
reads.

It covers the whole client: agents and their skills, environment and MCP servers, skills,
projects and project resources, squads, labels, runtimes and runtime profiles, issues, comments,
chat, inbox, autopilots, docs and workspace settings.

## Installation

```bash
npm install @distilled.cloud/multica effect
```

## Quick start

Create an agent on a runtime the workspace already has, and give it a skill:

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Multica from "@distilled.cloud/multica";

const program = Effect.gen(function* () {
  const runtimes = yield* Multica.listRuntimes({});
  const runtime = runtimes.find((r) => r.provider === "claude" && r.status === "online");
  if (runtime === undefined) return yield* Effect.fail("no online Claude runtime");

  const skill = yield* Multica.createSkill({
    name: "triage",
    description: "Label new issues and assign them to a project.",
    content: "When an issue arrives, add the matching labels and set its project.",
  });

  const agent = yield* Multica.createAgent({
    name: "Triage",
    runtime_id: runtime.id,
    instructions: "Triage every new issue in this workspace.",
  });
  yield* Multica.setAgentSkills({ agentId: agent.id, skill_ids: [skill.id] });
  return agent;
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Multica.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`MULTICA_TOKEN`, a personal access token (`mul_...`, Settings → API Token), sent as
`Authorization: Bearer`. Optional:

- `MULTICA_SERVER_URL`: a self-hosted server's API origin (default `https://api.multica.ai`).
- `MULTICA_WORKSPACE_ID`: the workspace calls act on, sent as `X-Workspace-ID`. Every operation
  also takes an optional `xWorkspaceID`, which wins for that call.

Or build the layer yourself:

```ts
import * as Redacted from "effect/Redacted";

Multica.credentials({
  token: Redacted.make(process.env.MULTICA_TOKEN!),
  apiBaseUrl: "https://multica.example.com",
  workspaceId: "6f1c…",
});
```

## Not covered

Client methods that are not one JSON request have no operation: file and attachment downloads,
`FormData` uploads (skill archives, files), methods that read response headers (the agent
task page cursor), and methods whose HTTP method depends on an argument. `pnpm --filter @distilled.cloud/multica
run convert` lists each one.
