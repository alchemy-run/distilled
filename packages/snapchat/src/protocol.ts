import type { EncodeArgs, ErrorOf, Protocol, ProtocolOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
/**
 * SnapchatConversionsProtocol -- the shared REST protocol instantiated for
 * the Snap Conversions API v3, plus the access token in the query string.
 *
 *   request:  base URL https://tr.snapchat.com (the spec's production
 *             server), then `?access_token=<token>` from the credentials,
 *             resolved from the calling fiber on every request
 *
 *   response: 2xx JSON is the payload; a non-2xx `{ status, reason }` body
 *             maps to the shared HTTP-status classes with `reason` as the
 *             message, then {@link UnknownSnapchatError}.
 *
 * Snap documents the token only as the `access_token` query parameter, so
 * the protocol adds it to every request; a patch removes the per-operation
 * `access_token` input member that the spec declares. The token goes in as
 * a `Redacted` URL parameter: Effect's HTTP client sends its value and
 * prints `<redacted>` in spans and errors.
 */
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import { Credentials } from "./credentials.ts";
import { SnapchatParseError, UnknownSnapchatError, type SnapchatServiceError } from "./errors.ts";

/** The Conversions API host (the spec's production server). */
export const CONVERSIONS_BASE_URL = "https://tr.snapchat.com";

/** Context (requirements) shared by every generated Snapchat operation. */
export type SnapchatOpContext = Credentials | HttpClient.HttpClient;

const rest = /*@__PURE__*/ restProtocol({
  // Resolved on the calling fiber per request, so a refreshed token is picked
  // up without rebuilding the layer.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: () => CONVERSIONS_BASE_URL,
  headers: () => ({}),
  // `{ status: "INVALID", reason: "Invalid access token" }`
  errorEnvelope: (body) => {
    if (body === null || typeof body !== "object") return undefined;
    const reason = (body as { readonly reason?: unknown }).reason;
    return typeof reason === "string" ? { message: reason } : undefined;
  },
  unknownError: (info) => new UnknownSnapchatError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new SnapchatParseError({ body, cause }),
});

// No `call` or `stream`: `API.make` then runs encode, send and decode, so
// every request passes through `encode` below.
const snapchatConversionsProtocolMethods = {
  encode: (args: EncodeArgs) =>
    Effect.flatMap(rest.encode(args), (request) =>
      Effect.map(Effect.flatten(Credentials), (creds) =>
        HttpClientRequest.setUrlParam(request, "access_token", creds.accessToken),
      ),
    ),
  decode: rest.decode,
} satisfies Protocol<unknown, unknown>;

export const SnapchatConversionsProtocol: ProtocolOf<typeof snapchatConversionsProtocolMethods> =
  snapchatConversionsProtocolMethods;

/**
 * What every generated Snapchat operation fails with besides its own errors:
 * the errors declared on the service, and the errors declared on the
 * protocol. Nobody lists the protocol's: its type carries what its code fails
 * with (a response that does not match its schema, a failed response nothing
 * declares, core's REST errors, and what resolving the credentials fails
 * with). Generated service files annotate operations with
 * `API.OperationMethod<I, O, SnapchatOpError, SnapchatOpContext>` explicitly
 * so the compiler never infers these back out of the schema generics.
 */
export type SnapchatOpError = SnapchatServiceError | ErrorOf<typeof SnapchatConversionsProtocol>;
