# @distilled.cloud/pinterest

Effect-native [Pinterest API v5](https://developers.pinterest.com/docs/api/v5/)
SDK, generated from Pinterest's own OpenAPI description,
[`pinterest/api-description` `v5/openapi.json`](https://github.com/pinterest/api-description/tree/main/v5).

Every operation of the spec is here, exported from the package root: the user
account and its analytics, boards and board sections, Pins and Pin
analytics, media uploads, ad accounts, campaigns, ad groups, ads and their
analytics, audiences, conversions, catalogs, businesses, search, trends and
the rest. The two OAuth token routes are left out (see Auth).

## Installation

```bash
npm install @distilled.cloud/pinterest effect
```

## Quick start

Pin an image to a board, then read the account's analytics for the last
week.

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Pinterest from "@distilled.cloud/pinterest";

const program = Effect.gen(function* () {
  const account = yield* Pinterest.getUserAccount({});
  yield* Effect.log(`Signed in as ${account.username}`);

  // 1. Find the board to pin to, fetching more pages as the stream needs them.
  const boards = yield* Pinterest.listBoards
    .items({ page_size: 100 })
    .pipe(Stream.runCollect);
  const board = boards.find((b) => b.name === "Launches") ?? boards[0];

  // 2. Create an image Pin from a public URL.
  const pin = yield* Pinterest.createPin({
    board_id: board.id,
    title: "We just launched",
    description: "Read the changelog",
    link: "https://example.com/changelog",
    media_source: { source_type: "image_url", url: "https://example.com/launch.png" },
  });
  yield* Effect.log(`Created Pin ${pin.id}`);

  // 3. Read impressions and saves for the last 7 days.
  const day = (offset: number) =>
    new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);
  const analytics = yield* Pinterest.getUserAccountAnalytics({
    start_date: day(7),
    end_date: day(0),
    metric_types: ["IMPRESSION", "SAVE"],
  });
  yield* Effect.log(analytics.all?.summary_metrics);
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Pinterest.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`PINTEREST_ACCESS_TOKEN` is sent as `Authorization: Bearer`. It is an OAuth
2.0 access token: a user access token from the authorization code flow (it
acts as that user), a client credentials token for the ad and catalog reads
that accept one, or the conversion access token from Ads Manager for the
conversion events endpoints.

`PINTEREST_BASE_URL` sets another API origin (default
`https://api.pinterest.com`; the SDK adds `/v5`). Apps on trial access use
the sandbox, `Pinterest.SANDBOX_BASE_URL` (`https://api-sandbox.pinterest.com`).
`Pinterest.fromAccessToken({ accessToken: Redacted.make(token) })` builds
the same layer from a value.

The token exchange (`POST /oauth/token`, code exchange and refresh) and
`POST /oauth/token/revoke` authenticate with HTTP Basic (the app's client id
and secret), while every other route takes the bearer token, so the SDK
leaves them out. Run the exchange with your OAuth client. An access token
expires after 30 days; to refresh it, provide your own
`Pinterest.Credentials` layer, whose effect runs on every request.

## Pagination

Lists that answer `{ items, bookmark }` are paginated: `.pages(input)`
streams each response and `.items(input)` streams the entries of `items`,
passing `bookmark` back until it is null.

## Video Pins

A video Pin takes three steps. `createMedia({ media_type: "video" })`
returns an `upload_url` and `upload_parameters` for a multipart POST to a
storage host outside the API; send the file there with your HTTP client.
`getMedia({ media_id })` then reports the upload's `status`, and once it is
`succeeded`, `createPin` takes
`media_source: { source_type: "video_id", media_id, cover_image_url }`.

## Errors

Pinterest answers a failed call with `{ code, message }`. 400, 403, 404, 409
and 422 fail with this package's `BadRequest`, `Forbidden`, `NotFound`,
`Conflict` and `UnprocessableEntity`, which carry that `code` and `message`;
401, 429 and the 5xx fail with core's `Unauthorized`, `TooManyRequests` and
server error classes.
