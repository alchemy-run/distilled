# @distilled.cloud/snapchat

Effect-native Snap API SDK, generated from the OpenAPI descriptions Snap publishes.

Each Snap API is a service, imported from its own subpath. Today the package has one:

| Service | Import | Spec |
| --- | --- | --- |
| Conversions API v3 | `@distilled.cloud/snapchat/conversions` | [`api/openapi.yaml`](https://github.com/Snapchat/business-sdk-v3-java/blob/main/api/openapi.yaml) in Snap's Java business SDK |

Snap publishes no machine-readable description for the Marketing (Ads) API or the Public
Profile API. Each one becomes a service of this package when Snap publishes one.

## Installation

```bash
npm install @distilled.cloud/snapchat effect
```

## Quick start

Send a purchase from your server to a Snap Pixel, then read the pixel's event counts.

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Snapchat from "@distilled.cloud/snapchat";
import * as Conversions from "@distilled.cloud/snapchat/conversions";

const pixelId = "<your Snap Pixel ID>";

const program = Effect.gen(function* () {
  const sent = yield* Conversions.sendEvent({
    asset_id: pixelId,
    data: [
      {
        event_name: "PURCHASE",
        action_source: "WEB",
        event_time: Date.now(),
        event_source_url: "https://shop.example.com/checkout/done",
        user_data: {
          // SHA-256 of the trimmed, lower-cased email address
          em: ["<sha256 of the email>"],
          client_ip_address: "203.0.113.7",
          client_user_agent: "Mozilla/5.0",
        },
        custom_data: { currency: "USD", value: 42.5, order_id: "order-1001" },
      },
    ],
  });
  const stats = yield* Conversions.getValidationStats({ asset_id: pixelId });
  return { status: sent.status, live: stats.stats?.live };
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Snapchat.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise).then(console.log);
```

To test an event without counting it, send it with `Conversions.sendValidationEvent`
and read the result with `Conversions.getValidationLogs`.

## Operations

`@distilled.cloud/snapchat/conversions`:

| Operation | Route |
| --- | --- |
| `sendEvent` | `POST /v3/{asset_id}/events` |
| `sendValidationEvent` | `POST /v3/{asset_id}/events/validate` |
| `getValidationLogs` | `GET /v3/{asset_id}/events/validate/logs` |
| `getValidationStats` | `GET /v3/{asset_id}/events/validate/stats` |

`asset_id` is a Snap Pixel ID or a Snap App ID.

## Auth

`SNAPCHAT_ACCESS_TOKEN` holds a Conversions API token: Ads Manager → Business Details →
Conversions API Tokens. The token does not expire. The SDK sends it as the `access_token`
query parameter, which is how Snap documents it, and keeps it redacted in spans and errors.
The test endpoints (`sendValidationEvent`, `getValidationLogs`, `getValidationStats`) also
take an OAuth access token.

Without the environment variable, provide the token in code:

```ts
import * as Redacted from "effect/Redacted";
import * as Snapchat from "@distilled.cloud/snapchat";

const Creds = Snapchat.fromAccessToken({ accessToken: Redacted.make(token) });
```

## Errors

Snap answers a failed call with `{ status: "INVALID", reason }`. The SDK maps it to core's
status classes, with `reason` as the message: a bad token fails with `Unauthorized`
("Invalid access token"). Any other status is an `UnknownSnapchatError`.
