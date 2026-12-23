/**
 * Google SDK for Effect.
 *
 * Per-service modules live under `@distilled.cloud/google/<name>_<version>`
 * (stable versions) and `@distilled.cloud/google/unstable/<name>_<version>`
 * (alpha, beta and preview versions); this root module exports the shared runtime
 * surface only -- importing every generated service from one barrel would
 * defeat tree-shaking across ~500 services.
 */
export * from "./credentials.ts";
export * from "./errors.ts";
export * as T from "./traits.ts";
export * as Retry from "./retry.ts";
export * as Region from "./region.ts";
export * as Endpoint from "./endpoint.ts";
export * as ResumableUpload from "./resumable-upload.ts";
export {
  GcpProtocol,
  GcpPublicProtocol,
  type GcpOpError,
  type GcpOpContext,
  type GcpPublicOpContext,
} from "./protocol.ts";
