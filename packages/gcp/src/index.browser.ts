/**
 * GCP SDK for Effect, browser entry: the same surface as `index.ts` without
 * the providers that read files.
 *
 * Per-service modules live under `@distilled.cloud/gcp/<name>_<version>`
 * (stable versions) and `@distilled.cloud/gcp/unstable/<name>_<version>`
 * (alpha, beta and preview versions); this root module exports the shared runtime
 * surface only -- importing every generated service from one barrel would
 * defeat tree-shaking across ~500 services.
 */
export * from "./credentials.browser.ts";
export * from "./errors.ts";
export * as T from "./traits.ts";
export * as Retry from "./retry.ts";
export * as Operation from "./operation.ts";
export * as Region from "./region.ts";
export * as Endpoint from "./endpoint.ts";
export { GcpProtocol, type GcpOpError, type GcpOpContext } from "./protocol.ts";
