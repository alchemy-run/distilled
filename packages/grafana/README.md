# @distilled.cloud/grafana

Effect-native SDK for [grafana](https://www.npmjs.com/package/@distilled.cloud/grafana).

The package covers three APIs:

| Import | API |
| --- | --- |
| `@distilled.cloud/grafana/legacy` | A Grafana server's legacy `/api` routes: data sources, service accounts, users, annotations |
| `@distilled.cloud/grafana/folder`, `/dashboard_v2`, … | A Grafana server's versioned `/apis` groups, one module per group: folders, dashboards, playlists, preferences |
| `@distilled.cloud/grafana/cloud` | Your grafana.com account: stacks, access policies, tokens, org members, billed usage |

The first two talk to one Grafana server, self-hosted or a Grafana Cloud stack, and share the credentials in `@distilled.cloud/grafana`. The grafana.com API has its own address and token.

## Installation

```bash
npm install @distilled.cloud/grafana effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Grafana from "@distilled.cloud/grafana";
import * as Legacy from "@distilled.cloud/grafana/legacy";

const program = Effect.gen(function* () {
  const result = yield* Legacy.getDataSources({});
  return result;
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Grafana.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## The legacy `/api`

`@distilled.cloud/grafana/legacy` holds Grafana's legacy `/api` routes. Grafana is moving them to versioned `/apis` groups (below), but data sources, service accounts and their tokens, users, annotations, correlations, public dashboards and the Prometheus rule import are only in `/api` today.

## Folders, dashboards, playlists and preferences

Grafana has moved these from `/api` to versioned `/apis` groups. Each stable group version is its own module, named after the group when it has one stable version:

| Module | Group |
| --- | --- |
| `@distilled.cloud/grafana/folder` | `folder.grafana.app/v1` |
| `@distilled.cloud/grafana/dashboard_v1` | `dashboard.grafana.app/v1` |
| `@distilled.cloud/grafana/dashboard_v2` | `dashboard.grafana.app/v2` |
| `@distilled.cloud/grafana/playlist` | `playlist.grafana.app/v1` |
| `@distilled.cloud/grafana/preferences` | `preferences.grafana.app/v1` |

```ts
import * as Folder from "@distilled.cloud/grafana/folder";

const folder = yield* Folder.createFolder({
  metadata: { name: "team-a" },
  spec: { title: "Team A" },
});

yield* Folder.replaceFolder({
  name: "team-a",
  metadata: { name: "team-a", resourceVersion: folder.metadata.resourceVersion },
  spec: { title: "Team A (EU)" },
});
```

### Namespaces

These calls go to a namespace: `default` for organization 1, `org-<id>` for another organization, `stacks-<stack id>` on Grafana Cloud. Set it with the credentials, or leave it out:

```ts
Grafana.fromApiKey({ apiKey, apiBaseUrl, namespace: "stacks-12345" });
```

Without `namespace` (or `GRAFANA_NAMESPACE`, for `CredentialsFromEnv`), the first call that needs one asks Grafana which namespace the credentials act on (`GET /apis/iam.grafana.app/v0alpha1/whoami`), so the same code works on a self-hosted Grafana and on Grafana Cloud. If Grafana doesn't answer one, the call fails with `NamespaceLookupFailed`. The endpoint is alpha; set the namespace to skip it.

To send some calls to another namespace:

```ts
// Every call in the scope:
program.pipe(Effect.provide(Grafana.Namespace.of("org-2")));
// One call:
Folder.getFolder({ name: "team-a", namespace: "org-2" });
```

A call's own `namespace` wins. Otherwise the layer provided closest to the call does, so put `Namespace.of` inside the credentials layer. `Grafana.Namespace.current` gives the namespace a call without one goes to.

The answer is kept per credentials layer. A layer created per request (`Grafana.fromApiKey({ apiKey: env.GRAFANA_TOKEN })` inside a Worker's `fetch`) asks on every request, so set `namespace` there. A later switch of a user's current organization is not seen.

### Updates

An `update*` operation takes its patch type as `contentType`. For a merge patch, set the fields to change; `null` removes one. A JSON patch goes in `patch`:

```ts
yield* Folder.updateFolder({
  name: "team-a",
  contentType: "application/merge-patch+json",
  spec: { description: null },
});
```

`createPreferences` always answers 403. Use `replacePreferences`, which creates the preferences if there are none.

### Alpha and beta groups

Grafana marks an `/apis` group version alpha (`v0alpha1`) or beta (`v1beta1`) while it may still change. Those modules are under `unstable/`, named the same way, such as `@distilled.cloud/grafana/unstable/alerting_rules_v1beta1` (`rules.alerting.grafana.app/v1beta1`) and `@distilled.cloud/grafana/unstable/dashboard_v2beta1`.

The search and trash operations of the stable groups are under `unstable/` too, because they take and return the alpha `search.grafana.app/v0alpha1` types. For example, `@distilled.cloud/grafana/unstable/folder` has `searchFolders`. A search needs `apiVersion: "search.grafana.app/v0alpha1"` and `kind: "SearchQuery"`.

## Auth for a Grafana server

The legacy and `/apis` modules use the same `Credentials`.

`CredentialsFromEnv` reads `GRAFANA_TOKEN`, a service account token sent as `Authorization: Bearer`. Without one (a blank token counts as unset) it reads `GRAFANA_USER` and `GRAFANA_PASSWORD`, sent as HTTP Basic. Optional: `GRAFANA_URL` (default `http://localhost:3000`), `GRAFANA_ORG_ID`, a positive whole number, and `GRAFANA_NAMESPACE` (see [Namespaces](#namespaces)). The layer checks them when it is built, and fails with `ConfigError` for a malformed value.

A Grafana Cloud stack takes service account tokens only. User names and passwords are for self-hosted Grafana.

A new self-hosted Grafana has no service account yet. Create the first one as the admin user:

```ts
import { Effect, Layer, Redacted } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Grafana from "@distilled.cloud/grafana";
import * as Legacy from "@distilled.cloud/grafana/legacy";

const Admin = Grafana.fromBasicAuth({
  username: "admin",
  password: Redacted.make("admin"),
});

Legacy.createServiceAccount({ name: "deploy", role: "Admin" }).pipe(
  Effect.provide(Layer.mergeAll(FetchHttpClient.layer, Admin)),
  Effect.runPromise,
);
```

For a `Credentials` layer of your own, `configFromApiKey` and `configFromBasicAuth` return a checked `Config`, and `check` checks one you build yourself. Run them first and provide the result, `Effect.provideService(Grafana.Credentials, Effect.succeed(config))`: providing the effect itself would fail every call with `ConfigError`.

## Grafana Cloud

`@distilled.cloud/grafana/cloud` is the grafana.com API, which manages your account and its stacks. It is generated from https://grafana.com/api/openapi.json. It has its own credentials, errors and retry policy.

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as GrafanaCloud from "@distilled.cloud/grafana/cloud";

const program = Effect.gen(function* () {
  const page = yield* GrafanaCloud.listStacks({ org: "my-org", page: 1, pageSize: 10 });
  const first = page.items?.[0];
  if (!first) return null;
  return yield* GrafanaCloud.getStack({ idOrSlug: first.slug });
});

const Live = Layer.mergeAll(FetchHttpClient.layer, GrafanaCloud.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

### Grafana Cloud auth

- `GRAFANA_CLOUD_ACCESS_POLICY_TOKEN` (required) — a Grafana Cloud access policy token, sent as `Authorization: Bearer`. Give its access policy the scopes your calls need (for example `stacks:read`).
- `GRAFANA_CLOUD_API_URL` (optional) — the grafana.com origin, default `https://grafana.com`. The SDK adds `/api`.

These are the names Grafana's Terraform provider reads, so one environment serves both.

Both are read and checked when the layer is built; a missing token fails the layer with `ConfigError`. To pass the token yourself:

```ts
import { Redacted } from "effect";
import * as GrafanaCloud from "@distilled.cloud/grafana/cloud";

const Creds = GrafanaCloud.credentials({ token: Redacted.make(process.env.MY_TOKEN ?? "") });
```

### Grafana Cloud pagination

`listStacks` and `listInstances` page by number; `listAccessPolicies` and `listTokens` follow `metadata.pagination.pageCursor`. Each has `.pages(...)` and `.items(...)`:

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as GrafanaCloud from "@distilled.cloud/grafana/cloud";

const policies = GrafanaCloud.listAccessPolicies
  .items({ region: "us" })
  .pipe(
    Stream.runCollect,
    Effect.provide(Layer.mergeAll(FetchHttpClient.layer, GrafanaCloud.CredentialsFromEnv)),
  );
```
