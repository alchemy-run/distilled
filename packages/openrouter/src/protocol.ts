/**
 * OpenRouter protocols -- the shared REST protocol, with and without a key.
 *
 *   * {@link OpenRouterProtocol}: `Authorization: Bearer <apiKey>`.
 *   * {@link OpenRouterPublicProtocol}: no key, for the operations whose
 *     `security` is empty (the speech and transcription model lists, the
 *     credit purchase guides).
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { type App, Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";
import {
  OpenRouterParseError,
  UnknownOpenRouterError,
  type OpenRouterServiceError,
} from "./errors.ts";

/** What every generated OpenRouter operation fails with besides its own errors. */
export type OpenRouterOpError =
  | OpenRouterServiceError
  | ErrorOf<typeof OpenRouterProtocol | typeof OpenRouterPublicProtocol>;

/** Context (requirements) of every operation that sends the key. */
export type OpenRouterOpContext = Credentials | HttpClient.HttpClient;

/** Context of the operations that need no key. */
export type OpenRouterPublicOpContext = HttpClient.HttpClient;

/**
 * `{ error: { code, message } }`, or the fields at the top level: a stream's
 * error events, and the problem details (`{ title, detail }`) of a credit
 * purchase.
 */
const errorEnvelope = (body: unknown) => {
  if (typeof body !== "object" || body === null) return undefined;
  const nested = (body as Record<string, unknown>).error;
  const { code, type, message, detail } = (
    typeof nested === "object" && nested !== null ? nested : body
  ) as Record<string, unknown>;
  return {
    code:
      typeof code === "string" || typeof code === "number"
        ? code
        : typeof type === "string"
          ? type
          : undefined,
    message:
      typeof message === "string" ? message : typeof detail === "string" ? detail : undefined,
  };
};

interface Target {
  readonly server?: string | undefined;
}

/** The alpha operations' routes start at the host, `/api/alpha/...`. */
const baseUrl = (apiBaseUrl: string, { server }: Target): string =>
  server === "origin" ? apiBaseUrl.replace(/\/api\/v1$/, "") : apiBaseUrl;

const failures = {
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownOpenRouterError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new OpenRouterParseError({ body, cause }),
};

const appHeaders = (app: App | undefined): Record<string, string> => ({
  ...(app?.url === undefined ? {} : { "HTTP-Referer": app.url }),
  ...(app?.title === undefined ? {} : { "X-OpenRouter-Title": app.title }),
  ...(app?.categories === undefined ? {} : { "X-OpenRouter-Categories": app.categories.join(",") }),
});

export const OpenRouterProtocol = /*@__PURE__*/ restProtocol({
  ...failures,
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds, target) => baseUrl(creds.apiBaseUrl, target),
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
    ...appHeaders(creds.app),
  }),
});

/** The credentials' API root when a layer provides them, else the default. */
const publicBaseUrl = /*@__PURE__*/ Effect.flatMap(
  /*@__PURE__*/ Effect.serviceOption(Credentials),
  (creds) =>
    Option.isSome(creds)
      ? Effect.map(creds.value, (config) => config.apiBaseUrl)
      : Effect.succeed(DEFAULT_API_BASE_URL),
);

export const OpenRouterPublicProtocol = /*@__PURE__*/ restProtocol({
  ...failures,
  credentials: publicBaseUrl,
  baseUrl,
  headers: () => ({}),
});
