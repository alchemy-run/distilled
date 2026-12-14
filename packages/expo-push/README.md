# @distilled.cloud/expo-push

Effect-native [Expo Push Service](https://docs.expo.dev/push-notifications/sending-notifications/)
SDK. Expo publishes no OpenAPI document for its push API, so the SDK is generated from the
reference page "Send notifications with the Expo Push Service", which `scripts/docs-to-openapi.ts`
reads (endpoints, the message field table, the push ticket and push receipt formats).

It covers the whole push API on `https://exp.host/--/api/v2/push`:

- `sendPushNotifications`: send up to 100 messages; one push ticket comes back per message and
  push token.
- `getPushNotificationReceipts`: look up the push receipts of tickets by their IDs.

For builds, updates and the rest of EAS, use
[`@distilled.cloud/expo-eas`](../expo-eas).

## Installation

```bash
npm install @distilled.cloud/expo-push effect
```

## Quick start

Send a notification, then check its receipt and find push tokens to stop sending to:

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as ExpoPush from "@distilled.cloud/expo-push";

const program = Effect.gen(function* () {
  const { data: tickets = [] } = yield* ExpoPush.sendPushNotifications({
    messages: [
      {
        to: "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
        title: "Your copied play closed",
        body: "AAPL 190C closed at +12%",
        data: { playId: "play_123" },
      },
    ],
  });

  // A ticket with status "error" is a message Expo refused; the call still succeeds.
  const ids = tickets.flatMap((ticket) => (ticket.status === "ok" && ticket.id ? [ticket.id] : []));

  // Expo recommends checking receipts about 15 minutes later.
  yield* Effect.sleep("15 minutes");
  const { data: receipts = {} } = yield* ExpoPush.getPushNotificationReceipts({ ids });

  return Object.values(receipts).flatMap((receipt) =>
    receipt?.details?.error === "DeviceNotRegistered" && receipt.details.expoPushToken
      ? [receipt.details.expoPushToken]
      : [],
  );
});

const Live = Layer.mergeAll(FetchHttpClient.layer, ExpoPush.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Errors

A request Expo refuses as a whole fails the call:

- `ValidationError` (400 `VALIDATION_ERROR`): a malformed message, or more than 100 messages.
- `TooManyExperienceIds` (`PUSH_TOO_MANY_EXPERIENCE_IDS`, `sendPushNotifications` only): the
  messages are for more than one project; `details` maps each project to its tokens.
- `AuthenticationError` (401 `AUTHENTICATION_ERROR`): the access token is invalid.
- `AccessTokenRequired` (`UNAUTHORIZED`): the project has enhanced push security on and the request
  had no access token.
- `TooManyRequests` (429): more than 600 notifications a second for the project. The default retry
  policy retries it.

A message Expo refuses inside an accepted request does not fail the call. Its ticket or receipt has
`status: "error"`, a `message`, and `details.error`: `DeviceNotRegistered`, `MessageTooBig`,
`MessageRateExceeded`, `MismatchSenderId`, `InvalidCredentials`, and others.

## Auth

The push API needs no credentials until a project turns on
[enhanced push security](https://docs.expo.dev/push-notifications/sending-notifications/#additional-security).
Then set `EXPO_TOKEN` to an access token from https://expo.dev/settings/access-tokens, sent as
`Authorization: Bearer`. `CredentialsFromEnv` sends no header when `EXPO_TOKEN` is not set.

Or build the layer yourself:

```ts
import * as Redacted from "effect/Redacted";
import * as ExpoPush from "@distilled.cloud/expo-push";

const anonymous = ExpoPush.credentials();
const withToken = ExpoPush.credentials({ accessToken: Redacted.make(process.env.EXPO_TOKEN!) });
```

The SDK sends request bodies uncompressed and does not throttle; Expo's Node client gzips large
bodies and limits itself to 6 concurrent requests.
