# @distilled.cloud/radar

Effect-native [Radar](https://radar.com) SDK, generated from the
[Radar REST API reference](https://docs.radar.com/api.md). Radar publishes no
OpenAPI document, so the generator reads the Markdown twin of each reference
page (mirrored daily in `spec-mirror-radar`).

It covers every documented operation: users, track, geofences, beacons, trips
and trip legs, events, fraud blocks and labels, geocoding, autocomplete and
search, routing, and maps. It also verifies the signed geolocation token of a
verified location check, on your backend, with no call to Radar.

## Installation

```bash
npm install @distilled.cloud/radar effect
```

## Quick start

A backend that gates an action on a passed verified location check: it
verifies the client's geolocation token, then reads the user Radar tracked.

```ts
import * as TimingSafeEqualNode from "@distilled.cloud/core/timing-safe-equal-node";
import * as Radar from "@distilled.cloud/radar";
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Redacted from "effect/Redacted";

const placePosition = (geolocationToken: string, userId: string) =>
  Effect.gen(function* () {
    // Runs the signature, algorithm and expiry checks, and binds the token to
    // this user and to the Live environment.
    const token = yield* Radar.GeolocationToken.verify({
      token: geolocationToken,
      secret: Redacted.make(process.env.RADAR_JWT_SECRET_KEY!),
      userId,
      requireLive: true,
    });
    if (token.passed !== true || token.requiredVerificationLevel != null) {
      return { allowed: false, failureReasons: token.failureReasons ?? [] };
    }

    const { user } = yield* Radar.getUser({ id: userId });
    return { allowed: true, state: user?.state };
  });

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  TimingSafeEqualNode.layer,
  Radar.CredentialsFromEnv,
);

placePosition("<token from the client>", "user-123").pipe(
  Effect.provide(Live),
  Effect.runPromise,
);
```

Lists page through every result with `.items`:

```ts
const users = yield* Radar.listUsers.items({ limit: 100 }).pipe(Stream.runCollect);
```

## Auth

`RADAR_API_KEY` is sent as `Authorization: <key>`, with no prefix. Use a
secret key (`prj_live_sk_...`, `prj_test_sk_...`) on your backend; the
operations that are safe to call from a client also take a publishable key
(`prj_live_pk_...`), and Maps takes only a publishable key. Each operation's
doc comment names the key type it needs. Optional `RADAR_API_BASE_URL`
(default `https://api.radar.io`).

```ts
Radar.fromApiKey({ apiKey: Redacted.make("prj_test_sk_...") });
```

`GeolocationToken.verify` takes the project's JWT secret key (Settings →
Fraud in the Radar dashboard) and a `TimingSafeEqual` layer from
`@distilled.cloud/core`.

## Errors

A failure is `{ meta: { code, message, param? } }`; `meta.message` is the
error's `message`. Statuses map to core's classes (`BadRequest`,
`Unauthorized`, `NotFound`, `Conflict`, `TooManyRequests`, ...), plus
`PaymentRequired` (402: plan or usage) and `UnavailableForLegalReasons` (451:
a location update from an excluded country).

## Not covered

- Webhook signature checks: Radar signs webhooks with HMAC-SHA1, which core's
  `Crypto` service does not provide yet.
- `listTrips` has no `.pages` / `.items`: its cursor works only with
  `sortBy=createdAt`, so pass `createdBefore` yourself.
