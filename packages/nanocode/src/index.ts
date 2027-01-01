/**
 * @example
 * ```ts
 * import { Effect, Layer } from "effect";
 * import * as FetchHttpClient from "effect/http/FetchHttpClient";
 * import * as Nanocode from "@distilled.cloud/nanocode";
 *
 * const program = Nanocode.createTurn({
 *   session: "docs",
 *   request_id: "first",
 *   prompt: "Summarize the README",
 *   provider: "claude",
 *   model: "claude-opus-5-5",
 * });
 *
 * const Live = Layer.mergeAll(FetchHttpClient.layer, Nanocode.CredentialsFromEnv);
 *
 * program.pipe(Effect.provide(Live), Effect.runPromise);
 * ```
 */
export * from "./credentials.ts";
export * from "./errors.ts";
export * as T from "./traits.ts";
export { NanocodeProtocol, type NanocodeOpError, type NanocodeOpContext } from "./protocol.ts";
export * as Retry from "./retry.ts";
export * from "./services/nanocode.ts";
