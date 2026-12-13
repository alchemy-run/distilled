/**
 * The Snap protocols -- the shared REST protocol, once per Snap API host.
 * Credentials are resolved from the calling fiber on every request, so a
 * refreshed token is picked up without rebuilding the layer.
 *
 * SnapchatAdsProtocol (Marketing API, https://adsapi.snapchat.com) and
 * SnapchatPublicProfileProtocol (Public Profile API,
 * https://businessapi.snapchat.com):
 *
 *   request:  `Authorization: Bearer <token>`
 *
 *   response: 2xx JSON is the payload; a non-2xx
 *             `{ request_status: "ERROR", error_code, display_message,
 *             debug_message }` body maps to the shared HTTP-status classes,
 *             with `error_code` as the code and `display_message` (else
 *             `debug_message`) as the message, then
 *             {@link UnknownSnapchatError}.
 *
 * SnapchatConversionsProtocol (Conversions API v3, https://tr.snapchat.com):
 *
 *   request:  `?access_token=<token>`
 *
 *   response: 2xx JSON is the payload; a non-2xx `{ status, reason }` body
 *             maps to the shared HTTP-status classes with `reason` as the
 *             message, then {@link UnknownSnapchatError}.
 *
 *   Snap documents the Conversions API token only as the `access_token`
 *   query parameter, so the protocol adds it to every request; a patch
 *   removes the per-operation `access_token` input member that the spec
 *   declares. The token goes in as a `Redacted` URL parameter: Effect's HTTP
 *   client sends its value and prints `<redacted>` in spans and errors.
 */

import type { EncodeArgs, ErrorOf, Protocol, ProtocolOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { SnapchatParseError, UnknownSnapchatError, type SnapchatServiceError } from "./errors.ts";

/** The Marketing (Ads) API host. */
export const ADS_BASE_URL = "https://adsapi.snapchat.com";

/** The Public Profile API host. */
export const PUBLIC_PROFILE_BASE_URL = "https://businessapi.snapchat.com";

/** The Conversions API host (the spec's production server). */
export const CONVERSIONS_BASE_URL = "https://tr.snapchat.com";

/** Context (requirements) shared by every generated Snapchat operation. */
export type SnapchatOpContext = Credentials | HttpClient.HttpClient;

const unknownError = (info: Parameters<typeof unknownErrorProps>[0]) =>
  new UnknownSnapchatError(unknownErrorProps(info));

const parseError = ({ body, cause }: { readonly body: unknown; readonly cause: unknown }) =>
  new SnapchatParseError({ body, cause });

/** `{ request_status: "ERROR", error_code: "E9001", display_message: "..." }` */
const marketingErrorEnvelope = (body: unknown) => {
  if (body === null || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const code = typeof b.error_code === "string" ? b.error_code : undefined;
  const message =
    typeof b.display_message === "string"
      ? b.display_message
      : typeof b.debug_message === "string"
        ? b.debug_message
        : undefined;
  return { code, message };
};

const bearerProtocol = (baseUrl: string) =>
  restProtocol({
    credentials: Effect.flatten(Credentials),
    baseUrl: () => baseUrl,
    headers: (creds) => ({ Authorization: `Bearer ${Redacted.value(creds.accessToken)}` }),
    errorEnvelope: marketingErrorEnvelope,
    unknownError,
    parseError,
  });

export const SnapchatAdsProtocol = /*@__PURE__*/ bearerProtocol(ADS_BASE_URL);

export const SnapchatPublicProfileProtocol = /*@__PURE__*/ bearerProtocol(PUBLIC_PROFILE_BASE_URL);

const conversionsRest = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: () => CONVERSIONS_BASE_URL,
  headers: () => ({}),
  // `{ status: "INVALID", reason: "Invalid access token" }`
  errorEnvelope: (body) => {
    if (body === null || typeof body !== "object") return undefined;
    const reason = (body as { readonly reason?: unknown }).reason;
    return typeof reason === "string" ? { message: reason } : undefined;
  },
  unknownError,
  parseError,
});

// No `call` or `stream`: `API.make` then runs encode, send and decode, so
// every request passes through `encode` below.
const snapchatConversionsProtocolMethods = {
  encode: (args: EncodeArgs) =>
    Effect.flatMap(conversionsRest.encode(args), (request) =>
      Effect.map(Effect.flatten(Credentials), (creds) =>
        HttpClientRequest.setUrlParam(request, "access_token", creds.accessToken),
      ),
    ),
  decode: conversionsRest.decode,
} satisfies Protocol<unknown, unknown>;

export const SnapchatConversionsProtocol: ProtocolOf<typeof snapchatConversionsProtocolMethods> =
  snapchatConversionsProtocolMethods;

/**
 * What every generated Snapchat operation fails with besides its own errors:
 * the errors declared on the service, and the errors declared on the
 * protocols. Nobody lists the protocols': their types carry what their code
 * fails with (a response that does not match its schema, a failed response
 * nothing declares, core's REST errors, and what resolving the credentials
 * fails with). Generated service files annotate operations with
 * `API.OperationMethod<I, O, SnapchatOpError, SnapchatOpContext>` explicitly
 * so the compiler never infers these back out of the schema generics.
 */
export type SnapchatOpError =
  | SnapchatServiceError
  | ErrorOf<typeof SnapchatAdsProtocol>
  | ErrorOf<typeof SnapchatPublicProfileProtocol>
  | ErrorOf<typeof SnapchatConversionsProtocol>;
