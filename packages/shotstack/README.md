# @distilled.cloud/shotstack

Effect-native Shotstack SDK, generated from Shotstack's bundled OpenAPI 3.0 specification ([`https://shotstack.io/docs/api/api.bundled.json`](https://shotstack.io/docs/api/api.bundled.json), built from [`shotstack/oas-api-definition`](https://github.com/shotstack/oas-api-definition)).

## Installation

```bash
npm install @distilled.cloud/shotstack effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Shotstack from "@distilled.cloud/shotstack";
import * as Edit from "@distilled.cloud/shotstack/edit";

const program = Effect.gen(function* () {
  const render = yield* Edit.createRender({
    timeline: {
      tracks: [
        {
          clips: [
            {
              asset: { type: "title", text: "Hello World", style: "minimal" },
              start: 0,
              length: 3,
            },
          ],
        },
      ],
    },
    output: { format: "mp4", resolution: "sd" },
  });
  return yield* Edit.getRender({ id: render.response.id });
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Shotstack.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Services

Each Shotstack API is exported from its own subpath:

- `@distilled.cloud/shotstack/edit` — Edit API (`https://api.shotstack.io/edit/{stage}`): renders, templates, media probing (`probe`), and AI asset generation (`createGenerate`, `createGenerateQuote`, `getGenerate`, `getModels`, `getModel`).
- `@distilled.cloud/shotstack/serve` — Serve API (`https://api.shotstack.io/serve/{stage}`): hosted asset lookup (`getAsset`, `getAssetByRenderId`), transfers (`postServeAsset`), and deletion (`deleteAsset`).
- `@distilled.cloud/shotstack/ingest` — Ingest API (`https://api.shotstack.io/ingest/{stage}`): source ingestion (`createSource`, `getSources`, `getSource`, `deleteSource`) and direct upload signed URLs (`getUploadSignedUrl`, whose presigned S3 PUT URL is decoded as `Redacted<string>`).

## Auth

- `SHOTSTACK_API_KEY` (required) — sent as the `x-api-key` header on every request.
- `SHOTSTACK_STAGE` (optional) — `"v1"` (production, default) or `"stage"` (sandbox). Each Shotstack API key is bound to one environment.
- `SHOTSTACK_API_BASE_URL` (optional) — defaults to `https://api.shotstack.io`.

Or construct credentials directly from a `Redacted` key:

```ts
import * as Redacted from "effect/Redacted";
import * as Shotstack from "@distilled.cloud/shotstack";

const creds = Shotstack.fromApiKey({
  apiKey: Redacted.make(apiKey),
  stage: "stage",
});
```
