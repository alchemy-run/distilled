/**
 * @example
 * ```ts
 * import { Effect, Layer } from "effect";
 * import * as FetchHttpClient from "effect/http/FetchHttpClient";
 * import { CredentialsFromEnv } from "@distilled.cloud/depot";
 * import { getProject } from "@distilled.cloud/depot/projects";
 *
 * getProject({ projectId: "your-depot-project-id" }).pipe(
 *   Effect.provide(Layer.mergeAll(CredentialsFromEnv, FetchHttpClient.layer)),
 *   Effect.runPromise,
 * );
 * ```
 */
export * from "./credentials.ts";
export * from "./errors.ts";
export * as Retry from "./retry.ts";
