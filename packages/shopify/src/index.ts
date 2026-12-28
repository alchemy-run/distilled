/**
 * @distilled.cloud/shopify -- Shopify Admin GraphQL SDK (2026-10) for Effect.
 *
 * Roots (`webhookSubscriptions`, `metafieldDefinitions`, `metaobjects`,
 * `webhookSubscriptionCreate`, `metaobjectUpsert`, ...) are lazy {@link Query}
 * lenses. Combinators (`Query.fn`, `Query.map`, `Query.filter`, `Query.flatMap`,
 * `Query.pages`, `Query.items`) live in `@distilled.cloud/core/query`.
 *
 * @example
 * ```ts
 * import * as Effect from "effect/Effect";
 * import * as FetchHttpClient from "effect/http/FetchHttpClient";
 * import { Query } from "@distilled.cloud/core/query";
 * import {
 *   CredentialsFromEnv,
 *   GraphQLLive,
 *   Shopify,
 * } from "@distilled.cloud/shopify";
 *
 * const listWebhooks = Query.fn(() =>
 *   Shopify.webhookSubscriptions({ first: 20 }).pipe(
 *     Query.map((sub) => ({
 *       id: sub.id,
 *       topic: sub.topic,
 *       uri: sub.uri,
 *       includeFields: sub.includeFields,
 *     })),
 *   ),
 * );
 *
 * await Effect.runPromise(
 *   listWebhooks().pipe(
 *     Effect.provide(GraphQLLive),
 *     Effect.provide(CredentialsFromEnv),
 *     Effect.provide(FetchHttpClient.layer),
 *   ),
 * );
 * ```
 */
export {
  parseShopifyCost,
  throttleRetrySeconds,
  type ShopifyCostInfo,
  type ShopifyThrottleStatus,
} from "./cost.ts";
export {
  check,
  Credentials,
  CredentialsFromEnv,
  CredentialsFromToken,
  DEFAULT_API_VERSION,
  graphqlUrl,
  type Config,
  type CredentialsInput,
} from "./credentials.ts";
export {
  Shopify,
  ShopifyAccessDenied,
  ShopifyInternalError,
  ShopifyMaxCostExceeded,
  ShopifyShopInactive,
  ShopifyThrottled,
  ShopifyValidationError,
} from "./graphql.ts";
export type * from "./graphql.ts";
export { GraphQLLive, type GraphQLRequirements } from "./graphql-transport.ts";
export * as Retry from "./retry.ts";
export { ShopifyUserError, unwrapUserErrors, type ShopifyUserErrorEntry } from "./user-errors.ts";
export {
  GqlError,
  GqlTransport,
  GraphQLFailure,
  GraphQLPaginationError,
  GraphQLParseError,
  GraphQLTransportError,
  UnknownGraphQLError,
  type GraphQLIssue,
  type QueryError,
} from "@distilled.cloud/core/graphql";
