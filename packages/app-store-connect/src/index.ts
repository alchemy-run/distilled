/**
 * Effect-native App Store Connect SDK.
 *
 * The root exports what every resource shares: credentials, errors, retry
 * policies. Each resource is its own import:
 *
 * ```ts
 * import * as AppStoreConnect from "@distilled.cloud/app-store-connect";
 * import * as Apps from "@distilled.cloud/app-store-connect/apps";
 *
 * const apps = Apps.listApps({ "filter[bundleId]": ["com.example.app"] });
 * ```
 */
export * from "./credentials.ts";
export * from "./errors.ts";
export { paginateNextLink } from "./pagination.ts";
export {
  AppStoreConnectProtocol,
  type AppStoreConnectOpContext,
  type AppStoreConnectOpError,
} from "./protocol.ts";
export * as ResponseValidation from "@distilled.cloud/core/response-validation";
export * as Retry from "./retry.ts";
export * as T from "./traits.ts";
