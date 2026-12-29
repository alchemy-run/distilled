/**
 * LINE protocols -- hand-written. Every LINE API is plain JSON REST, so each
 * protocol is one `restProtocol` call from `core/protocol-rest`:
 *
 *   LineProtocol                Messaging, Insight, Audience, LIFF, Module, Shop
 *                               `Authorization: Bearer <channel access token>`
 *                               errors `{ message, details? }`
 *   ChannelAccessTokenProtocol  Channel Access Token API
 *                               no Authorization header (the channel's
 *                               credentials travel in the form body)
 *                               errors `{ error, error_description? }`
 *
 *   request:  base URL from the credentials, resolved from the calling fiber
 *             on every request. An operation the spec serves from
 *             `https://api-data.line.me` carries the server name `data`
 *             (`T.Http({ server })`) and goes to the credentials'
 *             `dataBaseUrl`.
 *
 *   response: 2xx JSON is the payload (sensitive members delivered as
 *             `Redacted`); a non-2xx body maps to the operation's typed
 *             error classes by status, then the shared HTTP-status classes,
 *             then {@link UnknownLineError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { ChannelAccessTokenEndpoint, Credentials, type Config } from "./credentials.ts";
import { LineParseError, UnknownLineError, type LineServiceError } from "./errors.ts";

/**
 * What every generated LINE operation fails with besides its own errors: the
 * errors declared on the services, and the errors declared on the protocols.
 * Nobody lists the protocols': their types carry what their code fails with.
 * Generated service files annotate operations with
 * `API.OperationMethod<I, O, LineOpError, <Context>>` explicitly so the
 * compiler never infers these back out of the schema generics.
 */
export type LineOpError =
  | LineServiceError
  | ErrorOf<typeof LineProtocol | typeof ChannelAccessTokenProtocol>;

/** Context (requirements) of every operation authenticated by a channel access token. */
export type LineOpContext = Credentials | HttpClient.HttpClient;

/**
 * Context (requirements) of the Channel Access Token API's operations. Their
 * base URL is {@link ChannelAccessTokenEndpoint}, which has a default.
 */
export type ChannelAccessTokenOpContext = HttpClient.HttpClient;

const unknownError = (info: RestErrorInfo) => new UnknownLineError(unknownErrorProps(info));

const parseError = ({ body, cause }: RestParseErrorInfo) => new LineParseError({ body, cause });

/**
 * The base URL for an operation's host: `apiBaseUrl`, or `dataBaseUrl` for
 * the operations the spec serves from `https://api-data.line.me` (named
 * `data` in scripts/convert.ts).
 */
const baseUrlFor = (
  creds: Config,
  server: string | undefined,
): string | Effect.Effect<never, SdkError> => {
  switch (server) {
    case undefined:
      return creds.apiBaseUrl;
    case "data":
      return creds.dataBaseUrl;
    default:
      // Refuses the route: the call fails with this error.
      return Effect.fail(
        new SdkError({
          message: `LINE operation runs on server "${server}", which has no base URL in the credentials`,
        }),
      );
  }
};

/** The Messaging API and every other API on a channel access token. */
export const LineProtocol = /*@__PURE__*/ restProtocol({
  // Resolved on the calling fiber per request, so a renewed token is picked
  // up without rebuilding the layer.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds, target) => baseUrlFor(creds, target.server),
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.channelAccessToken)}`,
  }),
  // `{ message, details? }` -- the factory's default envelope reads `message`.
  unknownError,
  parseError,
});

const record = (body: unknown): Record<string, unknown> | undefined =>
  body !== null && typeof body === "object" ? (body as Record<string, unknown>) : undefined;

/** The Channel Access Token API: issue, verify and revoke tokens. */
export const ChannelAccessTokenProtocol = /*@__PURE__*/ restProtocol({
  credentials: ChannelAccessTokenEndpoint,
  baseUrl: (endpoint) => endpoint.apiBaseUrl,
  headers: () => ({}),
  // `{ error, error_description? }`
  errorEnvelope: (body) => {
    const b = record(body);
    const error = typeof b?.error === "string" ? b.error : undefined;
    return {
      code: error,
      message: typeof b?.error_description === "string" ? b.error_description : error,
    };
  },
  unknownError,
  parseError,
});
