# @distilled.cloud/viber

Effect-native SDK for Viber's [REST Bot API](https://developers.viber.com/docs/api/rest-bot-api/)
and [Channels Post API](https://developers.viber.com/docs/tools/channels-post-api/), generated
from their reference pages.

Viber publishes no OpenAPI document. The spec mirror
(`distilled-mirror/spec-mirror-viber`) transcribes the two reference pages,
block by block, and `scripts/docs-to-openapi.ts` reads their JSON samples and
parameter tables into an OpenAPI document. Where the reference is wrong or
incomplete, a patch in `patches/` holds the fix and its evidence.

Every method of the two pages is an operation, named after Viber's method in
camelCase:

| Operation | Method | Token |
| --- | --- | --- |
| `setWebhook` | `set_webhook` | bot or Channel |
| `getAccountInfo` | `get_account_info` | bot or Channel |
| `sendMessage` | `send_message` | bot |
| `broadcastMessage` | `broadcast_message` | bot |
| `getUserDetails` | `get_user_details` | bot |
| `getOnline` | `get_online` | bot |
| `post` | `post` | Channel |

## Installation

```bash
npm install @distilled.cloud/viber effect
```

## Quick start

Post to a Channel as its super admin: the sender id is the one
`getAccountInfo` lists with the `superadmin` role.

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Viber from "@distilled.cloud/viber";

const program = Effect.gen(function* () {
  yield* Viber.setWebhook({ url: "https://example.com/viber" });
  const account = yield* Viber.getAccountInfo({});
  const admin = account.members?.find((member) => member.role === "superadmin");
  if (admin?.id === undefined) return;
  yield* Viber.post({
    from: admin.id,
    type: "picture",
    text: "v1.0 is out",
    media: "https://example.com/release.jpeg",
  });
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Viber.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

A bot sends to a subscribed user the same way:

```ts
Viber.sendMessage({
  receiver: "01234567890A=",
  sender: { name: "Release bot" },
  type: "text",
  text: "v1.0 is out",
});
```

## Auth

| Variable | Meaning |
| --- | --- |
| `VIBER_AUTH_TOKEN` | The bot's authentication token (its app key), or the Channel's token (the Channel's info screen, "Developer Tools"). |
| `VIBER_API_BASE_URL` | Optional. Default `https://chatapi.viber.com/pa`. |

Every request sends the token in the `X-Viber-Auth-Token` header. The layer
refuses an empty token, or one that is not a header value, when it is built.
`Viber.credentials({ token: Redacted.make("...") })` builds the same layer
from a value.

## Responses and errors

Viber answers every call with HTTP 200 and `{ status, status_message, ... }`.
An operation returns the whole object when `status` is 0. Any other `status`
is a failure, from the reference's
[error codes](https://developers.viber.com/docs/api/rest-bot-api/#error-codes):
`status` 2 (`invalidAuthToken`) fails with `Unauthorized`, 12
(`tooManyRequests`) with `TooManyRequests`, which the default retry policy
retries, and any other code with `ViberError`, whose `status` is the code
(6 `receiverNotSubscribed`, 10 `webhookNotSet`, ...) and whose `message` is
Viber's `status_message`.

`message_token` and `timestamp` are numbers. Viber's message tokens can be
larger than `Number.MAX_SAFE_INTEGER`, so the last digits of a token may not
survive `JSON.parse`, as in any JavaScript client.

## Callbacks

`Viber.Callback` is the TypeScript type of what Viber POSTs to your webhook:
`MessageCallback`, `SubscribedCallback`, `UnsubscribedCallback`,
`ConversationStartedCallback`, `DeliveredCallback`, `SeenCallback`,
`FailedCallback`, and `WebhookCallback` (the check `setWebhook` triggers).
Narrow it on `event`; `Viber.CallbackEvents` maps each event name to its type.
The SDK exports the types, not a decoder, so parse the body yourself.

The SDK does not verify the `X-Viber-Content-Signature` header (an HMAC-SHA256
of the body, keyed with the token). Check it before you trust a callback.

## Not covered

Keyboards and rich media messages are typed from the samples on the REST Bot
API page; the [keyboards reference](https://developers.viber.com/docs/tools/keyboards/)
is not read yet, so a button's other parameters are not typed.
