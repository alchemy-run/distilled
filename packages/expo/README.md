# @distilled.cloud/expo

Effect-native SDK for Expo's APIs. One service per Expo API:

| Service | Import | API |
| --- | --- | --- |
| EAS | `@distilled.cloud/expo` (the package root) or `@distilled.cloud/expo/eas` | [Expo Application Services](https://docs.expo.dev/eas/) GraphQL API (`https://api.expo.dev/graphql`) |
| Push | `@distilled.cloud/expo/push` | [Expo Push Service](https://docs.expo.dev/push-notifications/sending-notifications/) REST API (`https://exp.host/--/api/v2/push`) |

All services read the same Expo access token, `EXPO_TOKEN` (see [Auth](#auth)).

## Installation

```bash
npm install @distilled.cloud/expo @distilled.cloud/core effect
```

## EAS

The EAS service is generated from the EAS GraphQL introspection schema that
eas-cli ships. Every query and mutation root of `https://api.expo.dev/graphql`
is a lazy Query lens; combinators live in `@distilled.cloud/core/query`.

### Quick start

```ts
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { Query } from "@distilled.cloud/core/query";
import { CredentialsFromEnv, Eas, GraphQLLive } from "@distilled.cloud/expo/eas";

const appInfo = Query.fn((fullName: string) => {
  const app = Eas.app().byFullName({ fullName });
  return { id: app.id, name: app.name, slug: app.slug };
});

const createChannel = Query.fn((appId: string, name: string) => {
  const channel = Eas.updateChannel().createUpdateChannelForApp({
    appId,
    name,
    branchMapping: JSON.stringify({ version: 0, data: [] }),
  });
  return { id: channel.id, name: channel.name };
});

const program = Effect.gen(function* () {
  const app = yield* appInfo("@acme/mobile");
  return yield* createChannel(app.id, "preview");
});

const Live = GraphQLLive.pipe(
  Layer.provideMerge(FetchHttpClient.layer),
  Layer.provideMerge(CredentialsFromEnv),
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

### How selection works

`Eas.app().byFullName({ fullName })` does not fetch. Reading `app.name`
records that field. `Query.fn` walks the plan you return, posts **one**
document, then fills in the values. Select leaf fields: a plan that ends on
an object is a `GqlError` defect. Queries and mutations cannot share a plan.

Most EAS roots are namespaces (`account`, `app`, `build`, `updateChannel`,
...) whose fields take the arguments, so a lookup is two steps:
`Eas.account().byName({ accountName })`. A field with a required argument
is a call; a field whose arguments are all optional also reads bare.
Where a mutation shares its name with a query, the mutation gets a
`Mutation` suffix (`Eas.appMutation`).

### Errors

Every root carries the errors declared in
[`patches/graphql/00-errors.json`](patches/graphql/00-errors.json), matched
on the error's `extensions.errorCode`: `EasValidationError`,
`EasChannelAlreadyExists`, `EasExperienceNotFound`,
`EasBuildFreeTierLimitExceeded`, and the rest. Handle them with
`Effect.catchTag`. A response that is not GraphQL (an HTTP 401 with a plain
body, a proxy error page) is `GraphQLTransportError` with its `status`.

## Push

Expo publishes no OpenAPI document for its push API, so the push service is generated from the
reference page "Send notifications with the Expo Push Service", which `scripts/docs-to-openapi.ts`
reads (endpoints, the message field table, the push ticket and push receipt formats). It covers
the whole push API:

- `sendPushNotifications`: send up to 100 messages; one push ticket comes back per message and
  push token.
- `getPushNotificationReceipts`: look up the push receipts of tickets by their IDs.

### Quick start

Send a notification, then check its receipt and find push tokens to stop sending to:

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Push from "@distilled.cloud/expo/push";

const program = Effect.gen(function* () {
  const { data: tickets = [] } = yield* Push.sendPushNotifications({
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
  const { data: receipts = {} } = yield* Push.getPushNotificationReceipts({ ids });

  return Object.values(receipts).flatMap((receipt) =>
    receipt?.details?.error === "DeviceNotRegistered" && receipt.details.expoPushToken
      ? [receipt.details.expoPushToken]
      : [],
  );
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Push.PushCredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

### Errors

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

The SDK sends request bodies uncompressed and does not throttle; Expo's Node client gzips large
bodies and limits itself to 6 concurrent requests.

## Auth

- `EXPO_TOKEN`: a personal or robot access token from
  https://expo.dev/settings/access-tokens, sent as `Authorization: Bearer`.
- `EXPO_API_URL` (optional): the host, default `https://api.expo.dev`. Set
  `https://staging-api.expo.dev` for staging.

The push service needs no token until a project turns on
[enhanced push security](https://docs.expo.dev/push-notifications/sending-notifications/#additional-security).
`PushCredentialsFromEnv` sends `EXPO_TOKEN` when it is set and no header when it is not. Or build
the layer yourself:

```ts
import * as Redacted from "effect/Redacted";
import * as Push from "@distilled.cloud/expo/push";

const anonymous = Push.pushCredentials();
const withToken = Push.pushCredentials({ accessToken: Redacted.make(process.env.EXPO_TOKEN!) });
```
