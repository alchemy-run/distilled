# @distilled.cloud/shopify

Effect-native Shopify Admin GraphQL SDK (`2026-10`), generated from Shopify's
official Admin GraphQL introspection schema
(`https://shopify.dev/admin-graphql-direct-proxy/2026-10`).

## Installation

```bash
npm install @distilled.cloud/shopify @distilled.cloud/core effect
```

## Quick start

```ts
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { Query } from "@distilled.cloud/core/query";
import {
  CredentialsFromEnv,
  GraphQLLive,
  Shopify,
  unwrapUserErrors,
} from "@distilled.cloud/shopify";

const listWebhooks = Query.fn(() =>
  Shopify.webhookSubscriptions({ first: 20 }).pipe(
    Query.map((sub) => ({
      id: sub.id,
      topic: sub.topic,
      uri: sub.uri,
      includeFields: sub.includeFields,
    })),
  ),
);

const createWebhook = Query.fn(() =>
  Shopify.webhookSubscriptionCreate({
    topic: "PRODUCTS_UPDATE",
    webhookSubscription: {
      uri: "https://example.com/webhooks/products-update",
      format: "JSON",
      includeFields: ["id", "title", "updated_at"],
    },
  }).pipe(
    Query.map((payload) => ({
      webhookSubscription: payload.webhookSubscription.pipe(
        Query.map((sub) => ({
          id: sub.id,
          topic: sub.topic,
          uri: sub.uri,
          includeFields: sub.includeFields,
        })),
      ),
      userErrors: payload.userErrors.pipe(
        Query.map((err) => ({ field: err.field, message: err.message })),
      ),
    })),
    Query.flatMap(unwrapUserErrors("webhookSubscriptionCreate")),
  ),
);

const program = Effect.gen(function* () {
  const existing = yield* listWebhooks();
  const created = yield* createWebhook();
  return { existing, created: created.webhookSubscription };
});

await Effect.runPromise(
  program.pipe(
    Effect.provide(GraphQLLive),
    Effect.provide(CredentialsFromEnv),
    Effect.provide(FetchHttpClient.layer),
  ),
);
```

## Auth

- `SHOPIFY_ACCESS_TOKEN` (required) — sent as `X-Shopify-Access-Token`. Always
  typed as `Redacted.Redacted<string>`.
- `SHOPIFY_SHOP` — `<shop>.myshopify.com` or `<shop>`. Builds
  `https://<shop>.myshopify.com/admin/api/2026-10/graphql.json`.
- `SHOPIFY_API_BASE_URL` (optional) — origin override (host + optional port, no
  path) for proxies or local test servers.

For multi-shop processes, provide `CredentialsFromToken` per effect:

```ts
import * as Redacted from "effect/Redacted";
import { CredentialsFromToken } from "@distilled.cloud/shopify";

const shopLayer = CredentialsFromToken({
  shop: "example-store.myshopify.com",
  accessToken: Redacted.make(process.env.SHOPIFY_ACCESS_TOKEN!),
});
```

## Workflows

### Webhook subscriptions (`includeFields`)

```ts
const updateWebhook = Query.fn((id: string) =>
  Shopify.webhookSubscriptionUpdate({
    id,
    webhookSubscription: {
      includeFields: ["id", "title", "status", "updated_at"],
    },
  }).pipe(
    Query.map((payload) => ({
      webhookSubscription: payload.webhookSubscription.pipe(
        Query.map((sub) => ({ id: sub.id, includeFields: sub.includeFields })),
      ),
      userErrors: payload.userErrors.pipe(
        Query.map((err) => ({ field: err.field, message: err.message })),
      ),
    })),
    Query.flatMap(unwrapUserErrors("webhookSubscriptionUpdate")),
  ),
);
```

### Metafield definitions

```ts
const listDefinitions = Query.fn(() =>
  Shopify.metafieldDefinitions({ ownerType: "PRODUCT", first: 25 }).pipe(
    Query.map((def) => ({
      id: def.id,
      namespace: def.namespace,
      key: def.key,
      name: def.name,
      type: def.type.name,
    })),
  ),
);

const createDefinition = Query.fn(() =>
  Shopify.metafieldDefinitionCreate({
    definition: {
      name: "Care Instructions",
      namespace: "custom",
      key: "care_instructions",
      ownerType: "PRODUCT",
      type: "single_line_text_field",
    },
  }).pipe(
    Query.map((payload) => ({
      createdDefinition: payload.createdDefinition.pipe(
        Query.map((def) => ({ id: def.id, namespace: def.namespace, key: def.key })),
      ),
      userErrors: payload.userErrors.pipe(
        Query.map((err) => ({ code: err.code, field: err.field, message: err.message })),
      ),
    })),
    Query.flatMap(unwrapUserErrors("metafieldDefinitionCreate")),
  ),
);
```

### Paginated metaobjects & handle-based upserts

```ts
import * as Stream from "effect/Stream";

const allSwatches = Query.items(
  Shopify.metaobjects({ type: "color_swatch", first: 50 }).pipe(
    Query.map((item) => ({
      id: item.id,
      handle: item.handle,
      fields: item.fields.pipe(Query.map((f) => ({ key: f.key, value: f.value }))),
    })),
  ),
);

const upsertSwatch = Query.fn((handle: string, label: string, hex: string) =>
  Shopify.metaobjectUpsert({
    handle: { type: "color_swatch", handle },
    metaobject: {
      fields: [
        { key: "label", value: label },
        { key: "hex", value: hex },
      ],
    },
  }).pipe(
    Query.map((payload) => ({
      metaobject: payload.metaobject.pipe(
        Query.map((item) => ({ id: item.id, handle: item.handle, type: item.type })),
      ),
      userErrors: payload.userErrors.pipe(
        Query.map((err) => ({ code: err.code, field: err.field, message: err.message })),
      ),
    })),
    Query.flatMap(unwrapUserErrors("metaobjectUpsert")),
  ),
);
```

`Query.items` and `Query.pages` follow `pageInfo.endCursor` until `hasNextPage`
is `false`, failing with `GraphQLPaginationError` if a cursor fails to advance.

### Idempotency keys

Mutations that take an idempotency key, such as `refundCreate` and
`inventoryAdjustQuantities`, send a new UUID each time they run. If you retry
one yourself, pass the same `idempotencyKey` on every attempt, so Shopify runs
it once:

```ts
import type { InventorySetQuantitiesInput } from "@distilled.cloud/shopify";

const setStock = Query.fn((input: InventorySetQuantitiesInput, idempotencyKey: string) =>
  Shopify.inventorySetQuantities({ input, idempotencyKey }).pipe(
    Query.map((payload) => ({
      userErrors: payload.userErrors.pipe(
        Query.map((err) => ({ code: err.code, field: err.field, message: err.message })),
      ),
    })),
    Query.flatMap(unwrapUserErrors("inventorySetQuantities")),
  ),
);
```

## Errors, throttling, and retries

- **Top-level GraphQL `errors`** (often returned with HTTP `200`) are
  classified globally into `ShopifyThrottled`, `ShopifyAccessDenied`,
  `ShopifyValidationError`, `ShopifyMaxCostExceeded`, `ShopifyShopInactive`,
  `ShopifyInternalError`, or `UnknownGraphQLError`. Mixed tags fail together as
  `GraphQLFailure`.
- **Throttling & query cost**: `GraphQLLive` parses `Retry-After` (both
  fractional/integer seconds and RFC 9110 HTTP-dates), attaches top-level
  `extensions.cost` to raw errors without clobbering existing `extensions.cost`,
  and computes leaky-bucket refill delays when Shopify omits `Retry-After`.
  HTTP `401` / `429` without GraphQL error arrays surface as
  `GraphQLTransportError` preserving Shopify's string `errors` detail and
  `retryAfter`.
- **Mutation `userErrors`**: 534 of 537 mutations report business/validation
  failures in `data.<mutation>.userErrors` (`locationActivate`,
  `locationDeactivate`, and `locationDelete` use `location*UserErrors` instead).
  Pipe through `unwrapUserErrors(operation)` to fail explicitly with
  `ShopifyUserError` (or `GraphQLParseError` on a null/malformed payload).
- **Caller-controlled retries**:
  - **Mutations are never automatically retried** by
    `@distilled.cloud/core/graphql`, and `GraphQLLive` sends mutations with
    `oneShot: true` so HTTP 307/308 redirects never replay a mutation POST.
  - Queries use `@distilled.cloud/core`'s bounded retry policy by default.
    Override per effect with `Retry.none`, `Retry.throttling`, `Retry.transient`,
    or `Retry.policy(...)`. Note that `Retry` is read from the calling fiber's
    context (apply around the effect or merge with `Layer.mergeAll`, not
    `GraphQLLive.pipe(Layer.provide(...))`), and custom backoff policies only
    honor Shopify's computed refill delay when `backoff.serverHint` is `true`
    and should set `maxRetries`.

## Generate

```sh
pnpm specs:local shopify
DISTILLED_SPECS_LOCAL=1 pnpm generate shopify
```

Conversion reads the mirrored introspection schema (`specs/spec-mirror-shopify/specs/schema.json`
or `.local` when `DISTILLED_SPECS_LOCAL=1`). Never edit `src/graphql.ts` by hand.
