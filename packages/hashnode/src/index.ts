/**
 * @distilled.cloud/hashnode -- Hashnode GraphQL SDK for Effect.
 *
 * Roots (`feed`, `post`, `publication`, `user`, `tag`, `me`, `publishPost`,
 * `createDraft`, ...) are lazy {@link Query} lenses generated from Hashnode's
 * GraphQL introspection schema (`https://gql-beta.hashnode.com/`). Combinators
 * (`Query.fn`, `Query.map`, `Query.filter`, `Query.flatMap`) live in
 * `@distilled.cloud/core/query`.
 *
 * @example
 * ```ts
 * import * as Effect from "effect/Effect";
 * import * as Layer from "effect/Layer";
 * import * as FetchHttpClient from "effect/http/FetchHttpClient";
 * import { Query } from "@distilled.cloud/core/query";
 * import { CredentialsFromEnv, GraphQLLive, Hashnode } from "@distilled.cloud/hashnode";
 *
 * const tagInfo = Query.fn((slug: string) => {
 *   const tag = Hashnode.tag({ slug });
 *   return { id: tag.id, name: tag.name, postsCount: tag.postsCount };
 * });
 *
 * const Live = GraphQLLive.pipe(
 *   Layer.provideMerge(FetchHttpClient.layer),
 *   Layer.provideMerge(CredentialsFromEnv),
 * );
 *
 * tagInfo("javascript").pipe(Effect.provide(Live), Effect.runPromise);
 * ```
 */
export * from "./credentials.ts";
export { Hashnode } from "./graphql.ts";
export type * from "./graphql.ts";
export { GraphQLLive, type GraphQLRequirements } from "./graphql-transport.ts";
export {
  GqlError,
  GqlTransport,
  GraphQLFailure,
  GraphQLPaginationError,
  GraphQLTransportError,
  UnknownGraphQLError,
  type GraphQLIssue,
  type QueryError,
} from "@distilled.cloud/core/graphql";
