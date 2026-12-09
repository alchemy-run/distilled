# @distilled.cloud/grafana-cloud

Effect-native Grafana Cloud SDK for the grafana.com API (stacks, access policies, tokens, orgs, instances, plugins, stack regions, billed usage), generated from https://grafana.com/api/openapi.json.

This package covers the Grafana Cloud control plane at `https://grafana.com/api`. The HTTP API of a Grafana instance itself is `@distilled.cloud/grafana`.

## Installation

```bash
npm install @distilled.cloud/grafana-cloud effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as GrafanaCloud from "@distilled.cloud/grafana-cloud";

const program = Effect.gen(function* () {
  const page = yield* GrafanaCloud.listStacks({ org: "my-org", page: 1, pageSize: 10 });
  const first = page.items?.[0];
  if (!first) return null;
  return yield* GrafanaCloud.getStack({ idOrSlug: first.slug });
});

const Live = Layer.mergeAll(FetchHttpClient.layer, GrafanaCloud.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

- `GRAFANA_CLOUD_ACCESS_POLICY_TOKEN` (required) — a Grafana Cloud access policy token, sent as `Authorization: Bearer`. Give its access policy the scopes your calls need (for example `stacks:read`).
- `GRAFANA_CLOUD_API_URL` (optional) — the grafana.com origin, default `https://grafana.com`. The SDK adds `/api`.

These are the names Grafana's Terraform provider reads, so one environment serves both.

Both are read and checked when the layer is built; a missing token fails the layer with `ConfigError`. To pass the token yourself:

```ts
import { Redacted } from "effect";
import * as GrafanaCloud from "@distilled.cloud/grafana-cloud";

const Creds = GrafanaCloud.credentials({ token: Redacted.make(process.env.MY_TOKEN ?? "") });
```

## Pagination

`listStacks` and `listInstances` page by number; `listAccessPolicies` and `listTokens` follow `metadata.pagination.pageCursor`. Each has `.pages(...)` and `.items(...)`:

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as GrafanaCloud from "@distilled.cloud/grafana-cloud";

const policies = GrafanaCloud.listAccessPolicies
  .items({ region: "us" })
  .pipe(
    Stream.runCollect,
    Effect.provide(Layer.mergeAll(FetchHttpClient.layer, GrafanaCloud.CredentialsFromEnv)),
  );
```
