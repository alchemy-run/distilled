/**
 * @distilled.cloud/verified -- Verified SDK for Effect.
 *
 * Two APIs, each its own module generated from Verified's own description:
 *
 * - `@distilled.cloud/verified/esign`: the eSign API (envelopes, documents,
 *   recipients, signing links).
 * - `@distilled.cloud/verified/aml`: the AML API v3 (projects, persons,
 *   assessments, forms, workflows, webhooks).
 *
 * The package root holds the shared runtime: credentials, errors,
 * protocols and retry.
 *
 * @example
 * ```ts
 * import { Effect, Layer } from "effect";
 * import * as FetchHttpClient from "effect/http/FetchHttpClient";
 * import * as Verified from "@distilled.cloud/verified";
 * import * as Esign from "@distilled.cloud/verified/esign";
 *
 * const program = Effect.gen(function* () {
 *   const { uid } = yield* Esign.createEnvelopeDescriptorsDefaultEnvelope({});
 *   return yield* Esign.getEnvelope({ envelope_id: uid!.split("/").pop()! });
 * });
 *
 * const Live = Layer.provideMerge(Verified.CredentialsFromEnv, FetchHttpClient.layer);
 *
 * program.pipe(Effect.provide(Live), Effect.runPromise);
 * ```
 */
export * from "./credentials.ts";
export * from "./errors.ts";
export type { NamespaceInput } from "./namespace.ts";
export * as T from "./traits.ts";
export {
  AmlProtocol,
  EsignProtocol,
  type VerifiedOpContext,
  type VerifiedOpError,
} from "./protocol.ts";
export * as Retry from "./retry.ts";
