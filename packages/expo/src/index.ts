/**
 * @distilled.cloud/expo -- Expo APIs for Effect.
 *
 * Services:
 * - `eas` -- Expo Application Services (builds, submissions, updates,
 *   channels, ...), a GraphQL Query SDK. Also re-exported here.
 *
 * Every service authenticates with the same Expo access token
 * ({@link Credentials}, `EXPO_TOKEN`).
 *
 * @example
 * ```ts
 * import { Query } from "@distilled.cloud/core/query";
 * import { Eas } from "@distilled.cloud/expo/eas";
 *
 * const appName = Query.fn((appId: string) => Eas.app().byId({ appId }).name);
 * ```
 */
export * from "./eas.ts";
