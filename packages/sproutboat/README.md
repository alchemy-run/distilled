# @distilled.cloud/sproutboat

Effect-native [Sproutboat](https://sproutboat.com) Cloud SDK, generated from Sproutboat's
[OpenAPI description](https://sproutboat.com/docs/openapi.yaml) (the source of its
[API reference](https://sproutboat.com/docs/api/reference)).

## Installation

```bash
npm install @distilled.cloud/sproutboat effect
```

## Quick start

An app's lifecycle, the way an infrastructure-as-code provider runs it: create the app (upload its
source and build it), wait until it is live, read it back, then delete it.

The Cloud builds an app from its generated JavaScript, the one file that
`npx sproutboat@latest build --standalone --emit-only` prints the path of.

```ts
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Effect, Layer, Schedule } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Sproutboat from "@distilled.cloud/sproutboat";

const project = "hello-api";

const program = Effect.gen(function* () {
  // The team slug names the app's default route, <project>.<slug>.sproutboat.app.
  const whoami = yield* Sproutboat.getWhoami({});
  const host = `${project}.${whoami.organization_slug}.sproutboat.app`;

  // 1. Upload the source if the Cloud does not have it yet. Sources are
  //    stored by the SHA-256 of their bytes, so a repeat upload is a no-op.
  const source = yield* Effect.tryPromise(() => readFile("dist/hello-api.js"));
  const sha256 = createHash("sha256").update(source).digest("hex");
  const { missing } = yield* Sproutboat.findMissingSources({ sha256: [sha256] });
  if (missing.includes(sha256)) {
    yield* Sproutboat.putSource({ sha256, body: source });
  }

  // 2. Create the app: a build creates it on the first run and updates it
  //    afterwards. There is no separate "create app" call.
  const started = yield* Sproutboat.createBuild({
    project,
    source_sha256: sha256,
    kind: "generated",
    build: { v: 1, name: project, cli: { version: "my-provider" } },
    spec: { hosts_patch: { add: [host] } },
  });

  // 3. Wait for the build, then until a host has applied what it wrote.
  const build = yield* Sproutboat.getBuild({ id: started.id }).pipe(
    Effect.repeat({
      schedule: Schedule.spaced("2 seconds"),
      until: (b) => b.state === "ready" || b.state === "failed" || b.state === "canceled",
    }),
  );
  if (build.state !== "ready") {
    return yield* Effect.fail(`build ${build.state}: ${build.error?.message}`);
  }
  const generation = build.record_generation ?? 0;
  const app = yield* Sproutboat.getApp({ project }).pipe(
    Effect.repeat({
      schedule: Schedule.spaced("2 seconds"),
      until: (a) =>
        a.apply?.state === "failed" ||
        a.apply?.state === "fenced" ||
        (a.apply?.state === "applied" && (a.apply.applied_generation ?? 0) >= generation),
    }),
    Effect.timeout("120 seconds"),
  );

  // 4. Read: the stored spec, the routes with their certificate state, and the live build.
  yield* Effect.log(`${app.project} is ${app.apply?.state} at`, app.routes?.map((r) => r.key));

  // 5. Delete.
  yield* Sproutboat.deleteApp({ project });
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Sproutboat.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`SPROUTBOAT_API_KEY` is sent as `Authorization: Bearer <key>`. It is a team API key (`sbk_...`)
from the dashboard's **Settings, API keys**; the **Deploy** preset covers the example above, and
deleting an app the key did not create needs **Admin**. `SPROUTBOAT_BASE_URL` is optional and
defaults to `https://dash.sproutboat.com`. To pass the key directly, use
`Sproutboat.fromApiKey({ apiKey: Redacted.make(key) })`.

## Coverage

All 40 of the spec's operations, in one module on the package root: apps, source and asset uploads,
builds, secrets, routes, custom domains, D1 queries, R2 objects, metrics, events, notices and
limits. `streamBuildEvents` returns a stream of the build's Server-Sent Events, each one
`{ event, data, id? }` and typed by its `event`. The server ends it after `done`; the stream also
ends after an `error` event:

```ts
yield* Sproutboat.streamBuildEvents({ id: build.id }).pipe(
  Stream.runForEach((e) => (e.event === "log" ? Effect.log(e.data.text) : Effect.void)),
);
```

Uploads (`putSource`, `putAssetBlob`, `putR2Object`) take a `Uint8Array`, `ArrayBuffer`, `Blob`, string
or `Stream<Uint8Array>` body (a stream is sent as it is pulled, and never retried); `getR2Object` returns `{ body, contentType }`: the object's bytes as a `Stream<Uint8Array>` read as they arrive (`Stream.mkUint8Array` collects them) and the response's `Content-Type`. An R2 key may contain `/`.

## Errors

Each operation's declared errors are typed. Sproutboat gives every refusal a stable cause, the
`reason` of the error body, and the spec has a schema for each, so each cause is a class of its own:
the PascalCase of the `reason`, for example `RouteTaken`, `HostNotYours`, `SourceMissing`,
`BlobsMissing`, `DomainInUse`, `ModuleUploadDisabled`, `QuotaApps`, `QuotaBuilds`, `TeamQueueFull`,
`KeyRateLimited`, `Invalid` or `TooLarge`. This includes the 429s (`QuotaBuilds`, `TeamHourlyLimit`,
`TeamQueueFull`, `QueueFull`, `KeyRateLimited`, `QuotaUpload`, ...). A refusal the spec gives no
cause (and a status class the spec leaves untyped) is `BadRequest`, `NotFound`, `Forbidden`,
`PayloadTooLarge` or `TooManyRequests`, with `message` as Sproutboat's `error` text and `body` as
the body.

### Retries

The default policy retries every error the spec marks `x-retryable: true`: `AgentError` (502,
`reason: agent-error`), the typed 429s (`KeyRateLimited`, `Rate`, `TeamQueueFull`, `QueueFull`,
`UploadRate`, `TailViewers`, ...), `Busy`, `ClaimChanged` and `VerifyCooldown`. It also retries the
shared `TooManyRequests`, `InternalServerError`, `BadGateway`, `ServiceUnavailable` and
`GatewayTimeout` classes and transport failures: at most 2 retries, with backoff. A 5xx answer
without Sproutboat's JSON body, for example a 504 from a proxy, is one of the shared classes, so it
is retried. Retries do not look at the method: a write is sent again like a read. Only a call whose
body is a stream is never sent twice. `Sproutboat.Retry.none` turns retries off.

`WriteUnknown` (502, `reason: write-unknown`) is not retried: a D1 query with `data:write` may have
run, so read what was applied first.

`Timeout` (504, `reason: timeout`) is **not** retried by default. Its body says whether a write may
have been applied: `committed` is `no` (the host timed out inside a transaction, so nothing was
applied) or `unknown` (the Cloud's own timeout, or a D1 request without a transaction). Retrying
blindly could apply a write twice. Retry it yourself when that is safe: always for reads, and for
writes only when `committed` is `no`.

```ts
// The default policy, plus a Timeout the host says was not committed.
const retryTimeoutWhenNothingWasApplied = Sproutboat.Retry.policy((lastError) => {
  const defaults = Sproutboat.Retry.makeDefault(lastError);
  return {
    ...defaults,
    while: (e: any) =>
      defaults.while!(e) || (e._tag === "Timeout" && e.body?.committed === "no"),
  };
});

myEffect.pipe(retryTimeoutWhenNothingWasApplied);
```

For a read, where any `Timeout` is safe to retry, use `e._tag === "Timeout"` alone.

Secret values (`putSecret`, `patchSecrets`, `putApp`'s `secrets`) accept `Redacted` values, so they
never print in logs or errors.
