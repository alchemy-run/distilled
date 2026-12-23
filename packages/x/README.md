# @distilled.cloud/x

Effect-native [X API v2](https://docs.x.com/x-api) SDK, generated from X's own
OpenAPI description, [`https://api.x.com/2/openapi.json`](https://api.x.com/2/openapi.json).
The [X Ads API](#x-ads-api) and the [X Money API](#x-money-api) are services
of the same package, at `@distilled.cloud/x/ads` and `@distilled.cloud/x/money`.

Every operation of the spec is here, exported from the package root: posts,
users, likes, reposts, bookmarks, lists, media upload, direct messages, Chat,
search, counts, Spaces, communities, Community Notes, trends, news,
broadcasts, compliance jobs, webhooks, Account Activity and the usage
endpoints.

## Installation

```bash
npm install @distilled.cloud/x effect
```

## Quick start

Publish a post with an image, reply to it, and read the replies that mention
you.

```ts
import { readFile } from "node:fs/promises";
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as X from "@distilled.cloud/x";

const program = Effect.gen(function* () {
  const me = yield* X.getUsersMe({ user_fields: ["public_metrics"] });
  const userId = me.data!.id;

  // 1. Upload an image. The JSON body takes the file as base64.
  const image = yield* Effect.tryPromise(() => readFile("launch.png"));
  const upload = yield* X.uploadMedia({
    media: image.toString("base64"),
    media_category: "tweet_image",
  });
  const mediaId = upload.data!.id;
  yield* X.createMediaMetadata({
    id: mediaId,
    metadata: { alt_text: { text: "The launch announcement card" } },
  });

  // 2. Post it, then reply to the post to start a thread.
  const post = yield* X.createPosts({
    text: "We just launched 🚀",
    media: { media_ids: [mediaId] },
  });
  const postId = post.data!.id;
  yield* X.createPosts({
    text: "Read the changelog: https://example.com/changelog",
    reply: { in_reply_to_tweet_id: postId },
  });

  // 3. Read the latest mentions, fetching more pages as the stream needs them.
  const mentions = yield* X.getUsersMentions
    .items({ id: userId, max_results: 100, tweet_fields: ["conversation_id", "created_at"] })
    .pipe(Stream.take(200), Stream.runCollect);
  yield* Effect.log(`${mentions.length} mention(s)`);

  // 4. Like each reply to the launch post.
  for (const mention of mentions) {
    if (mention.conversation_id !== postId) continue;
    yield* X.likePost({ id: userId, tweet_id: mention.id });
  }
});

const Live = Layer.mergeAll(FetchHttpClient.layer, X.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`X_BEARER_TOKEN` is sent as `Authorization: Bearer`. It is either:

- an OAuth 2.0 user access token (Authorization Code with PKCE), which acts
  as that user: posting, liking, DMs, `/2/users/me`; or
- the app-only bearer token from the developer console, for public reads,
  streams and compliance jobs.

`X_BASE_URL` sets another API origin (default `https://api.x.com`).
`X.fromBearerToken({ bearerToken: Redacted.make(token) })` builds the same
layer from a value. A user access token expires (after 2 hours by default);
to refresh it, provide your own `X.Credentials` layer, whose effect runs on
every request. OAuth 1.0a request signing is not supported: every operation
also accepts one of the two bearer tokens.

## Pagination

Lists that answer `meta.next_token` are paginated: `.pages(input)` streams
each response and `.items(input)` streams the entries of `data`.

## Streams

The streaming endpoints (filtered stream `streamPosts`, the sample and
firehose streams, the compliance streams and `activityStream`) hold the
connection open and write one JSON object per line. Calling one returns a
stream that emits each message as X writes it. The connection closes when
the stream stops, here after 10 messages:

```ts
yield* X.streamPosts({ tweet_fields: ["created_at"] }).pipe(
  Stream.take(10),
  Stream.runForEach((message) => Effect.log(message.data?.text)),
);
```

## Errors

A failed call fails with core's status classes (`BadRequest`,
`Unauthorized`, `Forbidden`, `NotFound`, `TooManyRequests`, ...). Their
`message` is X's problem `detail`, and `body.type` the problem URL
(`https://api.x.com/2/problems/resource-not-found`). A 200 can carry
`errors` beside `data`, for example an id in a batch lookup that does not
exist.

## X Ads API

`@distilled.cloud/x/ads` is the [X Ads API v12](https://docs.x.com/x-ads-api)
(`ads-api.x.com/12`), generated from X's official Mintlify documentation
([`https://docs.x.com/x-ads-api/llms.txt`](https://docs.x.com/x-ads-api/llms.txt)).
It has its own credentials, errors and retry policy.

It covers 191 operations across Campaign Management (accounts, campaigns, line
items, funding instruments, promoted tweets, targeting criteria, batch writes),
Synchronous & Asynchronous Analytics (stats, reach, active entities, async
jobs), Creatives (cards, tweets, draft/scheduled tweets, media library),
Audiences (custom & tailored audiences, do-not-reach lists, keyword insights),
Catalog Management (product catalogs, products, product sets, scheduled feeds),
Lead Generation (lead forms, export jobs & binary downloads), and Conversion
Measurement (web, mobile, and app conversions).

### Quick start

Inspect an ads account, create a paused campaign under its first funding
instrument, stream all campaigns via cursor pagination, and pull synchronous
engagement stats.

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as XAds from "@distilled.cloud/x/ads";

const program = Effect.gen(function* () {
  const accounts = yield* XAds.listAccounts({ count: 10 });
  const accountId = accounts.data?.[0]?.id;
  if (!accountId) return;

  const funding = yield* XAds.listFundingInstruments({ account_id: accountId, count: 10 });
  const fundingInstrumentId = funding.data?.[0]?.id;
  if (!fundingInstrumentId) return;

  // 1. Create a paused campaign under the account's funding instrument.
  const created = yield* XAds.createCampaign({
    account_id: accountId,
    funding_instrument_id: fundingInstrumentId,
    name: "Spring Launch",
    daily_budget_amount_local_micro: 50_000_000,
    entity_status: "PAUSED",
  });
  const campaignId = created.data?.id;
  if (!campaignId) return;

  // 2. Stream all campaigns across cursor pages.
  const campaigns = yield* XAds.listCampaigns
    .items({ account_id: accountId, count: 200 })
    .pipe(Stream.runCollect);
  yield* Effect.log(`Loaded ${campaigns.length} campaign(s)`);

  // 3. Pull synchronous engagement metrics for the campaign.
  const stats = yield* XAds.getStats({
    account_id: accountId,
    entity: "CAMPAIGN",
    entity_ids: [campaignId],
    start_time: "2026-05-19T00:00:00Z",
    end_time: "2026-05-26T00:00:00Z",
    granularity: "TOTAL",
    metric_groups: ["ENGAGEMENT", "BILLING"],
    placement: "ALL_ON_TWITTER",
  });
  return stats;
});

const Live = Layer.mergeAll(FetchHttpClient.layer, XAds.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

### Auth

#### OAuth 1.0a (default)

`XAds.CredentialsFromEnv` reads four required secrets and an optional base URL
through Effect `Config` (honoring any installed `ConfigProvider`):

- `X_ADS_CONSUMER_KEY`
- `X_ADS_CONSUMER_SECRET`
- `X_ADS_ACCESS_TOKEN`
- `X_ADS_ACCESS_TOKEN_SECRET`
- `X_ADS_API_BASE_URL` (optional; defaults to `https://ads-api.x.com/12`)

Requests are signed fresh on every attempt (including retries) with RFC 5849
OAuth 1.0a HMAC-SHA1 via WebCrypto. You can also pass redacted values directly:

```ts
import * as Redacted from "effect/Redacted";
import * as XAds from "@distilled.cloud/x/ads";

const Auth = XAds.fromOAuth1({
  consumerKey: Redacted.make(consumerKey),
  consumerSecret: Redacted.make(consumerSecret),
  accessToken: Redacted.make(accessToken),
  accessTokenSecret: Redacted.make(accessTokenSecret),
  // Target the sandbox for sandbox-only create/delete account endpoints:
  apiBaseUrl: XAds.SANDBOX_API_BASE_URL,
});
```

#### OAuth 2.0 Bearer token

Newly created X apps can authenticate Ads API requests with an OAuth 2.0
Bearer token (`ads.read` / `ads.write`):

```ts
import * as Redacted from "effect/Redacted";
import * as XAds from "@distilled.cloud/x/ads";

const Auth = XAds.fromBearerToken({
  bearerToken: Redacted.make(bearerToken),
});
```

### Pagination

Collection endpoints that accept `cursor` and return `next_cursor` expose
`.pages(input)` and `.items(input)` streams backed by `paginateCursor`.

### Errors & rate limits

Non-2xx responses with `{ errors: [{ code, message, parameter, details }], request }`
map onto typed Effect errors:

- `InvalidParameter` (`400 INVALID_PARAMETER`) and `MissingParameter` (`400 MISSING_PARAMETER`)
- `UnauthorizedAccess` (`401 UNAUTHORIZED_ACCESS`) and `ExpiredTimestamp` (`401 EXPIRED_TIMESTAMP`)
- `MethodNotAllowed` (`405 METHOD_NOT_ALLOWED`)
- Core HTTP status errors (`BadRequest`, `Unauthorized`, `Forbidden`, `NotFound`,
  `Locked`, `TooManyRequests`, `InternalServerError`, `ServiceUnavailable`,
  `GatewayTimeout`)

`TooManyRequests`, `ServiceUnavailable`, and `InternalServerError` parse retry
wait hints from `Retry-After`, `RateLimit`, `x-account-rate-limit-reset`
(taking precedence per X Ads docs), and `x-rate-limit-reset`.

## X Money API

`@distilled.cloud/x/money` is the [X Money (X Pay) business API](https://api.money.x.com/docs),
generated from X's own OpenAPI description,
[`https://api.money.x.com/docs/openapi.yaml`](https://api.money.x.com/docs/openapi.yaml).
It has its own credentials, errors and retry policy.

It covers all 30 operations: checkout sessions, account exchanges and
accounts, customers, payments (instant charges, authorizations, captures),
refunds, payouts, disputes and evidence uploads, and settlements.

### Quick start

Send a customer to a hosted checkout, then refund the newest succeeded
payment.

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as XMoney from "@distilled.cloud/x/money";

const program = Effect.gen(function* () {
  // 1. Send a customer to a hosted checkout for one item.
  const session = yield* XMoney.createCheckoutSession({
    line_items: [{ name: "Launch tee", amount: "1999", currency: "USD", quantity: 1 }],
    success_url: "https://example.com/success",
    failure_url: "https://example.com/failure",
    reference: "order-8471",
  });
  yield* Effect.log(`Redirect the customer to ${session.url}`);

  // 2. Find the newest succeeded payment, fetching more pages as needed.
  const [payment] = yield* XMoney.listPayments
    .items({ status: "SUCCEEDED", limit: 100 })
    .pipe(Stream.take(1), Stream.runCollect);
  if (!payment?.id) return;

  // 3. Refund it in full. The SDK sends an Idempotency-Key for you.
  const refund = yield* XMoney.createRefund({ payment: payment.id, reference: "refund-8471" });
  yield* Effect.log(`Refund ${refund.id}: ${refund.status}`);
});

const Live = Layer.mergeAll(FetchHttpClient.layer, XMoney.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

### Auth

`XMONEY_API_KEY` is sent as `Authorization: Bearer`: a secret key from the
X Money for Business dashboard (Developer settings). A sandbox key
(`xmsk_test_...`) runs against test data; a live key (`xmsk_prod_...`) moves
real funds. `XMONEY_BASE_URL` sets another API origin (default
`https://api.money.x.com`). `XMoney.fromApiKey({ apiKey: Redacted.make(key) })`
builds the same layer from a value.

### Idempotency and test outcomes

Every POST that takes an `Idempotency-Key` gets a fresh UUID when you pass no
`idempotencyKey`; the SDK's retries reuse it. With a sandbox key,
`xmTestOutcome` sets the `Xm-Test-Outcome` header to force a decline, an
expiry or a dispute.

### Amounts and timestamps

The API sends 64-bit integers (amounts, fees, `created_at` and the other
epoch-millisecond times) as JSON strings, as the spec declares them, so their
types are `string`.

### Pagination

The list operations take `limit` and `starting_after`: `.pages(input)` streams
each response and `.items(input)` streams the entries of `data`, passing the
last item's `id` on until a page comes back empty or short.

### Errors

A failed call fails with core's status classes (`BadRequest`,
`Unauthorized`, `NotFound`, `Conflict`, `TooManyRequests`,
`InternalServerError`, ...). Their `message` is X Money's `message`, and
`body.code` its stable code (`INVALID_REQUEST`, `INSUFFICIENT_FUNDS`,
`IDEMPOTENCY_CONFLICT`, ...). A declined create is not an error: it returns the
payment in `DECLINED` with the cause in `last_error`.

Webhook signature verification (`xm-signature`) is not in this SDK yet.
