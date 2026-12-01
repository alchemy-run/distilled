import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorEnvelope,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
/**
 * BlueskyProtocol -- the shared REST protocol instantiated for XRPC.
 *
 *   request:  `GET` (query) or `POST` (procedure) `/xrpc/<nsid>` on the
 *             session's service, with `Authorization: Bearer <accessJwt>`
 *             when the credentials hold a session, and `atproto-proxy` from
 *             the `AtprotoProxy` layer or the service's default (see
 *             `./proxy.ts`); the call's own `atprotoProxy` member wins
 *
 *   response: 2xx JSON is the payload (bytes for `getBlob`, `getRepo`, ...);
 *             a failure `{ error, message? }` maps to the operation's typed
 *             error named `error` (its `code` is the status), then the
 *             shared HTTP-status classes, then {@link UnknownBlueskyError}
 *             (its `code` is the name).
 */
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { Credentials, type Session } from "./credentials.ts";
import { BlueskyParseError, UnknownBlueskyError, type BlueskyServiceError } from "./errors.ts";
import { AtprotoProxy, BSKY_CHAT } from "./proxy.ts";

/**
 * What every generated Bluesky operation fails with besides its own errors:
 * the errors declared on the service, and the errors declared on the
 * protocol (a response that does not match its schema, a failed response
 * nothing declares, core's REST errors, and a failed sign-in).
 */
export type BlueskyOpError = BlueskyServiceError | ErrorOf<typeof BlueskyProtocol>;

/** Context (requirements) shared by every generated Bluesky operation. */
export type BlueskyOpContext = Credentials | HttpClient.HttpClient;

const str = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

/** The XRPC error name of a failed response's `{ error: "<Name>", message? }`. */
const errorName = (body: unknown): string | undefined =>
  body === null || typeof body !== "object"
    ? undefined
    : str((body as Record<string, unknown>).error);

/**
 * `{ error: "<Name>", message? }`. The typed errors are matched on the
 * name (a body matcher), so their numeric `code` is the response's status;
 * {@link UnknownBlueskyError} takes the name as its `code`.
 */
const errorEnvelope = (body: unknown, status: number): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const name = errorName(body);
  const message = str((body as Record<string, unknown>).message) ?? name;
  return name === undefined && message === undefined ? undefined : { code: status, message };
};

interface Resolved {
  readonly session: Session;
  readonly proxy: string | undefined;
}

/** The session and the `atproto-proxy` default, read on the calling fiber. */
const resolve = (defaultProxy: string | undefined) =>
  Effect.zipWith(
    Effect.flatten(Credentials),
    Effect.serviceOption(AtprotoProxy),
    (session, proxy): Resolved => ({
      session,
      proxy: Option.getOrElse(proxy, () => defaultProxy),
    }),
  );

const protocolFor = (defaultProxy: string | undefined) =>
  restProtocol({
    credentials: resolve(defaultProxy),
    baseUrl: ({ session }) => session.service,
    headers: ({ session, proxy }) => ({
      ...(session.accessJwt === undefined
        ? {}
        : { Authorization: `Bearer ${Redacted.value(session.accessJwt)}` }),
      ...(proxy === undefined ? {} : { "atproto-proxy": proxy }),
    }),
    errorEnvelope,
    unknownError: (info) =>
      new UnknownBlueskyError({ ...unknownErrorProps(info), code: errorName(info.body) }),
    parseError: ({ body, cause }) => new BlueskyParseError({ body, cause }),
  });

/** `app.bsky.*`, `com.atproto.*`, `tools.ozone.*`, `network.bsky.*`. */
export const BlueskyProtocol = /*@__PURE__*/ protocolFor(undefined);

/** `chat.bsky.*`: forwarded to Bluesky's chat service by default. */
export const BlueskyChatProtocol = /*@__PURE__*/ protocolFor(BSKY_CHAT);
