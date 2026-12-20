/**
 * Kalshi protocol -- the shared REST protocol, with request signing.
 *
 * Both Kalshi documents (Trade API v2 and perpetuals) are plain JSON with no
 * success envelope on one host, so both generated modules call
 * `KalshiProtocol`. When the credentials carry an API key, every request
 * gets the three `KALSHI-ACCESS-*` headers (see `signing.ts`); without one,
 * requests go out unsigned, which is enough for the public market data.
 */

import type { ErrorOf, Protocol, ProtocolOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  unknownErrorProps,
  type RestErrorEnvelope,
} from "@distilled.cloud/core/protocol-rest";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import { Credentials } from "./credentials.ts";
import { KalshiParseError, UnknownKalshiError, type KalshiServiceError } from "./errors.ts";
import { sign } from "./signing.ts";

/**
 * Kalshi's failure body. Both documents model it as `{ code, message,
 * details }` at the top level, but the API nests it under `error`:
 * `GET /markets/trades?min_ts=1703123456789` answers 400
 * `{"error":{"code":"bad_request","message":"bad request","details":"min/max
 * timestamp must be in seconds, not milliseconds"}}`. `details` carries the
 * useful part, so it joins the message.
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const outer = body as Record<string, unknown>;
  const fields =
    outer.error !== null && typeof outer.error === "object"
      ? (outer.error as Record<string, unknown>)
      : outer;
  const code = typeof fields.code === "string" ? fields.code : undefined;
  const message = typeof fields.message === "string" ? fields.message : undefined;
  const details = typeof fields.details === "string" && fields.details ? fields.details : undefined;
  return {
    code,
    message:
      message !== undefined && details !== undefined
        ? `${message}: ${details}`
        : (message ?? details),
  };
};

// A failed status becomes the class the service declares for it
// (`KalshiServiceErrors`: core's status classes), with Kalshi's code and
// message read by `errorEnvelope`.
const rest = /*@__PURE__*/ restProtocol({
  // Resolved on the calling fiber per request.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  // The signing headers depend on the request, so `encode` below adds them.
  headers: () => ({}),
  errorEnvelope,
  errorFieldsAt: "/error",
  unknownError: (info) => new UnknownKalshiError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new KalshiParseError({ body, cause }),
});

/**
 * The path Kalshi signs: the URL path from `/trade-api/v2` on, with no query
 * string (`/trade-api/v2/portfolio/balance`).
 */
const signedPath = (url: string): string => {
  if (URL.canParse(url)) return new URL(url).pathname;
  const path = url.split(/[?#]/, 1)[0] ?? "";
  return path.startsWith("/") ? path : `/${path}`;
};

const methods = {
  encode: (args) =>
    Effect.gen(function* () {
      const request = yield* rest.encode(args);
      const resolve = yield* Credentials;
      const creds = yield* resolve;
      if (creds.apiKey === undefined) return request;
      const timestamp = yield* Clock.currentTimeMillis;
      const signature = yield* sign(creds.apiKey.signingKey, {
        timestamp,
        method: request.method,
        path: signedPath(request.url),
      });
      return HttpClientRequest.setHeaders(request, {
        "KALSHI-ACCESS-KEY": creds.apiKey.keyId,
        "KALSHI-ACCESS-TIMESTAMP": String(timestamp),
        "KALSHI-ACCESS-SIGNATURE": signature,
      });
    }),
  decode: rest.decode,
} satisfies Protocol<unknown, unknown>;

/**
 * The protocol of every generated Kalshi operation. Only `encode`/`decode`
 * are exposed, so every call goes through the signing step. Typed from the
 * methods above: what they fail with, what they read.
 */
export const KalshiProtocol: ProtocolOf<typeof methods> = methods;

/**
 * What every generated Kalshi operation fails with besides its own errors:
 * the service's errors, the protocol's, and what signing fails with.
 */
export type KalshiOpError = KalshiServiceError | ErrorOf<typeof KalshiProtocol>;

/** Context (requirements) shared by every generated Kalshi operation. */
export type KalshiOpContext = Credentials | HttpClient.HttpClient;
