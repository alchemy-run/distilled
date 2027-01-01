/**
 * Effect-native Instabox SDK with explicit API-key or session-token layers
 * and unauthenticated public discovery.
 *
 * @example
 * ```ts
 * import { Effect, Layer } from "effect";
 * import * as FetchHttpClient from "effect/http/FetchHttpClient";
 * import * as Instabox from "@distilled.cloud/instabox";
 * import * as Machines from "@distilled.cloud/instabox/machines";
 *
 * const program = Effect.gen(function* () {
 *   const machine = yield* Machines.getMachine({ id: "my-sandbox" });
 *   return machine.state;
 * });
 *
 * const Live = Layer.mergeAll(FetchHttpClient.layer, Instabox.CredentialsFromEnv);
 * program.pipe(Effect.provide(Live), Effect.runPromise);
 * ```
 */
export * from "./credentials.ts";
export * from "./errors.ts";
export * as T from "./traits.ts";
export {
  InstaboxProtocol,
  InstaboxSessionProtocol,
  InstaboxPublicProtocol,
  type InstaboxOpContext,
  type InstaboxSessionOpContext,
  type InstaboxPublicOpContext,
  type InstaboxOpError,
} from "./protocol.ts";
export * as Retry from "./retry.ts";
