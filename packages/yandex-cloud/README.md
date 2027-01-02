# @distilled.cloud/yandex-cloud

Effect-native Yandex Cloud SDK, generated from Yandex Cloud's official proto3 API definitions, [yandex-cloud/cloudapi](https://github.com/yandex-cloud/cloudapi). Every RPC with a `google.api.http` rule is an operation that calls the REST route its service serves: Compute, VPC, Resource Manager, IAM, Managed Databases, Serverless, Object Storage management, Load Balancers, DNS, KMS, Lockbox and the rest, with typed inputs, outputs and API errors.

## Installation

```bash
npm install @distilled.cloud/yandex-cloud effect
```

## Quick start

```ts
import { Effect, Layer, Schedule } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as YandexCloud from "@distilled.cloud/yandex-cloud";
import * as Network from "@distilled.cloud/yandex-cloud/vpc_network";
import * as Operation from "@distilled.cloud/yandex-cloud/operation";

const program = Effect.gen(function* () {
  // Create, update and delete calls start an operation.
  const started = yield* Network.createNetwork({
    folderId: "b1g0000000000000000",
    name: "alchemy-network",
  });
  // Poll it until it is done; `response` is then the new Network.
  const done = yield* Operation.getOperation({ operationId: started.id }).pipe(
    Effect.repeat({ schedule: Schedule.spaced("1 second"), until: (op) => op.done }),
  );
  return done.response;
});

const Live = YandexCloud.CredentialsFromEnv.pipe(Layer.provideMerge(FetchHttpClient.layer));

program.pipe(Effect.provide(Live), Effect.runPromise);
```

Each proto service is a module, named after its package and service: `compute_instance` (`yandex.cloud.compute.v1.InstanceService`), `vpc_subnet`, `resourcemanager_folder`, `mdb_postgresql_cluster`, `serverless_functions_function`. Services in alpha and beta packages are under `@distilled.cloud/yandex-cloud/unstable/<name>`.

## Auth

Every call sends an IAM token as `Authorization: Bearer`. `CredentialsFromEnv` reads one of these, once, when the layer is built, through the current `ConfigProvider`:

| Variable | Behavior |
|---|---|
| `YC_IAM_TOKEN` | An IAM token (`yc iam create-token`), sent as is. It expires after at most 12 hours |
| `YC_OAUTH_TOKEN` | A Yandex account OAuth token, exchanged for IAM tokens at `https://iam.api.cloud.yandex.net/iam/v1/tokens` |
| `YC_SERVICE_ACCOUNT_KEY` | A service account's authorized key JSON (`yc iam key create --output key.json`), exchanged for IAM tokens with a PS256 JWT |

None or more than one of them, or a key that is not an authorized key JSON with an RSA private key, fails the layer with `ConfigError`.

The explicit layers are `fromIamToken({ iamToken })`, `fromOAuthToken({ oauthToken })` and `fromServiceAccountKey(key)`; `parseServiceAccountKey(json)` reads a key file's JSON. The exchanging layers need an `HttpClient`, refresh the IAM token after an hour, and share one exchange across concurrent calls. A refused exchange fails the call with `TokenRequestFailed`, which carries the endpoint's `status`.

## Hosts

Each Yandex Cloud service has its own host, such as `compute.api.cloud.yandex.net` or `mdb.api.cloud.yandex.net`. The generator takes it from the official endpoint list (`GET https://api.cloud.yandex.net/endpoints`) and the official Go SDK's service-to-endpoint table, and every operation carries it.

## gRPC-only operations

An RPC without a REST route (YDB's `listAccessBindings`, `setAccessBindings` and `updateAccessBindings`, log ingestion), or whose route binds a nested field (`{cluster.folder_id}`, mostly in BareMetal v2), is sent as binary gRPC to the same host, at its method path (`/yandex.cloud.ydb.v1.DatabaseService/UpdateAccessBindings`). gRPC needs HTTP/2, which `fetch` does not speak, so provide a gRPC transport for those calls:

```ts
import * as GrpcHttp2 from "@distilled.cloud/core/grpc-transport-node-http2";
import * as Database from "@distilled.cloud/yandex-cloud/ydb_database";

const bindings = Database.listAccessBindings({ resourceId: "etn00000000000000000" }).pipe(
  Effect.provide(GrpcHttp2.layer),
);
```

In a Cloudflare Worker, use `@distilled.cloud/core/grpc-transport-cloudflare-http2` instead.

## What is not covered

- Streaming RPCs, such as streaming speech recognition.
- Services the endpoint list has no host for: Managed Elasticsearch and SQL Server (discontinued), Load Testing, SpeechSense, Cloud Desktop, IoT Core, MDB Proxy, Foundation Models, OCR, TTS v3, datasets, tuning, batch inference, and the endpoint list service itself.
