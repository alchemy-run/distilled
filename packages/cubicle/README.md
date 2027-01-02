# @distilled.cloud/cubicle

Effect-native SDK for [Cubicle](https://cubicle.sh), full Linux VMs ("Boxes") for AI agents. Generated from [Cubicle's OpenAPI description](https://cubicle.sh/docs/openapi.json).

## Installation

```sh
npm install @distilled.cloud/cubicle effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Cubicle from "@distilled.cloud/cubicle";

const program = Effect.acquireUseRelease(
  Cubicle.createBox({ size: "small", wait: true }),
  (box) =>
    Effect.gen(function* () {
      const result = yield* Cubicle.runCommand({
        box: box.id,
        argv: ["uname", "-a"],
        wake: true,
        wait: true,
      });
      return result.stdout;
    }),
  (box) => Cubicle.deleteBox({ box: box.id }),
);

const Live = Layer.mergeAll(FetchHttpClient.layer, Cubicle.CredentialsFromEnv);
program.pipe(Effect.provide(Live), Effect.runPromise);
```

`wait` answers within 60 seconds, so a Box can still be `starting`: read `state`, or poll `getBox`. A Box runs, and costs money, until it is paused or deleted; `pauseOnIdleSeconds` pauses it when nothing uses it.

## Auth

`CredentialsFromEnv` reads `CB_SDK_API_KEY` and the optional `CB_SDK_API_URL`. In code, use one of:

- `Cubicle.fromApiKey({ apiKey })`, an organization's API key.
- `Cubicle.fromSessionToken({ sessionToken })`, a sign-in session. API keys, members and sessions are managed with a session; those calls refuse API keys.

`startDeviceSignIn` and `getDeviceToken` need no credentials. While the person has not decided, a poll fails with `AuthorizationPending`.

## Commands

With `wait`, a command may run for at most 60 seconds and its output comes back as text. `stdout` and `stderr` are `null` when the output is not UTF-8 or larger than 1 MiB. Start a longer command without `wait` and read its output as a stream of bytes, which ends when the command does:

```ts
import { Effect, Stream } from "effect";
import * as Cubicle from "@distilled.cloud/cubicle";

const program = Effect.gen(function* () {
  const box = "acme/job-1";
  const { id } = yield* Cubicle.runCommand({ box, argv: ["npm", "test"], timeoutSeconds: 900 });
  const output = yield* Cubicle.readCommandStdout({ box, command: id });
  yield* output.body.pipe(
    Stream.decodeText,
    Stream.runForEach((text) => Effect.sync(() => process.stdout.write(text))),
  );
  return (yield* Cubicle.getCommand({ box, command: id })).exitCode;
});
```

A command that exits with a code other than 0 is not a failed call: read `state` and `exitCode`.

## Files

`uploadFile` takes a string, bytes, a `Blob` or a stream, and `downloadFile` returns its `body` as a stream of bytes. A missing path fails with `FileNotFound`, a missing Box with `NotFound`.

## Retries

`createBox`, `forkBox`, `runCommand`, `createSnapshot` and `restoreSnapshot` send an `Idempotency-Key`, the same one on every attempt, so a retry never makes a second Box or runs a command twice. Calls that take no key and must not be repeated, such as `restartBox`, are sent once. A policy you install with `Cubicle.Retry` replaces both defaults.

`BoxBusy` is not retried: a snapshot, a restore or maintenance holds the Box, and nothing was done.
