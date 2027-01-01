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
 * import * as Connections from "@distilled.cloud/instabox/connections";
 *
 * const program = Effect.gen(function* () {
 *   const machine = yield* Machines.getMachine({ id: "my-sandbox" });
 *   const command = machine.runtime.ready
 *     ? yield* Connections.execCommand({
 *         id: machine.id,
 *         argv: ["printf", "%s\n", "Hello from Instabox"],
 *         timeoutSeconds: 10,
 *       })
 *     : null;
 *   return { state: machine.state, resources: machine.spec, command };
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
  InstaboxBootstrapProtocol,
  type InstaboxOpContext,
  type InstaboxSessionOpContext,
  type InstaboxPublicOpContext,
  type InstaboxBootstrapOpContext,
  type InstaboxBootstrapOpError,
  type InstaboxOpError,
} from "./protocol.ts";
export * as Retry from "./retry.ts";
