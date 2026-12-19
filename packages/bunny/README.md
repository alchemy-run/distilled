# @distilled.cloud/bunny

Effect-native [bunny.net](https://bunny.net) SDK, generated from bunny.net's
[OpenAPI documents](https://bunny.net/docs/llms.txt): 326 operations across
nine APIs, with the errors each one returns typed by name.

## Installation

```bash
npm install @distilled.cloud/bunny effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Bunny from "@distilled.cloud/bunny";
import * as Core from "@distilled.cloud/bunny/core";

const program = Effect.gen(function* () {
  // A pull zone: bunny's CDN in front of an origin.
  const zone = yield* Core.addPullZone({
    Name: "distilled-quick-start",
    OriginUrl: "https://example.com",
  });
  const hostnames = zone.Hostnames?.map((hostname) => hostname.Value);

  yield* Core.deletePullZone({ id: zone.Id! });

  // Errors are typed: a pull zone that is gone is `PullZoneNotFound`.
  const after = yield* Core.getPullZone({ id: zone.Id! }).pipe(
    Effect.map(() => "still there"),
    Effect.catchTag("PullZoneNotFound", () => Effect.succeed("deleted")),
  );

  return { id: zone.Id, hostnames, after };
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Bunny.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise).then(console.log);
```

## APIs

Each API is its own module:

| Import                                | API                                                                               | Host                           |
| ------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------ |
| `@distilled.cloud/bunny/core`         | Pull zones, storage zones, DNS, video libraries, purge, statistics, billing, keys | `api.bunny.net`                |
| `@distilled.cloud/bunny/scripting`    | Edge Scripting: scripts, code, releases, variables, secrets                       | `api.bunny.net`                |
| `@distilled.cloud/bunny/containers`   | Magic Containers: applications, registries, endpoints, volumes                    | `api.bunny.net/mc`             |
| `@distilled.cloud/bunny/database`     | Bunny Database: databases, tokens, usage                                          | `api.bunny.net/database`       |
| `@distilled.cloud/bunny/shield`       | Shield: zones, WAF rules, rate limits, access lists, bot detection                | `api.bunny.net`                |
| `@distilled.cloud/bunny/stream`       | Stream: videos, collections, captions                                             | `video.bunnycdn.com`           |
| `@distilled.cloud/bunny/logging`      | Pull zone request logs                                                            | `logging.bunnycdn.com`         |
| `@distilled.cloud/bunny/origin-errors`| Origin error logs                                                                 | `cdn-origin-logging.bunny.net` |
| `@distilled.cloud/bunny/storage`      | Edge Storage: the files of one storage zone                                       | `storage.bunnycdn.com`         |

## Auth

Every API takes its key in the `AccessKey` header.

`Bunny.CredentialsFromEnv` reads the account API key from `BUNNYNET_API_KEY`
(dashboard, Account, API key). It calls every API but Edge Storage. Optional
`BUNNYNET_API_BASE_URL` replaces the `api.bunny.net` origin. To pass the key
yourself:

```ts
import * as Redacted from "effect/Redacted";

const Credentials = Bunny.credentials({ apiKey: Redacted.make("...") });
```

Stream also accepts a video library's own key: provide
`Bunny.credentials({ apiKey: library.ApiKey })` to the Stream calls.

### Edge Storage

Edge Storage takes a storage zone's password, not the account key, and each
zone lives on its region's host. Both come from the zone, and the password
arrives `Redacted`:

```ts
import * as Storage from "@distilled.cloud/bunny/storage";

const files = Effect.gen(function* () {
  const zone = yield* Core.getStorageZone({ id: 123456 });
  const storageZoneName = zone.Name!;

  return yield* Effect.gen(function* () {
    yield* Storage.uploadFile({ storageZoneName, path: "images/logo.txt", body: "hello" });
    return yield* Storage.listFiles({ storageZoneName, path: "images" });
  }).pipe(
    Effect.provide(Bunny.storageCredentials({ password: zone.Password!, region: zone.Region! })),
  );
});
```

`Bunny.StorageCredentialsFromEnv` reads `BUNNYNET_STORAGE_PASSWORD` and
`BUNNYNET_STORAGE_REGION` (default `de`) instead. Every storage call also
takes an optional `region`, which wins over the layer's.

## Pagination

Lists that page have `.pages(input)` and `.items(input)`, both streams:

```ts
import * as Stream from "effect/Stream";

const names = Core.listDnsZones.items({}).pipe(
  Stream.map((zone) => zone.Domain),
  Stream.runCollect,
);
```

`Core.listPullZones`, `Core.listStorageZones` and `Core.listVideoLibraries`
require `page`: bunny.net answers a request without it with a plain array
in place of the page object.

## Errors

Each operation fails with the errors its API returns, by name
(`PullZoneNotFound`, `StorageZoneNameTaken`, `EdgeScriptNotFound`,
`VideoNotFound`, ...), with the status classes (`NotFound`, `BadRequest`,
`Unauthorized`, ...) behind them. Shield reports most failures inside an HTTP
202; the SDK turns those into the same typed errors (`ShieldZoneNotFound`,
`RateLimitLimitReached`, ...).

## Raw bodies

- `Storage.uploadFile` and `Stream.uploadVideo` send raw bytes (`string`,
  `Uint8Array`, `Blob` or a stream), as do `Core.importDnsRecords` (a BIND
  zone file) and the video library watermark and live thumbnail uploads.
- `Storage.downloadFile` and `Logging.getPullZoneLog` return
  `{ body, contentType }`, where `body` is a `Stream` of bytes.
