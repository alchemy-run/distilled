# @distilled.cloud/cloudflare

Effect-native SDK for [cloudflare](https://www.npmjs.com/package/@distilled.cloud/cloudflare).

## Installation

```bash
npm install @distilled.cloud/cloudflare effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Cloudflare from "@distilled.cloud/cloudflare";
import * as Zones from "@distilled.cloud/cloudflare/zones";

const program = Effect.gen(function* () {
  const zone = yield* Zones.getZone({ zoneId: "023e105f4ecef8ad9ca31a8372d0c353" });
  return zone.name;
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Cloudflare.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

Required: `CLOUDFLARE_API_KEY`, `CLOUDFLARE_EMAIL`. Sent as `Authorization: Bearer`.
