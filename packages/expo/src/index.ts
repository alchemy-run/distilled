/**
 * @distilled.cloud/expo -- Expo APIs for Effect.
 *
 * Services:
 * - `eas` -- Expo Application Services (builds, submissions, updates,
 *   channels, ...), a GraphQL Query SDK. Also re-exported here.
 * - `push` -- the Expo Push Service (`@distilled.cloud/expo/push`): send push
 *   notifications and read their receipts.
 *
 * Both read the Expo access token from `EXPO_TOKEN`: EAS needs it
 * ({@link Credentials}); push sends it only when it is set
 * (`PushCredentials`).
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
