# @distilled.cloud/tiktok

Effect-native TikTok Open API v2 SDK (`https://open.tiktokapis.com`), generated from the official [TikTok Open API v2 documentation](https://developers.tiktok.com/docs/en/get-started).

Covers Content Posting API v2, Display API v2, Login Kit / OAuth 2.0, Data Portability API v2, Research API v2, and Commercial Content API v2, plus a typed chunked `FILE_UPLOAD` helper (`@distilled.cloud/tiktok/Upload`).

## Installation

```bash
npm install @distilled.cloud/tiktok effect
```

## Quick start

```ts
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Tiktok from "@distilled.cloud/tiktok";

const program = Effect.gen(function* () {
  const user = yield* Tiktok.getUserInfo({
    fields: "open_id,union_id,display_name,avatar_url",
  });
  const creator = yield* Tiktok.queryCreatorInfo({});
  const post = yield* Tiktok.initVideoPublish({
    post_info: {
      title: "Hello from Effect",
      privacy_level: "SELF_ONLY",
      brand_content_toggle: false,
      brand_organic_toggle: false,
    },
    source_info: {
      source: "PULL_FROM_URL",
      video_url: "https://example.verified.domain.com/video.mp4",
    },
  });
  return { user, creator, post };
});

const Live = Tiktok.CredentialsFromEnv.pipe(Layer.provideMerge(FetchHttpClient.layer));

program.pipe(Effect.provide(Live), Effect.runPromise);
```

### Uploading a local video file (`FILE_UPLOAD`)

When initializing a post or draft with `source_info.source = "FILE_UPLOAD"`, send the video bytes to the returned `upload_url` via `@distilled.cloud/tiktok/Upload`:

```ts
import * as Effect from "effect/Effect";
import * as Tiktok from "@distilled.cloud/tiktok";
import * as Upload from "@distilled.cloud/tiktok/Upload";

const uploadAndPublish = (bytes: Uint8Array) =>
  Effect.gen(function* () {
    const init = yield* Tiktok.initVideoPublish({
      post_info: {
        title: "Uploaded video",
        privacy_level: "SELF_ONLY",
        brand_content_toggle: false,
        brand_organic_toggle: false,
      },
      source_info: {
        source: "FILE_UPLOAD",
        video_size: bytes.byteLength,
        chunk_size: bytes.byteLength,
        total_chunk_count: 1,
      },
    });
    const uploadUrl = init.data?.upload_url;
    if (uploadUrl) {
      yield* Upload.uploadVideoFile({
        uploadUrl,
        data: bytes,
        contentType: "video/mp4",
      });
    }
    return yield* Tiktok.fetchPublishStatus({
      publish_id: init.data!.publish_id!,
    });
  });
```

## Auth

`Tiktok.CredentialsFromEnv` reads through Effect `Config` (`@distilled.cloud/core/config`) and supports three authentication modes:

- **Static access token**: `TIKTOK_ACCESS_TOKEN` (sent as `Authorization: Bearer <token>`), or `Tiktok.fromAccessToken({ accessToken: Redacted.make(...) })`.
- **OAuth 2.0 refresh token**: `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, and `TIKTOK_REFRESH_TOKEN`, or `Tiktok.fromRefreshToken({ clientKey, clientSecret, refreshToken })`. Refreshes via the generated `createOAuthToken` operation, caches with `@distilled.cloud/core/token-cache`, and tracks rotated refresh tokens returned by TikTok.
- **OAuth 2.0 client credentials**: `TIKTOK_CLIENT_KEY` and `TIKTOK_CLIENT_SECRET` (without `TIKTOK_REFRESH_TOKEN`), or `Tiktok.fromClientCredentials({ clientKey, clientSecret })` for Research API, Commercial Content API, and Commercial Music Library endpoints.
- Optional `TIKTOK_API_BASE_URL` (default `https://open.tiktokapis.com`).

OAuth token exchange and revocation (`createOAuthToken`, `revokeOAuthToken`) require no `Credentials` layer (`HttpClient` only).

## Error handling

TikTok Open API v2 frequently returns HTTP `200` with a non-`"ok"` `error.code` in the JSON body. `TiktokProtocol` inspects `error.code` on both 2xx and non-2xx responses and maps documented error codes to typed `Schema.TaggedError` classes (`AccessTokenInvalid`, `ScopeNotAuthorized`, `UnauditedClientCanOnlyPostToPrivateAccounts`, `UrlOwnershipUnverified`, `SpamRiskTooManyPosts`, `ReachedActiveUserCap`, `TooManyRequests`, `InternalServerError`, and `TiktokApiError` for any other non-`"ok"` code).
