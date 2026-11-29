# @distilled.cloud/doppler

Effect-native SDK for [doppler](https://www.npmjs.com/package/@distilled.cloud/doppler).

## Installation

```bash
npm install @distilled.cloud/doppler effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Doppler from "@distilled.cloud/doppler";

const program = Effect.gen(function* () {
  const result = yield* Doppler.listProjects({});
  return result;
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Doppler.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

Set `DOPPLER_TOKEN` or `DOPPLER_API_KEY` (the former takes precedence).
The optional `DOPPLER_API_BASE_URL` defaults to `https://api.doppler.com`.
`CredentialsFromEnv` uses the shared ConfigProvider-aware readers at layer
setup. Tokens are sent as `Authorization: Bearer`.

Use `Doppler.fromApiKey` with an Effect `Redacted` token for explicitly
provided credentials. Both credential layers validate their configuration
at setup and can fail with `ConfigError`. Custom `Credentials` layers must
call `Doppler.check` before supplying the configuration. An endpoint must be
an explicit absolute HTTP(S) URL without credentials, a query or a fragment.
Trailing slashes are normalized without removing a path prefix.
