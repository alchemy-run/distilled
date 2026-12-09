# @distilled.cloud/telegram

Effect-native [Telegram Bot API](https://core.telegram.org/bots/api) SDK, generated from the
[Bot API reference](https://core.telegram.org/bots/api).

Telegram publishes no OpenAPI document. The spec mirror
(`distilled-mirror/spec-mirror-telegram`) saves the Markdown version of every
reference page (one per method, one per type), and
`scripts/docs-to-openapi.ts` reads their parameter and field tables into an
OpenAPI document. Where the reference is wrong or incomplete, a patch in
`patches/` holds the fix and its evidence.

Every method of the reference is an operation, with Telegram's own name
(`getMe`, `sendMessage`, `createForumTopic`, ...).

## Installation

```bash
npm install @distilled.cloud/telegram effect
```

## Quick start

Manage a forum supergroup: open a topic, make an invite link for it, and post
in it.

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Telegram from "@distilled.cloud/telegram";

const chat_id = "@my_forum";

const program = Effect.gen(function* () {
  const me = yield* Telegram.getMe({});
  const topic = yield* Telegram.createForumTopic({ chat_id, name: "Releases" });
  const invite = yield* Telegram.createChatInviteLink({ chat_id, name: "releases", member_limit: 50 });
  yield* Telegram.sendMessage({
    chat_id,
    message_thread_id: topic.message_thread_id,
    text: `Join with ${invite.invite_link}`,
  });
  return { bot: me.username, topic: topic.message_thread_id };
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Telegram.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise).then(console.log);
```

## Auth

| Variable | Meaning |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | The bot token @BotFather issues (`123456789:AAH...`). |
| `TELEGRAM_API_BASE_URL` | Optional. Default `https://api.telegram.org`; set it to use a [local Bot API server](https://github.com/tdlib/telegram-bot-api). |

The Bot API takes the token in the path of every request
(`https://api.telegram.org/bot<token>/<method>`). The layer refuses a token
that is not a bot token when it is built, so a token can't change the path.
When a request fails in transport, the SDK replaces the token in the
`HttpClientError`'s URL with `<token>`, so the error does not leak it into logs.

`Telegram.credentials({ token: Redacted.make("...") })` builds the same layer
from a value.

## Responses and errors

An operation returns the `result` of Telegram's `{ ok, result }` response. A
failure (`{ ok: false, error_code, description }`) fails with core's class for
its status: `BadRequest` ("Bad Request: chat not found"), `Unauthorized`,
`Forbidden` ("Forbidden: bot was blocked by the user"), `NotFound`,
`Conflict`, `TooManyRequests`. The `description` is the error's `message`,
and the whole envelope is its `body`. A `TooManyRequests` carries Telegram's
`retry_after` as `retryAfter`, and the default retry policy waits that long.

## Files

A method with an `InputFile` parameter (`sendPhoto`, `sendDocument`,
`setChatPhoto`, ...) sends multipart/form-data. Pass a `Blob`, `Uint8Array` or
`ArrayBuffer` to upload, or a `file_id` or HTTP URL string to send a file
Telegram already has.

A file inside another parameter (`media` and `thumbnail` of an `InputMedia`,
`InputPaidMedia`'s, `InputSticker.sticker`, an `InputProfilePhoto` or
`InputStoryContent`) takes the same forms. The SDK sends each such file as
its own part and puts `attach://<name>` in its place, as the Bot API asks
([Sending files](https://core.telegram.org/bots/api#sending-files)). The
methods that take these parameters (`sendMediaGroup`, `editMessageMedia`,
`sendPaidMedia`, `createNewStickerSet`, `postStory`, ...) always send
multipart/form-data.

```ts
const photo = new File([bytes], "cover.jpg", { type: "image/jpeg" });
yield* Telegram.sendMediaGroup({
  chat_id,
  media: [
    { type: "photo", media: photo, caption: "New release" },
    { type: "photo", media: "https://example.com/screenshot.png" },
  ],
});
```
