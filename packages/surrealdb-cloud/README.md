# @distilled.cloud/surrealdb-cloud

Effect-native SurrealDB Cloud SDK, generated from the OpenAPI document SurrealDB serves at [`https://api.surrealdb.com/openapi/public.yaml`](https://api.surrealdb.com/openapi/public.yaml).

It manages what SurrealDB Cloud hosts: organizations, clusters (SurrealDB Earth) and dedicated instances. To query a database, use [`@distilled.cloud/surrealdb`](https://www.npmjs.com/package/@distilled.cloud/surrealdb).

## Installation

```bash
npm install @distilled.cloud/surrealdb-cloud effect
```

## Quick start

Find a ready Earth cluster and mint a token for its database. Every call here is a read, so a personal access token is enough.

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as SurrealdbCloud from "@distilled.cloud/surrealdb-cloud";

const program = Effect.gen(function* () {
  const [organization] = yield* SurrealdbCloud.listOrganizations({});
  if (organization === undefined) return undefined;
  const orgID = organization.id;

  const clusters = yield* SurrealdbCloud.listClusters.items({ orgID }).pipe(Stream.runCollect);
  const ready = clusters.find(({ state }) => state === "ready");
  if (ready === undefined) return undefined;

  const cluster = yield* SurrealdbCloud.getCluster({ orgID, clusterID: ready.id });
  // `token` is a Redacted<string>. It opens the database as Owner for ten minutes.
  const { token } = yield* SurrealdbCloud.getClusterAuth({ orgID, clusterID: ready.id });
  return { endpoint: `wss://${cluster.hostname}/rpc`, token };
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  SurrealdbCloud.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise).then(console.log);
```

## Create, wait, delete

Creates, changes and deletes are asynchronous: they answer with the resource in a state such as `creating`, and a read shows it settle. A cluster's delete is done when `getCluster` fails with `NotFound`. An instance's is done when `getInstance` answers `state: "deleted"`: it keeps answering that for a deleted instance, while `listInstances` leaves it out. These calls write, so they need a login (see [Auth](#auth)).

```ts
import { Effect, Schedule } from "effect";
import * as SurrealdbCloud from "@distilled.cloud/surrealdb-cloud";

class ClusterFailed {
  readonly _tag = "ClusterFailed";
}

const lifecycle = (orgID: string) =>
  Effect.gen(function* () {
    const { items: products } = yield* SurrealdbCloud.listProducts({ orgID });
    const earth = products.find(({ components }) =>
      components.some(({ type }) => type === "cloudflare_surrealdb"),
    );
    if (earth === undefined) return;

    const { id: clusterID } = yield* SurrealdbCloud.createCluster({
      orgID,
      product_id: earth.id,
      region: "cloudflare-eu",
      name: "distilled-example",
      cloudflare: {
        location_hint: "weur",
        capabilities: {
          allow_scripting: false,
          allow_guests: false,
          allowed_experimental: [],
          denied_experimental: [],
          allowed_arbitrary_query: [],
          denied_arbitrary_query: [],
          allowed_rpc_methods: ["*"],
          denied_rpc_methods: [],
          allowed_http_endpoints: ["*"],
          denied_http_endpoints: [],
          allowed_networks: [],
          denied_networks: [],
          allowed_functions: ["*"],
          denied_functions: [],
        },
        network: { allow: ["203.0.113.0/24"] },
      },
    });

    yield* SurrealdbCloud.getCluster({ orgID, clusterID }).pipe(
      Effect.flatMap((cluster) =>
        cluster.state === "failed" ? Effect.fail(new ClusterFailed()) : Effect.succeed(cluster),
      ),
      Effect.repeat({
        until: ({ state }) => state === "ready",
        schedule: Schedule.spaced("2 seconds"),
      }),
      Effect.timeout("5 minutes"),
    );

    yield* SurrealdbCloud.deleteCluster({ orgID, clusterID });
    yield* SurrealdbCloud.getCluster({ orgID, clusterID }).pipe(
      Effect.repeat({ schedule: Schedule.spaced("2 seconds") }),
      Effect.catchTag("NotFound", () => Effect.void),
      Effect.timeout("5 minutes"),
    );
  });
```

Lifecycle states are typed literals. SurrealDB adds states over time, and one the SDK does not know comes back as it was sent, so treat it as "keep waiting".

## Auth

Two kinds of token work, and they differ in what they can write. The variables are the ones the `surreal cloud` CLI reads.

| | Personal access token | Login session |
| --- | --- | --- |
| Token | `sdbp_...`, made in the [account portal](https://account.surrealdb.com/tokens) | OAuth access token of a signed-in user, and a Cloud session token |
| Reads | Yes, within its scopes | Yes, within the user's role |
| Writes | **No.** Every Cloud call that is not a `GET` answers `403` (`Forbidden`), whatever scopes the token has | Yes, within the user's role |
| Environment | `SURREAL_CLOUD_TOKEN` | `SURREAL_CLOUD_TOKEN` and `SURREAL_CLOUD_SESSION_TOKEN` |
| Layer | `fromPersonalAccessToken` | `fromAccessToken`, `fromSession` |

The read-only limit is SurrealDB's, described in [its CLI reference](https://surrealdb.com/docs/reference/cli/cloud/authentication#what-a-personal-access-token-cannot-do). SurrealDB has no unattended credential that can write today.

The token is sent as `Authorization: Bearer`, and the session as `X-Cloud-Token`. A login's access token without a session is refused with a `401` ("Missing X-Cloud-Token header"). A session lives about an hour. `fromAccessToken` mints one with `signIn` on the first call and renews it before it expires; `fromSession` and the environment variables use the one you give them until it runs out.

```ts
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import * as SurrealdbCloud from "@distilled.cloud/surrealdb-cloud";

const ReadOnly = SurrealdbCloud.fromPersonalAccessToken({
  token: Redacted.make("sdbp_..."),
});

const CanWrite = SurrealdbCloud.fromAccessToken({
  // Runs once per sign-in: return a current access token, refreshed if need be.
  accessToken: Effect.succeed(Redacted.make("eyJ...")),
});
```

Optional: `SURREAL_CLOUD_API`, the API origin (default `https://api.surrealdb.com`). A missing or blank token, or an origin with a path, fails the layer with `ConfigError` when it is built. A sign-in that fails fails the call with `TokenRequestFailed`.

## Errors

Every operation can fail with core's status classes, so `NotFound` (404) and `Forbidden` (403) are always told apart, also where SurrealDB documents neither. Where it documents what a status means, the operation has its own class:

| Error | Operations | Meaning |
| --- | --- | --- |
| `InvalidClusterState` (400) | `deleteCluster`, `resizeClusterResource`, `updateClusterCloudflare`, `getClusterAuth` | the cluster is `creating`, `updating` or `deleting`; wait for it to settle |
| `ClusterAlreadyExists` (400) | `createCluster`, `renameCluster` | the organization has a cluster with this name |
| `ClusterDisabled` (409) \* | every change to a cluster, `getClusterAuth` | SurrealDB stopped the cluster; `disabled_cause` says why |
| `EarthFreeLimitReached` (409) \* | `createCluster` | 100 Earth clusters, or this month's allowance, on Earth Free |
| `InvalidInstanceState` (409) | `deleteInstance`, `pauseInstance`, `resumeInstance`, `getInstanceAuth` and the instance updates | the instance is busy, paused or deleted, or already in the state asked for |
| `InvalidComputeUnits` (409) | `updateInstanceComputeUnits` | the instance type does not take this number |
| `StorageCoolingOff` (400) | `updateInstanceStorageSize` | storage changes once every few hours |
| `PrivateLinkNotEnabled` (403) | `createInstance`, `updateInstanceAccessType` | the organization has no PrivateLink; not a missing permission |
| `OrganizationNotReady` (412) \* | `createInstance` | the organization cannot deploy this instance yet |
| `BackupInProgress` (429) \* | `triggerOnDemandBackup` | a backup is already queued; not a rate limit |

\* From SurrealDB's documentation; not yet seen from the live API.

To ask whether something still exists, read the resource itself: `getCluster`, `getInstance` and `getOrganization` answer `NotFound` for an id that does not exist, and `getInstance` a `deleted` state for an instance that did. Other routes do not say so. `deleteInstance`, `pauseInstance` and the instance updates answer `Forbidden` for a deleted instance, `getInstanceStatus` `Forbidden` for a missing one, `getInstanceUsage`, `getInstanceMetrics` and `getInstanceLogs` a `500`, and the lists under an organization that does not exist `Forbidden`.

A status with no class is an `UnknownSurrealdbCloudError` with the status, the code and the body.

The default policy retries a `429` and a `5xx`. The API takes no idempotency key, so `createCluster`, `createInstance`, `createOrganization`, `createOrganizationInvitation` and `triggerOnDemandBackup` are sent once. After a `5xx` from one of them, list what exists before you call it again. A policy you install with `SurrealdbCloud.Retry` replaces that rule, so do not put one around a create.

## Instances

Two operations read a dedicated instance, and neither replaces the other. `getInstance` takes the instance's id alone and answers the shape `listInstances` and every instance update answer, with the capabilities, the versions it can move to and the storage cool-off. `getOrganizationInstance` adds the storage backend, the backup frequency and the timestamps, and needs the organization's id.

An instance has no single update: its type, compute units, storage size, version, access type, capabilities, distributed storage and backup policy each have an operation, and SurrealDB restarts the instance for each of the first five. The API has no operation that renames an instance.

## Not covered

Billing, plans and spend; Agent Memory (Spectron) contexts; enterprise administration; the dashboard's onboarding and account routes; and the other products `api.surrealdb.com` serves (support, learning, licensing). The reasons are in `scripts/convert.ts`.
