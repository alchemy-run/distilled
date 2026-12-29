# @distilled.cloud/auth0

Effect-native SDK for [auth0](https://www.npmjs.com/package/@distilled.cloud/auth0).

## Installation

```bash
npm install @distilled.cloud/auth0 effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Auth0 from "@distilled.cloud/auth0";

const program = Effect.gen(function* () {
  const result = yield* Auth0.getActions({});
  return result;
});

const Live = Auth0.CredentialsFromEnv.pipe(
  Layer.provideMerge(FetchHttpClient.layer),
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Early Access operations

Auth0 marks some operations Early Access (`x-release-lifecycle: "EA"`), for
example feature flags, experiments, action modules and agents. They import
from `unstable/auth0`; the package root exports the generally available ones:

```ts
import * as Auth0Unstable from "@distilled.cloud/auth0/unstable/auth0";

const flags = yield* Auth0Unstable.getFeatureFlags({});
```

## Auth

Management API calls send `Authorization: Bearer <token>` to `https://{domain}/api/v2`. `CredentialsFromEnv` reads these once, when the layer is built, through the current `ConfigProvider`:

| Variable | Behavior |
|---|---|
| `AUTH0_DOMAIN` | Required. The tenant domain, e.g. `your-tenant.eu.auth0.com` |
| `AUTH0_MANAGEMENT_TOKEN` | A Management API token, used as given via `fromToken` |
| `AUTH0_CLIENT_ID` and `AUTH0_CLIENT_SECRET` | A Machine to Machine application. Exchanged at `https://{domain}/oauth/token` with the client-credentials grant for the audience `https://{domain}/api/v2/`, cached until `expires_in` minus 60 seconds |
| `AUTH0_API_BASE_URL` | Overrides the Management API root `https://{domain}/api/v2` |

`AUTH0_MANAGEMENT_TOKEN` wins when it is set, as in Auth0's Terraform provider. Without it, only half a client pair, or neither a token nor a client, fails the layer with `ConfigError`. Tokens copied from the dashboard expire after 24 hours by default, so prefer a client for anything long-running.

The explicit layers are `fromToken({ token, domain, apiBaseUrl? })` and `fromClientCredentials({ domain, clientId, clientSecret, audience?, apiBaseUrl? })`; `makeClientCredentials` builds the same token cache as an effect. The client-credentials layers need an `HttpClient` for the token exchange and share one exchange across concurrent requests. A failed exchange fails the call with `TokenRequestFailed`, which carries the token endpoint's `status`.

```ts
import { Effect, Layer, Redacted } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Auth0 from "@distilled.cloud/auth0";

const Live = Auth0.fromClientCredentials({
  domain: "your-tenant.eu.auth0.com",
  clientId: "...",
  clientSecret: Redacted.make("..."),
}).pipe(Layer.provideMerge(FetchHttpClient.layer));
```
