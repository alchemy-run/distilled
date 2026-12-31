import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorEnvelope,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  AppStoreConnectParseError,
  UnknownAppStoreConnectError,
  type AppStoreConnectServiceError,
} from "./errors.ts";

/** What every operation can fail with: the service's errors and the protocol's. */
export type AppStoreConnectOpError =
  | AppStoreConnectServiceError
  | ErrorOf<typeof AppStoreConnectProtocol>;

/** What every operation needs. */
export type AppStoreConnectOpContext = Credentials | HttpClient.HttpClient;

/** `{ errors: [{ code, title, detail }] }` -> `{ code, message }` of the first entry. */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  const first = (body as { errors?: ReadonlyArray<Record<string, unknown>> } | null)?.errors?.[0];
  if (first === undefined || first === null) return undefined;
  const text = (value: unknown) => (typeof value === "string" ? value : undefined);
  return { code: text(first.code), message: text(first.detail) ?? text(first.title) };
};

/** JSON over REST with a signed JWT as the bearer token. */
export const AppStoreConnectProtocol = /*@__PURE__*/ restProtocol({
  credentials: Credentials,
  baseUrl: (credentials) => credentials.apiBaseUrl,
  headers: (credentials) => ({
    Authorization: `Bearer ${Redacted.value(credentials.token)}`,
  }),
  errorEnvelope,
  unknownError: (info) => new UnknownAppStoreConnectError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new AppStoreConnectParseError({ body, cause }),
});
