# @distilled.cloud/line

Effect-native [LINE Messaging API](https://developers.line.biz/en/docs/messaging-api/)
SDK, generated from LINE's own OpenAPI documents,
[`line/line-openapi`](https://github.com/line/line-openapi), the source of
LINE's official SDKs.

One module per LINE API, 111 operations in all:

| Module | Import | Operations |
| --- | --- | --- |
| Messaging API | `@distilled.cloud/line` (or `/messaging`) | 75: reply, push, multicast, narrowcast and broadcast; message content; profiles, followers, groups and rooms; quotas and delivery counts; rich menus; webhook settings; coupons; memberships; LINE notification messages |
| Channel access token | `@distilled.cloud/line/channel_access_token` | 8: issue, verify and revoke short-lived, v2.1 and stateless tokens |
| Insight | `@distilled.cloud/line/insight` | 7: followers, demographics, message delivery and event statistics, rich menu statistics |
| Audience | `@distilled.cloud/line/audience` | 12: audiences by user ids, file upload, clicks and impressions |
| LIFF | `@distilled.cloud/line/liff` | 4: LIFF apps |
| Module | `@distilled.cloud/line/module` | 4: module channels and chat control |
| Shop | `@distilled.cloud/line/shop` | 1: mission stickers |

LINE's `webhook.yml` holds the webhook event objects only, served by no
API, and `module-attach.yml` is a partner endpoint on `manager.line.biz`
with HTTP Basic auth; neither is generated.

## Installation

```bash
npm install @distilled.cloud/line effect
```

## Quick start

Push a message to a user, then count the account's followers.

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Line from "@distilled.cloud/line";
import * as Insight from "@distilled.cloud/line/insight";

const program = Effect.gen(function* () {
  const bot = yield* Line.getBotInfo({});
  yield* Effect.log(`Sending as ${bot.displayName} (${bot.basicId})`);

  // 1. Push a text message and a sticker. The SDK sends a retry key, so a
  //    retried push is delivered once.
  const sent = yield* Line.pushMessage({
    to: "U4af4980629...",
    messages: [
      { type: "text", text: "Your order has shipped." },
      { type: "sticker", packageId: "446", stickerId: "1988" },
    ],
  });
  yield* Effect.log(`Sent ${sent.sentMessages.map((m) => m.id).join(", ")}`);

  // 2. Every follower's user id, fetching more pages as the stream needs them.
  const followers = yield* Line.getFollowers.items({ limit: 1000 }).pipe(Stream.runCollect);
  yield* Effect.log(`${followers.length} followers`);

  // 3. Yesterday's follower statistics (dates are yyyyMMdd, UTC+9).
  const yesterday = new Date(Date.now() + 9 * 3_600_000 - 86_400_000)
    .toISOString()
    .slice(0, 10)
    .replaceAll("-", "");
  const stats = yield* Insight.getNumberOfFollowers({ date: yesterday });
  yield* Effect.log(`${stats.followers} friends, ${stats.blocks} blocks`);
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Line.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`LINE_CHANNEL_ACCESS_TOKEN` is sent as `Authorization: Bearer` on every
operation but those of the Channel Access Token API. Any channel access
token works: long-lived (issued in the LINE Developers Console),
short-lived, v2.1 or stateless. `Line.fromChannelAccessToken({
channelAccessToken: Redacted.make(token) })` builds the same layer from a
value. A token that expires is renewed by your own `Line.Credentials` layer,
whose effect runs on every request.

Most operations go to `https://api.line.me`. Those LINE serves from
`https://api-data.line.me` (message content, rich menu images, the
audience file uploads) go to the data host. `LINE_API_BASE_URL` and
`LINE_API_DATA_BASE_URL` set other origins, for a mock server.

The Channel Access Token API takes the channel's credentials in the request
(its id and secret, or a JWT signed with the channel's assertion signing
key) and sends no `Authorization` header, so it needs no credentials layer:

```ts
import * as Token from "@distilled.cloud/line/channel_access_token";

const { access_token, expires_in } = yield* Token.issueStatelessChannelToken({
  body: {
    grant_type: "client_credentials",
    client_id: channelId,
    client_secret: Redacted.make(channelSecret),
  },
});
```

`Line.channelAccessTokenEndpoint({ apiBaseUrl })` sends those calls to
another origin. Secrets (`client_secret`, `client_assertion`, tokens) are
`Redacted` in responses and accept `string | Redacted` in requests.

## Retry key

`pushMessage`, `multicast`, `narrowcast` and `broadcast` send an
`X-Line-Retry-Key`: the SDK makes one UUID per call and sends the same one on
every retry, so LINE runs the request once
([Retrying a failed API request](https://developers.line.biz/en/docs/messaging-api/retrying-api-request/)).
Pass `xLineRetryKey` to choose it, for example to retry across processes.
When an earlier attempt was accepted but its answer was lost, the retry
fails with `Conflict` (409), and the message was sent.

## Binary content

`getMessageContent`, `getMessageContentPreview` and `getRichMenuImage`
answer `{ body, contentType }`, where `body` is a stream of the bytes.
`setRichMenuImage` takes the image as `body` (a `Blob`, `Uint8Array`,
`ArrayBuffer`, string or byte stream) and its `contentType` (`image/jpeg`
or `image/png`). The audience uploads by file
(`createAudienceForUploadingUserIds`, `addUserIdsToAudience`) take `file`
as a `Blob`, `Uint8Array` or `ArrayBuffer`; LINE asks for `text/plain`, so
pass `new Blob([ids], { type: "text/plain" })`.

## Pagination

Lists that answer a `next` token are paginated (`getFollowers`,
`getGroupMembersIds`, `getRoomMembersIds`, `getJoinedMembershipUsers`,
`listCoupon`, `getAggregationUnitNameList`, and `getModules` in `module`):
`.pages(input)` streams each response and `.items(input)` the entries,
passing `next` back as `start` until it is absent.

## Errors

The Messaging API answers a failed call with `{ message, details? }`, the
Channel Access Token API with `{ error, error_description? }`. The statuses
each operation declares (400, 403, 404, 409, 422) fail with the module's
`BadRequest`, `Forbidden`, `NotFound`, `Conflict` and `UnprocessableEntity`;
401, 429 and the 5xx fail with core's `Unauthorized`, `TooManyRequests` and
server error classes, and any other status with `UnknownLineError`.
