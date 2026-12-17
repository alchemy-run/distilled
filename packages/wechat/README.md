# @distilled.cloud/wechat

Effect-native SDK for WeChat's developer APIs. One service per WeChat API:

| Service | Import | API |
| --- | --- | --- |
| Official Account | `@distilled.cloud/wechat` (the package root) or `@distilled.cloud/wechat/official-account` | [WeChat Official Account API](https://developers.weixin.qq.com/doc/service/api/?lang=en) (Weixin Official Accounts Platform, `api.weixin.qq.com`) |

## Official Account

The Official Account service is generated from its
[API reference](https://developers.weixin.qq.com/doc/service/api/?lang=en).

WeChat publishes no OpenAPI document. The spec mirror
(`distilled-mirror/spec-mirror-wechat-official-account`) saves the Markdown
version of every API page of the reference, in Chinese and in English, and
`scripts/docs-to-openapi.ts` reads their parameter tables into an OpenAPI
document: the structure from the Chinese page (the reference), the
descriptions from the English one. Where the reference is wrong or
incomplete, a patch in `patches/` holds the fix and its evidence.

The service account reference is the source: every API of a subscription
account, and the ones only service accounts have. Each API is an operation,
named from WeChat's own API name (`addMaterial`, `addDraft` for `draft_add`,
`submitFreepublish` for `freepublish_submit`, `getarticlesummary`, ...).

## Installation

```bash
npm install @distilled.cloud/wechat effect
```

## Quick start

Publish an article: upload its cover, save it as a draft, publish the draft,
and read the publishing job's status.

```ts
import { readFile } from "node:fs/promises";
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as WeChat from "@distilled.cloud/wechat";

const program = (cover: Blob) =>
  Effect.gen(function* () {
    const image = yield* WeChat.addMaterial({ type: "image", media: cover });
    const draft = yield* WeChat.addDraft({
      articles: [
        {
          title: "v1.0 is out",
          content: "<p>Everything that changed in v1.0.</p>",
          thumb_media_id: image.media_id,
        },
      ],
    });
    const job = yield* WeChat.submitFreepublish({ media_id: draft.media_id ?? "" });
    return yield* WeChat.getFreepublish({ publish_id: job.publish_id ?? "" });
  });

// The AppID credentials request the access token through the HttpClient.
const Live = WeChat.CredentialsFromEnv.pipe(Layer.provideMerge(FetchHttpClient.layer));

const cover = new Blob([await readFile("cover.png")], { type: "image/png" });

program(cover).pipe(Effect.provide(Live), Effect.runPromise).then(console.log);
```

## Auth

| Variable | Meaning |
| --- | --- |
| `WECHAT_APP_ID`, `WECHAT_APP_SECRET` | The account's AppID and AppSecret. The layer requests the stable access token (`POST /cgi-bin/stable_token`) and keeps it until 5 minutes before it expires, when WeChat starts issuing the next one. |
| `WECHAT_ACCESS_TOKEN` | Instead of the AppID pair: an access token minted elsewhere (a service that holds the account's token, or a third-party platform's `authorizer_access_token`). The layer does not renew it. |
| `WECHAT_API_BASE_URL` | Optional. Default `https://api.weixin.qq.com`; another of WeChat's API hosts, such as `https://api2.weixin.qq.com`. |

The machine that requests the token has to be on the account's IP allowlist.
The layers check their configuration when they are built: no method, both
methods, or half of the AppID pair is a `ConfigError` then. A failed token
request fails the call that needed it with `TokenRequestFailed`, with WeChat's
`errcode` as `code`.

`WeChat.credentials({ appId, appSecret: Redacted.make("...") })` and
`WeChat.fromAccessToken({ accessToken: Redacted.make("...") })` build the
same layers from values.

Every API but the token APIs takes the access token in its query, as an
optional `access_token` member: the SDK fills it in from the credentials when
the call leaves it out, and a value the call passes wins. The web
authorization APIs (`snsUserInfo`, `snsAuth`) take a user's OAuth access
token there, so pass it. When a request fails in transport, the SDK replaces
the token in the `HttpClientError`'s URL with `<redacted>`, so the error does
not leak it into logs.

## Responses and errors

An operation returns the response body. WeChat answers a failure with HTTP 200
and a non-zero `errcode`; the global error codes become core's classes:

| `errcode` | Error |
| --- | --- |
| `-1` (system busy) | `ServiceUnavailable`, retried |
| `40001`, `40014`, `41001`, `42001` (invalid, missing or expired access token) | `Unauthorized` |
| `48001`, `48004` (API not authorized or banned), `40164`, `61004` (IP not on the allowlist) | `Forbidden` |
| `45011` (per-minute quota) | `TooManyRequests`, retried |

Every other code fails with `WeChatError`, whose `code` is the `errcode` and
`message` the `errmsg`. Each API's page lists its codes.

## Files

An API with a file parameter (`addMaterial`, `uploadTempMedia`,
`uploadImage`, `uploadkfheadimg`, the OCR and image APIs) sends
multipart/form-data. Pass a `Blob`, `Uint8Array` or `ArrayBuffer`. A media
download (`getMedia`, `getMaterial` for an image) answers with the file: the
operation returns its bytes as a `Uint8Array` in the default (lenient)
response validation mode.

## Not covered

- Pagination: the list APIs page with `offset` / `count` or `next_openid`, which
  the caller passes.
- The messages and events WeChat pushes to the account's server (the callback
  URL): this SDK calls the API, it does not receive.
