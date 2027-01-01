/**
 * Effect-native Instabox SDK: cloud sandboxes for code and AI agents.
 *
 * @example
 * ```ts
 * import { Effect, Layer } from "effect";
 * import * as FetchHttpClient from "effect/http/FetchHttpClient";
 * import * as Instabox from "@distilled.cloud/instabox";
 * import * as Machines from "@distilled.cloud/instabox/machines";
 * import * as Connections from "@distilled.cloud/instabox/connections";
 *
 * const program = Effect.gen(function* () {
 *   const machine = yield* Machines.getMachine({ id: "my-sandbox" });
 *   const result = yield* Connections.execCommand({ id: machine.id, cmd: "uname -a" });
 *   return result.stdout;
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
  InstaboxPublicProtocol,
  type InstaboxOpContext,
  type InstaboxOpError,
  type InstaboxPublicOpContext,
} from "./protocol.ts";
export * as Retry from "./retry.ts";
