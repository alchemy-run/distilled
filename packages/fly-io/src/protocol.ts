/**
 * Fly.io protocols -- Machines REST, UI-EX REST (MPG), and Sprites REST. The
 * GraphQL API is a Query SDK (`./GraphQL`, src/graphql-transport.ts).
 *
 * Machines (`FlyIoProtocol`) is a plain bearer-token JSON API at
 * `api.machines.dev` (routes carry the `/v1` prefix). MPG (`FlyApiProtocol`) is the same token against
 * `https://api.fly.io`.
 *
 * Sprites (`SpritesProtocol`) sends the {@link SpritesCredentials} token as
 * `Authorization: Bearer` at `https://api.sprites.dev/v1`. The Sprites API
 * rejects a Fly token, and the protocol never mints a Sprites token.
 */

import { InternalServerError, isRetryableServerStatus } from "@distilled.cloud/core/errors";
import type {
  DecodeArgs,
  EncodeArgs,
  ErrorOf,
  Protocol,
  ProtocolOf,
} from "@distilled.cloud/core/protocol";
import {
  buildRequest,
  mapKeys,
  matchTypedError,
  responseErrorFields,
} from "@distilled.cloud/core/protocol-http";
import {
  declaredStatusClass,
  readBinaryResponse,
  restProtocol,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unwrapRedactedDeep,
  validateSuccess,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import { parseRetryAfterForStatus } from "@distilled.cloud/core/retry-after";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import {
  ApiBaseUrl,
  Credentials,
  DEFAULT_FLY_API_BASE_URL,
  DEFAULT_SPRITES_API_BASE_URL,
  SpritesCredentials,
} from "./credentials.ts";
import {
  FlyIoParseError,
  SpritesNotEnabled,
  UnknownFlyIoError,
  type FlyIoServiceError,
} from "./errors.ts";

/**
 * What every generated Machines and MPG operation fails with besides its
 * own errors: the service's errors, the protocol's, and what resolving the
 * credentials fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, FlyIoOpError, FlyIoOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type FlyIoOpError =
  | FlyIoServiceError
  | ErrorOf<typeof FlyIoProtocol | typeof FlyApiProtocol | typeof FlyIoPublicProtocol>;

/** Context (requirements) shared by Machines / MPG operations. */
export type FlyIoOpContext = Credentials | HttpClient.HttpClient;

/** Context of the Machines operations that send no credentials. */
export type FlyIoPublicOpContext = HttpClient.HttpClient;

/**
 * What every generated Sprites operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with.
 */
export type SpritesOpError =
  | FlyIoServiceError
  | ErrorOf<typeof SpritesProtocol | typeof SpritesExecProtocol>;
export type SpritesOpContext = SpritesCredentials | HttpClient.HttpClient;

/** API version header sent unconditionally by {@link SpritesV2Protocol}. */
export const SPRITES_V2_API_VERSION = "2026-12-01";

/**
 * What every generated Sprites 2.0 (`./sprites-v2`) operation fails with
 * besides its own errors: the service's errors, the protocol's, and what
 * resolving {@link SpritesCredentials} fails with.
 */
export type SpritesV2OpError = FlyIoServiceError | ErrorOf<typeof SpritesV2Protocol>;

const flyErrorEnvelope = (body: unknown) => {
  if (body === null || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const errors = b.errors as Record<string, unknown> | undefined;
  const detail = errors && typeof errors.detail === "string" ? errors.detail : undefined;
  return {
    message:
      typeof b.error === "string" ? b.error : typeof b.message === "string" ? b.message : detail,
  };
};

const str = (value: unknown): string | undefined =>
  typeof value === "string" && value.length > 0 ? value : undefined;

const codeVal = (value: unknown): string | number | undefined =>
  typeof value === "number" ? (Number.isFinite(value) ? value : undefined) : str(value);

const formatErrorValue = (value: unknown): string | undefined => {
  if (typeof value === "string") return value.length > 0 ? value : undefined;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value === null || value === undefined) return undefined;
  if (typeof value === "object") {
    try {
      const serialized = JSON.stringify(value);
      return serialized && serialized.length > 0 ? serialized : undefined;
    } catch {
      return undefined;
    }
  }
  return undefined;
};

/** Message and code from each Sprites error shape in the spec (MessageError, Error, ErrorList, ChangesetError, Problem). */
const spritesErrorEnvelope = (body: unknown): { message?: string; code?: string | number } => {
  if (body === null || typeof body !== "object") return {};
  const b = body as Record<string, unknown>;
  const nested =
    b.error !== null && typeof b.error === "object"
      ? (b.error as Record<string, unknown>)
      : undefined;
  const errors = b.errors;
  const listed = Array.isArray(errors)
    ? errors
        .map(formatErrorValue)
        .filter((part): part is string => part !== undefined)
        .join("; ")
    : errors !== null && typeof errors === "object"
      ? (() => {
          const record = errors as Record<string, unknown>;
          const detail = str(record.detail);
          const fields = Object.entries(record)
            .filter(([field]) => field !== "detail")
            .flatMap(([field, messages]) => {
              const formatted = Array.isArray(messages)
                ? messages
                    .map(formatErrorValue)
                    .filter((part): part is string => part !== undefined)
                    .join(", ")
                : formatErrorValue(messages);
              return formatted !== undefined && formatted.length > 0
                ? [`${field}: ${formatted}`]
                : [];
            });
          return [detail, ...fields].filter((part): part is string => Boolean(part)).join("; ");
        })()
      : undefined;
  return {
    message:
      str(nested?.message) ??
      str(b.message) ??
      str(b.detail) ??
      str(listed) ??
      str(b.title) ??
      str(b.error),
    code: codeVal(nested?.code) ?? codeVal(b.code) ?? (str(b.message) ? str(b.error) : undefined),
  };
};

const resolveFlyCreds = /*@__PURE__*/ Effect.gen(function* () {
  const resolve = yield* Credentials;
  return yield* resolve;
});

/**
 * Per-call signal that this Machines request is the Fly Machine itself
 * (unix socket `/.fly/api`). Org tokens stay on {@link Credentials} for
 * GetSecret in the same process; this service only changes headers:
 * omit `Authorization`, send `Connection: close`.
 */
export class MachineIdentity
  extends /*@__PURE__*/ Context.Service<MachineIdentity, true>()("FlyIoMachineIdentity") {}

const flyFailures = {
  errorEnvelope: flyErrorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownFlyIoError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new FlyIoParseError({ body, cause }),
};

const FlyIoProtocolRest = /*@__PURE__*/ restProtocol({
  credentials: resolveFlyCreds,
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
  }),
  ...flyFailures,
});

const flyIoProtocolMethods = {
  encode: (args) =>
    Effect.gen(function* () {
      const request = yield* FlyIoProtocolRest.encode(args);
      const machine = yield* Effect.serviceOption(MachineIdentity);
      if (Option.isNone(machine)) return request;
      return request.pipe(
        HttpClientRequest.removeHeader("authorization"),
        HttpClientRequest.setHeader("connection", "close"),
      );
    }),
  // Read on each call, so a bundle without Machines operations drops both.
  decode: (args) => FlyIoProtocolRest.decode(args),
} satisfies Protocol<unknown, unknown>;

export const FlyIoProtocol: ProtocolOf<typeof flyIoProtocolMethods> = flyIoProtocolMethods;

const FlyIoPublicProtocolRest = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrl),
  baseUrl: (apiBaseUrl) => apiBaseUrl,
  headers: () => ({}),
  ...flyFailures,
});

const flyIoPublicProtocolMethods = {
  encode: (args) =>
    Effect.gen(function* () {
      const request = yield* FlyIoPublicProtocolRest.encode(args);
      const machine = yield* Effect.serviceOption(MachineIdentity);
      if (Option.isNone(machine)) return request;
      return request.pipe(HttpClientRequest.setHeader("connection", "close"));
    }),
  decode: (args) => FlyIoPublicProtocolRest.decode(args),
} satisfies Protocol<unknown, unknown>;

export const FlyIoPublicProtocol: ProtocolOf<typeof flyIoPublicProtocolMethods> =
  flyIoPublicProtocolMethods;

/** MPG UI-EX REST at `https://api.fly.io` with the Machines bearer token. */
export const FlyApiProtocol = /*@__PURE__*/ restProtocol({
  credentials: resolveFlyCreds,
  baseUrl: () => DEFAULT_FLY_API_BASE_URL,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
  }),
  ...flyFailures,
});

const parseMaybeNdjson = (body: unknown): unknown => {
  if (typeof body !== "string") return body;
  const lines = body
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return body;
  try {
    return lines.map((l) => JSON.parse(l) as unknown);
  } catch {
    return body;
  }
};

const SPRITES_NOT_ENABLED = /sprites not enabled/i;

const isHtml = (text: string): boolean => text.trimStart().startsWith("<");

const encodeSpritesRequest = ({ input, inputAst }: EncodeArgs) =>
  Effect.gen(function* () {
    const resolve = yield* SpritesCredentials;
    const { token } = yield* resolve;
    return yield* buildRequest({
      input: unwrapRedactedDeep(input),
      inputAst,
      baseUrl: DEFAULT_SPRITES_API_BASE_URL,
      headers: {
        Authorization: `Bearer ${Redacted.value(token)}`,
        Accept: "application/json",
      },
    });
  });

const decodeSpritesResponse = ({ response, outputAst, errors: errorClasses }: DecodeArgs) =>
  Effect.gen(function* () {
    const status = response.status;
    const binary =
      status >= 200 && status < 300 ? readBinaryResponse(response, outputAst) : undefined;
    if (binary !== undefined) return yield* binary;

    const buffer = yield* response.arrayBuffer.pipe(Effect.map((bytes) => new Uint8Array(bytes)));
    const text = new TextDecoder().decode(buffer);
    let json: unknown;
    let nonJson = false;
    if (text.trim().length > 0) {
      try {
        json = JSON.parse(text);
      } catch {
        nonJson = true;
      }
    }
    const headers = response.headers as Record<string, string | undefined>;

    if (status >= 400) {
      const env = nonJson ? {} : spritesErrorEnvelope(json);
      const message =
        env.message ?? (nonJson && text.trim() && !isHtml(text) ? text.trim() : `HTTP ${status}`);
      const body = nonJson ? text : json;
      const fields = responseErrorFields(undefined, { body, headers });
      if (status === 401 && SPRITES_NOT_ENABLED.test(`${message} ${env.code ?? ""}`)) {
        return yield* Effect.fail(new SpritesNotEnabled({ message, ...fields }));
      }
      const typed = matchTypedError(
        errorClasses,
        status,
        [
          {
            code: typeof env.code === "number" ? env.code : undefined,
            message,
          },
        ],
        { body, headers },
      );
      if (typed !== undefined) return yield* Effect.fail(typed);

      // Core's class for the status, which the service declares
      // (`FlyIoServiceErrors`).
      const StatusErrorClass = declaredStatusClass(status, errorClasses);
      if (StatusErrorClass) {
        return yield* Effect.fail(
          new StatusErrorClass({
            message,
            ...fields,
            retryAfter: parseRetryAfterForStatus(status, headers),
          }),
        );
      }
      if (isRetryableServerStatus(status)) {
        return yield* Effect.fail(
          new InternalServerError({
            message,
            ...fields,
            retryAfter: parseRetryAfterForStatus(status, headers),
          }),
        );
      }
      return yield* Effect.fail(
        new UnknownFlyIoError(
          unknownErrorProps({ status, code: env.code, message, body, headers }),
        ),
      );
    }

    // Strict mode checks the mapped body against the output schema, and parse
    // errors withhold a body that can hold a secret (core `validateSuccess`).
    const body: unknown = parseMaybeNdjson(nonJson ? text : json === undefined ? {} : json);
    return yield* validateSuccess(
      outputAst,
      {
        value: mapKeys(outputAst, body, "decode"),
        body: nonJson ? text : json,
        nonJson,
      },
      (info) => new FlyIoParseError(info),
    );
  });

const spritesProtocolMethods = {
  encode: encodeSpritesRequest,
  decode: decodeSpritesResponse,
} satisfies Protocol<unknown, unknown>;

/** Sprites REST at `https://api.sprites.dev/v1`, with the {@link SpritesCredentials} token. */
export const SpritesProtocol: ProtocolOf<typeof spritesProtocolMethods> = spritesProtocolMethods;

const classifySpritesError = ({
  status,
  message,
  code,
  body,
  headers,
}: RestErrorInfo): SpritesNotEnabled | undefined =>
  status === 401 && SPRITES_NOT_ENABLED.test(`${message} ${code ?? ""}`)
    ? new SpritesNotEnabled({ message, ...responseErrorFields(undefined, { body, headers }) })
    : undefined;

const spritesFailures = {
  errorEnvelope: spritesErrorEnvelope,
  classifyError: classifySpritesError,
  unknownError: (info: RestErrorInfo) => new UnknownFlyIoError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new FlyIoParseError({ body, cause }),
};

export const SpritesExecProtocol = /*@__PURE__*/ restProtocol({
  credentials: SpritesCredentials,
  baseUrl: () => DEFAULT_SPRITES_API_BASE_URL,
  headers: (creds) => ({ Authorization: `Bearer ${Redacted.value(creds.token)}` }),
  ...spritesFailures,
});

/**
 * Sprites 2.0 REST and NDJSON streaming at `https://api.sprites.dev/v1` with
 * `Sprites-Api-Version: 2026-12-01` and the {@link SpritesCredentials} token.
 */
export const SpritesV2Protocol = /*@__PURE__*/ restProtocol({
  credentials: SpritesCredentials,
  baseUrl: () => DEFAULT_SPRITES_API_BASE_URL,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.token)}`,
    "Sprites-Api-Version": SPRITES_V2_API_VERSION,
  }),
  errorFieldsAt: "/error",
  ...spritesFailures,
});
