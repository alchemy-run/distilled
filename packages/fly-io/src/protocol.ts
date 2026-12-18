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

import { InternalServerError } from "@distilled.cloud/core/errors";
import type {
  DecodeArgs,
  EncodeArgs,
  ErrorOf,
  Protocol,
  ProtocolOf,
} from "@distilled.cloud/core/protocol";
import {
  buildRequest,
  getAnn,
  mapKeys,
  matchTypedError,
  responseErrorFields,
} from "@distilled.cloud/core/protocol-http";
import {
  declaredStatusClass,
  restProtocol,
  unwrapRedactedDeep,
  validateSuccess,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import { parseRetryAfterForStatus } from "@distilled.cloud/core/retry-after";
import { httpSymbol, type HttpTrait } from "@distilled.cloud/core/trait";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import {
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
  | ErrorOf<typeof FlyIoProtocol | typeof FlyApiProtocol>;

/** Context (requirements) shared by Machines / MPG operations. */
export type FlyIoOpContext = Credentials | HttpClient.HttpClient;

/**
 * What every generated Sprites operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with.
 */
export type SpritesOpError = FlyIoServiceError | ErrorOf<typeof SpritesProtocol>;
export type SpritesOpContext = SpritesCredentials | HttpClient.HttpClient;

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

const stringOrNumber = (value: unknown): string | number | undefined =>
  typeof value === "string" || typeof value === "number" ? value : undefined;

const definedHeaders = (headers: Record<string, string | undefined>): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
};

/**
 * Decode Sprites JSON error envelopes:
 * - `{ error: { code, message, details, request_id } }`
 * - `{ error, code }` / `{ error }` / `{ error, message }` / `{ message, code }`
 * - `{ errors: ["..."] }`
 * - `{ errors: { detail } }` (via `flyErrorEnvelope` fallback)
 */
const spritesErrorEnvelope = (
  body: unknown,
): { message?: string; code?: string | number } | undefined => {
  if (body === null || typeof body !== "object" || Array.isArray(body)) return undefined;
  const b = body as Record<string, unknown>;
  if (b.error !== null && typeof b.error === "object" && !Array.isArray(b.error)) {
    const nested = b.error as Record<string, unknown>;
    const message = typeof nested.message === "string" ? nested.message : undefined;
    const code = stringOrNumber(nested.code);
    if (message !== undefined || code !== undefined) return { message, code };
  }
  const message =
    typeof b.message === "string" ? b.message : typeof b.error === "string" ? b.error : undefined;
  const code =
    stringOrNumber(b.code) ??
    (typeof b.error === "string" && typeof b.message === "string" ? b.error : undefined);
  if (message !== undefined || code !== undefined) return { message, code };
  if (Array.isArray(b.errors)) {
    const parts = b.errors.filter(
      (item): item is string => typeof item === "string" && item.trim().length > 0,
    );
    if (parts.length > 0) return { message: parts.join("; ") };
  }
  return undefined;
};

const DEFAULT_MACHINE_API_BASE_URL = "http://localhost";

const resolveFlyCreds = /*@__PURE__*/ Effect.gen(function* () {
  const resolve = yield* Credentials;
  return yield* resolve;
});

/**
 * Per-call signal that this Machines request is the Fly Machine itself
 * (unix socket `/.fly/api`). Org tokens stay on {@link Credentials} for
 * GetSecret in the same process; when provided, requests bypass
 * {@link Credentials}, target `http://localhost`, omit `Authorization`,
 * and send `Connection: close`.
 */
export class MachineIdentity
  extends /*@__PURE__*/ Context.Service<MachineIdentity, true>()("FlyIoMachineIdentity") {}

const FlyIoProtocolRest = /*@__PURE__*/ restProtocol({
  credentials: resolveFlyCreds,
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
  }),
  errorEnvelope: flyErrorEnvelope,
  unknownError: (info) =>
    new UnknownFlyIoError({ ...unknownErrorProps(info), headers: definedHeaders(info.headers) }),
  parseError: ({ body, cause }) => new FlyIoParseError({ body, cause }),
});

const flyIoProtocolMethods = {
  encode: (args) =>
    Effect.gen(function* () {
      const machine = yield* Effect.serviceOption(MachineIdentity);
      if (Option.isSome(machine)) {
        return yield* buildRequest({
          input: args.input,
          unwrap: unwrapRedactedDeep,
          inputAst: args.inputAst,
          baseUrl: DEFAULT_MACHINE_API_BASE_URL,
          headers: { connection: "close" },
        });
      }
      return yield* FlyIoProtocolRest.encode(args);
    }),
  // Read on each call, so a bundle without Machines operations drops both.
  decode: (args) => FlyIoProtocolRest.decode(args),
} satisfies Protocol<unknown, unknown>;

export const FlyIoProtocol: ProtocolOf<typeof flyIoProtocolMethods> = flyIoProtocolMethods;

/** MPG UI-EX REST at `https://api.fly.io` with the Machines bearer token. */
export const FlyApiProtocol = /*@__PURE__*/ restProtocol({
  credentials: resolveFlyCreds,
  baseUrl: () => DEFAULT_FLY_API_BASE_URL,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
  }),
  errorEnvelope: flyErrorEnvelope,
  unknownError: (info) =>
    new UnknownFlyIoError({ ...unknownErrorProps(info), headers: definedHeaders(info.headers) }),
  parseError: ({ body, cause }) => new FlyIoParseError({ body, cause }),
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

const concatBytes = (chunks: ReadonlyArray<Uint8Array>): Uint8Array => {
  if (chunks.length === 0) return new Uint8Array(0);
  if (chunks.length === 1) return chunks[0]!;
  let total = 0;
  for (const chunk of chunks) total += chunk.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
};

/**
 * HTTP exec (`POST /sprites/{name}/exec`) returns `application/octet-stream`
 * frames: 1-byte stream id + payload. Ids: 1 stdout, 2 stderr, 3 exit
 * (payload is a single exit-code byte). Multiple stdout/stderr chunks may be
 * interleaved; for a complete body the exit frame is the last two bytes when
 * present.
 */
const parseSpritesExecFrames = (
  bytes: Uint8Array,
): { stdout: string; stderr: string; exit_code: number } | undefined => {
  if (bytes.length === 0) return undefined;
  const first = bytes[0]!;
  if (first < 1 || first > 3) return undefined;
  let end = bytes.length;
  let exit_code = 0;
  if (end >= 2 && bytes[end - 2] === 3) {
    exit_code = bytes[end - 1]!;
    end -= 2;
  }
  const stdoutChunks: Uint8Array[] = [];
  const stderrChunks: Uint8Array[] = [];
  let stream: 1 | 2 | undefined;
  let spanStart = 0;
  const flush = (spanEnd: number) => {
    if (stream === undefined || spanEnd <= spanStart) return;
    const chunk = bytes.subarray(spanStart, spanEnd);
    if (stream === 2) stderrChunks.push(chunk);
    else stdoutChunks.push(chunk);
  };
  for (let i = 0; i < end; i++) {
    const b = bytes[i]!;
    if (b === 1 || b === 2) {
      flush(i);
      stream = b;
      spanStart = i + 1;
    }
  }
  flush(end);
  const decoder = new TextDecoder();
  return {
    stdout: stdoutChunks.length > 0 ? decoder.decode(concatBytes(stdoutChunks)) : "",
    stderr: stderrChunks.length > 0 ? decoder.decode(concatBytes(stderrChunks)) : "",
    exit_code,
  };
};

const isSpritesV1Exec = (
  config: DecodeArgs["config"],
  response: DecodeArgs["response"],
): boolean => {
  const contentType = response.headers["content-type"]?.toLowerCase() ?? "";
  if (contentType.includes("json")) return false;
  const http = config.input
    ? (getAnn(config.input.ast, httpSymbol) as HttpTrait | undefined)
    : undefined;
  if (http !== undefined) {
    return http.method === "POST" && http.uri === "/sprites/{name}/exec";
  }
  if (response.request.method !== "POST") return false;
  const rawUrl = response.request.url;
  const pathname = URL.canParse(rawUrl) ? new URL(rawUrl).pathname : rawUrl.split("?")[0]!;
  return /\/sprites\/[^/]+\/exec$/.test(pathname);
};

const SPRITES_NOT_ENABLED = /sprites not enabled/i;

const haystackOf = (body: unknown, text: string): string => {
  const parts: string[] = [text];
  if (body !== null && typeof body === "object") {
    const b = body as Record<string, unknown>;
    if (typeof b.message === "string") parts.push(b.message);
    if (typeof b.error === "string") parts.push(b.error);
    else if (b.error !== null && typeof b.error === "object") {
      const nested = b.error as Record<string, unknown>;
      if (typeof nested.message === "string") parts.push(nested.message);
    }
  }
  return parts.join(" ");
};

const errorEnv = (body: unknown): { message?: string; code?: string | number } =>
  spritesErrorEnvelope(body) ?? flyErrorEnvelope(body) ?? {};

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

const decodeSpritesResponse = ({ response, outputAst, errors: errorClasses, config }: DecodeArgs) =>
  Effect.gen(function* () {
    const buffer = yield* response.arrayBuffer.pipe(Effect.map((bytes) => new Uint8Array(bytes)));
    const text = new TextDecoder().decode(buffer);
    const status = response.status;
    const headers = response.headers as Record<string, string | undefined>;
    const execFrames =
      status < 400 && isSpritesV1Exec(config, response)
        ? parseSpritesExecFrames(buffer)
        : undefined;
    let json: unknown;
    let nonJson = false;
    if (execFrames === undefined && text.trim().length > 0) {
      try {
        json = JSON.parse(text);
      } catch {
        nonJson = true;
      }
    }

    if (status >= 400) {
      const env = nonJson ? {} : errorEnv(json);
      const contentType = headers["content-type"]?.toLowerCase() ?? "";
      const isHtml =
        nonJson &&
        (contentType.includes("text/html") || /^\s*<(?:!doctype\s+html|html\b)/i.test(text));
      const message =
        env.message ?? (nonJson && !isHtml && text.trim() ? text.trim() : `HTTP ${status}`);
      const failure = { body: nonJson ? text : json, headers, fieldsAt: "/error" };
      if (SPRITES_NOT_ENABLED.test(haystackOf(failure.body, message))) {
        return yield* Effect.fail(
          new SpritesNotEnabled({ message, ...responseErrorFields(undefined, failure) }),
        );
      }
      const typed = matchTypedError(
        errorClasses,
        status,
        [
          {
            code: env.code as number | undefined,
            message,
          },
        ],
        failure,
      );
      if (typed !== undefined) return yield* Effect.fail(typed);

      // Core's class for the status, which the service declares
      // (`FlyIoServiceErrors`).
      const StatusErrorClass = declaredStatusClass(status, errorClasses);
      if (StatusErrorClass) {
        return yield* Effect.fail(
          new StatusErrorClass({
            message,
            ...responseErrorFields(undefined, failure),
            retryAfter: parseRetryAfterForStatus(status, headers),
          }),
        );
      }
      if (status >= 500) {
        return yield* Effect.fail(
          new InternalServerError({
            message,
            ...responseErrorFields(undefined, failure),
            retryAfter: parseRetryAfterForStatus(status, headers),
          }),
        );
      }
      return yield* Effect.fail(
        new UnknownFlyIoError({
          ...unknownErrorProps({
            status,
            code: env.code,
            message,
            body: failure.body,
            headers,
          }),
          headers: definedHeaders(headers),
        }),
      );
    }

    // Strict mode checks the mapped body (or parsed exec frames) against the
    // output schema, and parse errors withhold a body that can hold a secret
    // (core `validateSuccess`).
    const body: unknown =
      execFrames ?? parseMaybeNdjson(nonJson ? text : json === undefined ? {} : json);
    return yield* validateSuccess(
      outputAst,
      {
        value: mapKeys(outputAst, body, "decode"),
        body: execFrames ?? (nonJson ? text : json),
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
