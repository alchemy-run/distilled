/**
 * ModalProtocol -- binary gRPC at Modal's method paths.
 *
 * Each generated operation is `POST /<package>.<Service>/<Method>`. Modal's
 * API answers JSON with 415, so the proto3 JSON body the services build is
 * transcoded to protobuf with the generated descriptors and sent as one
 * `application/grpc` frame (`@distilled.cloud/core/protocol-grpc`). Plain
 * HTTP/1.1 `fetch` works: Modal's envoy bridges it to gRPC.
 *
 * Auth is the official client headers, `x-modal-token-id` and
 * `x-modal-token-secret`, or `authorization: Bearer <jwt>` when the
 * credentials carry a bearer token (a sandbox's task command router; see
 * {@link withTaskCommandRouter}).
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { grpcProtocol } from "@distilled.cloud/core/protocol-grpc";
import {
  type RestErrorEnvelope,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";
import { descriptors } from "./descriptors.ts";
import { UnknownModalError, ModalParseError, type ModalServiceError } from "./errors.ts";

/**
 * The Python SDK version this client reports in `x-modal-client-version`.
 * Modal gates features on it (the input plane needs 1.1.3 or later), so it
 * matches the `modal` client a deployed Function's container runs
 * (`modal-client-mount-1.6.3`).
 */
export const CLIENT_VERSION = "1.6.3";

/** `CLIENT_TYPE_LIBMODAL_JS` in modal_proto. */
export const CLIENT_TYPE_LIBMODAL_JS = "8";

/** `CLIENT_TYPE_CONTAINER` in modal_proto: a call from inside a Modal container. */
export const CLIENT_TYPE_CONTAINER = "3";

/**
 * The official JS client (`modal` on npm) whose wire behavior this SDK
 * matches. Modal reads the SDK version from `x-modal-libmodal-version` as
 * `modal-js/<version>`, and refuses to create Apps for a version it can't
 * parse.
 */
export const LIBMODAL_JS_VERSION = "0.11.1";

/**
 * What every generated Modal operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, ModalOpError, ModalOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type ModalOpError =
  | ModalServiceError
  | ErrorOf<typeof ModalProtocol | typeof ModalPublicProtocol>;

/** Context (requirements) of every Modal operation that sends credentials. */
export type ModalOpContext = Credentials | HttpClient.HttpClient;

/** Context of the browser token flow, which sends no credentials. */
export type ModalPublicOpContext = HttpClient.HttpClient;

const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const message =
    typeof b.message === "string"
      ? b.message
      : typeof b.details === "string"
        ? b.details
        : undefined;
  const code = typeof b.code === "string" || typeof b.code === "number" ? b.code : undefined;
  return { code, message };
};

const clientHeaders = (clientType: string) => ({
  "x-modal-client-type": clientType,
  "x-modal-client-version": CLIENT_VERSION,
  "x-modal-libmodal-version": `modal-js/${LIBMODAL_JS_VERSION}`,
});

const failures = {
  errorEnvelope,
  // Modal's own client accepts messages up to 100 MiB (libmodal
  // `grpc.max_receive_message_length`).
  maxMessageBytes: 100 * 1024 * 1024,
  unknownError: (info: RestErrorInfo) => new UnknownModalError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new ModalParseError({ body, cause }),
};

export const ModalProtocol = /*@__PURE__*/ grpcProtocol({
  descriptors,
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    ...(creds.bearerToken !== undefined
      ? { authorization: `Bearer ${Redacted.value(creds.bearerToken)}` }
      : creds.container
        ? // The container's own socket: Modal knows the caller, no token.
          creds.authToken !== undefined
          ? { "x-modal-auth-token": Redacted.value(creds.authToken) }
          : {}
        : {
            "x-modal-token-id": Redacted.value(creds.tokenId),
            "x-modal-token-secret": Redacted.value(creds.tokenSecret),
            ...(creds.authToken !== undefined
              ? { "x-modal-auth-token": Redacted.value(creds.authToken) }
              : {}),
          }),
    ...clientHeaders(creds.container ? CLIENT_TYPE_CONTAINER : CLIENT_TYPE_LIBMODAL_JS),
  }),
  ...failures,
});

/**
 * The control-plane origin for a call that sends no credentials: the
 * credentials' `apiBaseUrl` when a layer provides them, else the default.
 */
const publicBaseUrl = /*@__PURE__*/ Effect.flatMap(
  /*@__PURE__*/ Effect.serviceOption(Credentials),
  (creds) =>
    Option.isSome(creds)
      ? Effect.map(creds.value, (config) => config.apiBaseUrl)
      : Effect.succeed(DEFAULT_API_BASE_URL),
);

export const ModalPublicProtocol = /*@__PURE__*/ grpcProtocol({
  descriptors,
  credentials: publicBaseUrl,
  baseUrl: (apiBaseUrl) => apiBaseUrl,
  headers: () => clientHeaders(CLIENT_TYPE_LIBMODAL_JS),
  ...failures,
});
