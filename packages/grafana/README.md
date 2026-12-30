# @distilled.cloud/grafana

Effect-native SDK for [grafana](https://www.npmjs.com/package/@distilled.cloud/grafana).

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

Every call takes the `namespace` it goes to: `default` for organization 1, `org-<id>` for another organization, `stacks-<stack id>` on Grafana Cloud.

```ts
import * as Folder from "@distilled.cloud/grafana/folder";

const folder = yield* Folder.createFolder({
  namespace: "default",
  metadata: { name: "team-a" },
  spec: { title: "Team A" },
});

yield* Folder.replaceFolder({
  namespace: "default",
  name: "team-a",
  metadata: { name: "team-a", resourceVersion: folder.metadata.resourceVersion },
  spec: { title: "Team A (EU)" },
});
```

An `update*` operation takes its patch type as `contentType`. For a merge patch, set the fields to change; `null` removes one. A JSON patch goes in `patch`:

```ts
yield* Folder.updateFolder({
  namespace: "default",
  name: "team-a",
  contentType: "application/merge-patch+json",
  spec: { description: null },
});
```

`createPreferences` always answers 403. Use `replacePreferences`, which creates the preferences if there are none.

### Alpha and beta groups

Grafana marks an `/apis` group version alpha (`v0alpha1`) or beta (`v1beta1`) while it may still change. Those modules are under `unstable/`, named the same way, such as `@distilled.cloud/grafana/unstable/alerting_rules_v1beta1` (`rules.alerting.grafana.app/v1beta1`) and `@distilled.cloud/grafana/unstable/dashboard_v2beta1`.

The search and trash operations of the stable groups are under `unstable/` too, because they take and return the alpha `search.grafana.app/v0alpha1` types. For example, `@distilled.cloud/grafana/unstable/folder` has `searchFolders`. A search needs `apiVersion: "search.grafana.app/v0alpha1"` and `kind: "SearchQuery"`.

## Auth

`CredentialsFromEnv` reads `GRAFANA_TOKEN`, a service account token sent as `Authorization: Bearer`. Without one (a blank token counts as unset) it reads `GRAFANA_USER` and `GRAFANA_PASSWORD`, sent as HTTP Basic. Optional: `GRAFANA_URL` (default `http://localhost:3000`) and `GRAFANA_ORG_ID`, a positive whole number. The layer checks them when it is built, and fails with `ConfigError` for a malformed value.

Grafana Cloud takes service account tokens only. User names and passwords are for self-hosted Grafana.

A new self-hosted Grafana has no service account yet. Create the first one as the admin user:

```ts
import { Effect, Layer, Redacted } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Grafana from "@distilled.cloud/grafana";

const Admin = Grafana.fromBasicAuth({
  username: "admin",
  password: Redacted.make("admin"),
});

Grafana.createServiceAccount({ name: "deploy", role: "Admin" }).pipe(
  Effect.provide(Layer.mergeAll(FetchHttpClient.layer, Admin)),
  Effect.runPromise,
);
```

For a `Credentials` layer of your own, `configFromApiKey` and `configFromBasicAuth` return a checked `Config`, and `check` checks one you build yourself. Run them first and provide the result, `Effect.provideService(Grafana.Credentials, Effect.succeed(config))`: providing the effect itself would fail every call with `ConfigError`.
