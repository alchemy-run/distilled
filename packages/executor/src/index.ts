/**
 * @example
 * ```ts
 * import { Effect, Layer } from "effect";
 * import * as FetchHttpClient from "effect/http/FetchHttpClient";
 * import * as Executor from "@distilled.cloud/executor";
 *
 * const program = Effect.gen(function* () {
 *   const context = yield* Executor.getContext({});
 *   return yield* Executor.listApps({ organization: context.slug });
 * });
 *
 * const Live = Layer.mergeAll(FetchHttpClient.layer, Executor.CredentialsFromEnv);
 *
 * program.pipe(Effect.provide(Live), Effect.runPromise);
 * ```
 */
export * from "./credentials.ts";
export * from "./errors.ts";
export * as T from "./traits.ts";
export {
  ExecutorProtocol,
  ExecutorPublicProtocol,
  type ExecutorOpError,
  type ExecutorOpContext,
  type ExecutorPublicOpContext,
} from "./protocol.ts";
export * as Retry from "./retry.ts";
export * from "./services/executor.ts";
export { Forbidden, Unauthorized } from "./services/executor.ts";
