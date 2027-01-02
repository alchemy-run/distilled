/**
 * Effect-native Cubicle SDK: full Linux VMs ("Boxes") for AI agents.
 *
 * @example
 * ```ts
 * import { Effect, Layer } from "effect";
 * import * as FetchHttpClient from "effect/http/FetchHttpClient";
 * import * as Cubicle from "@distilled.cloud/cubicle";
 *
 * const program = Effect.acquireUseRelease(
 *   Cubicle.createBox({ size: "small", wait: true }),
 *   (box) => Cubicle.runCommand({ box: box.id, argv: ["uname", "-a"], wake: true, wait: true }),
 *   (box) => Cubicle.deleteBox({ box: box.id }),
 * );
 *
 * const Live = Layer.mergeAll(FetchHttpClient.layer, Cubicle.CredentialsFromEnv);
 * program.pipe(Effect.provide(Live), Effect.runPromise);
 * ```
 */
export * from "./credentials.ts";
export * from "./errors.ts";
export * as T from "./traits.ts";
export {
  CubicleProtocol,
  CubiclePublicProtocol,
  type CubicleOpContext,
  type CubicleOpError,
  type CubiclePublicOpContext,
} from "./protocol.ts";
export * as Retry from "./retry.ts";
export * from "./services/cubicle.ts";
// The classes the operations raise, over the shared ones of ./errors.ts.
export { BadRequest, Conflict, Forbidden, NotFound } from "./services/cubicle.ts";
