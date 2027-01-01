/**
 * bunny.net protocols -- the shared header-auth REST protocol, once per host.
 *
 * Every bunny.net API is plain JSON with no success envelope and takes its
 * key in the `AccessKey` header, so each generated module calls the protocol
 * of its host:
 *
 *   {@link BunnyProtocol}              core, scripting          api.bunny.net
 *                                      (Edge Script logs: scripting-logging.bunny.net)
 *   {@link BunnyShieldProtocol}        shield                   api.bunny.net
 *   {@link BunnyContainersProtocol}    containers               api.bunny.net/mc
 *   {@link BunnyDatabaseProtocol}      database                 api.bunny.net/database
 *   {@link BunnyStreamProtocol}        stream                   video.bunnycdn.com
 *   {@link BunnyLoggingProtocol}       logging                  logging.bunnycdn.com
 *   {@link BunnyOriginErrorsProtocol}  origin-errors            cdn-origin-logging.bunny.net
 *   {@link BunnyStorageProtocol}       storage                  [<region>.]storage.bunnycdn.com
 *
 * All but the last read the account key from `Credentials`. Storage reads a
 * storage zone's password from `StorageCredentials`, and its host is picked
 * by region: the call's own `region` member, which is not sent, else the
 * layer's.
 *
 *   response: 2xx JSON is the payload. A failure body names its message and
 *             code in one of several shapes ({@link errorEnvelope}); the
 *             status picks the error class. Shield alone also reports
 *             failures inside a 2xx ({@link shieldFailure}).
 */

import type { Checked } from "@distilled.cloud/core/config";
import { InvalidInput } from "@distilled.cloud/core/errors";
import type { DecodeArgs, EncodeArgs, ErrorOf, ProtocolOf } from "@distilled.cloud/core/protocol";
import { invalidHostLabel, matchTypedError } from "@distilled.cloud/core/protocol-http";
import {
  restProtocol,
  unknownErrorProps,
  type RestErrorEnvelope,
  type RestErrorInfo,
  type RestParseErrorInfo,
} from "@distilled.cloud/core/protocol-rest";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import {
  ApiBaseUrls,
  type BaseUrls,
  Credentials,
  DEFAULT_STORAGE_REGION,
  StorageCredentials,
  type Config,
  type StorageConfig,
  type StorageRegion,
} from "./credentials.ts";
import { BunnyParseError, UnknownBunnyError, type BunnyServiceError } from "./errors.ts";

/**
 * What every generated bunny.net operation fails with besides its own
 * errors: the service's errors, and the protocols'. Generated service files
 * annotate operations with
 * `API.OperationMethod<I, O, BunnyOpError, BunnyOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type BunnyOpError =
  | BunnyServiceError
  // The account-key protocols are built the same way; shield and storage
  // add their own.
  | ErrorOf<
      | typeof BunnyProtocol
      | typeof BunnyShieldProtocol
      | typeof BunnyStorageProtocol
      | typeof BunnyContainersPublicProtocol
    >;

/** Context (requirements) of every operation the account key calls. */
export type BunnyOpContext = Credentials | HttpClient.HttpClient;

/** Context of the operations that send no key (`BunnyContainersPublicProtocol`). */
export type BunnyPublicOpContext = HttpClient.HttpClient;

/** Context of every Edge Storage operation. */
export type BunnyStorageOpContext = StorageCredentials | HttpClient.HttpClient;

const str = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

const obj = (value: unknown): Record<string, unknown> | undefined =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

/**
 * A failure's code and message. The APIs disagree on the body:
 * `{ ErrorKey, Field, Message }` (core, scripting),
 * `{ error | errorResponse: { errorKey, message } }` or a bare
 * `{ errorKey, message }` (shield), `{ Success, Message, StatusCode }`
 * (stream), `{ HttpCode, Message }` (storage), `{ error: { code, message } }`
 * (logging), and RFC 9457 `{ title, detail }` (containers, database).
 */
export const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  const b = obj(body);
  if (b === undefined) return undefined;
  const nested = obj(b.error) ?? obj(b.errorResponse) ?? b;
  return {
    code: str(b.ErrorKey) ?? str(nested.errorKey) ?? str(nested.code),
    message: str(b.Message) ?? str(nested.message) ?? str(b.detail) ?? str(b.title) ?? str(b.error),
  };
};

const failures = {
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownBunnyError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new BunnyParseError({ body, cause }),
};

/**
 * A protocol on one of the account key's hosts, `path` below its origin. An
 * operation the spec serves from another host (scripts/convert.ts names it
 * `scriptingLogs`) goes to that origin.
 */
const rest = (host: keyof Config["baseUrls"], path = "") =>
  restProtocol({
    // Resolved on the calling fiber per request.
    credentials: Credentials,
    baseUrl: (creds, { server }) => originOf(creds.baseUrls, host, path, server),
    headers: (creds) => ({ AccessKey: Redacted.value(creds.apiKey) }),
    ...failures,
  });

const originOf = (
  baseUrls: BaseUrls,
  host: keyof BaseUrls,
  path: string,
  server: string | undefined,
): string => (server === "scriptingLogs" ? baseUrls.scriptingLogs : `${baseUrls[host]}${path}`);

const publicRest = (host: keyof BaseUrls, path = "") =>
  restProtocol({
    credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrls),
    baseUrl: (baseUrls, { server }) => originOf(baseUrls, host, path, server),
    headers: () => ({}),
    ...failures,
  });

export const BunnyProtocol = /*@__PURE__*/ rest("api");
export const BunnyContainersProtocol = /*@__PURE__*/ rest("api", "/mc");
export const BunnyContainersPublicProtocol = /*@__PURE__*/ publicRest("api", "/mc");
export const BunnyDatabaseProtocol = /*@__PURE__*/ rest("api", "/database");
export const BunnyStreamProtocol = /*@__PURE__*/ rest("stream");
export const BunnyLoggingProtocol = /*@__PURE__*/ rest("logging");
export const BunnyOriginErrorsProtocol = /*@__PURE__*/ rest("originErrors");

// =============================================================================
// Shield
// =============================================================================

/**
 * The failure a Shield 2xx body reports, if it does. Shield answers a
 * missing zone, rule or access list and every plan limit with HTTP 202 (or
 * 200) and `{ statusCode, success: false, message, errorKey }` in the
 * body's `error` or `errorResponse`, or as the body itself, next to an
 * empty or zeroed payload. A success has `null` there.
 */
const shieldFailure = (body: unknown): Record<string, unknown> | undefined => {
  const b = obj(body);
  if (b === undefined) return undefined;
  for (const at of [obj(b.error), obj(b.errorResponse), b]) {
    if (at !== undefined && at.success === false) return at;
  }
  return undefined;
};

/** A body's JSON, or `undefined` for a body that is not JSON. */
const jsonOf = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    // Not a failure report: the REST protocol reads the body as it is.
    return undefined;
  }
};

const shieldRest = /*@__PURE__*/ rest("api");

/**
 * It keeps only `encode` and `decode` (`API.make` sends in between), so
 * every response passes `decode`: a JSON 2xx whose body reports a failure
 * fails the call with the operation's class for its `errorKey`
 * (patches/shield/errors.json), else with `UnknownBunnyError`. Everything
 * else is the REST protocol's.
 */
const shield = {
  encode: (args: EncodeArgs) => shieldRest.encode(args),
  decode: (args: DecodeArgs) => {
    const { response } = args;
    const json =
      response.status >= 200 &&
      response.status < 300 &&
      (response.headers["content-type"] ?? "").includes("json");
    if (!json) return shieldRest.decode(args);
    // The body is read once: the REST protocol's read below gets the same text.
    return Effect.flatMap(response.text, (text) => {
      const body = jsonOf(text);
      const failure = shieldFailure(body);
      if (failure === undefined) return shieldRest.decode(args);
      const headers = response.headers as Record<string, string | undefined>;
      const message = str(failure.message) ?? `HTTP ${response.status}`;
      return Effect.fail(
        matchTypedError(args.errors, response.status, [{ message }], { body, headers }) ??
          new UnknownBunnyError(
            unknownErrorProps({
              status: response.status,
              code: str(failure.errorKey),
              message,
              body,
              headers,
            }),
          ),
      );
    });
  },
};

/** Shield: `api.bunny.net`, with the failures it reports inside a 2xx. */
export const BunnyShieldProtocol: ProtocolOf<typeof shield> = shield;

// =============================================================================
// Edge Storage
// =============================================================================

/** The input member that picks the region of one call (scripts/generate.ts adds it). */
const REGION_MEMBER = "region";

/** The call's own region, for the credentials of that one call. */
const CallRegion = /*@__PURE__*/ Context.Reference<Checked<StorageRegion> | undefined>(
  "@distilled.cloud/bunny/CallRegion",
  { defaultValue: () => undefined },
);

/** The storage credentials with the call's region over the layer's. */
const storageCredentials = /*@__PURE__*/ Effect.gen(function* () {
  const creds = yield* yield* StorageCredentials;
  const region = yield* CallRegion;
  return region === undefined ? creds : { ...creds, region };
});

/**
 * The origin of a region's storage host. The main region is the bare host,
 * and `de.storage.bunnycdn.com` does not exist.
 */
export const storageOrigin = (region: Checked<StorageRegion>): string =>
  region === DEFAULT_STORAGE_REGION
    ? "https://storage.bunnycdn.com"
    : `https://${region}.storage.bunnycdn.com`;

/**
 * The input without its `region`, and that region in lower case; a region
 * that can't be a host label is refused with `InvalidInput`.
 */
const splitRegion = (
  input: unknown,
):
  | { readonly input: unknown; readonly region: Checked<StorageRegion> | undefined }
  | InvalidInput => {
  if (input === null || typeof input !== "object" || !(REGION_MEMBER in input)) {
    return { input, region: undefined };
  }
  const { [REGION_MEMBER]: value, ...rest } = input as Record<string, unknown>;
  if (value === undefined) return { input: rest, region: undefined };
  const region = typeof value === "string" ? value.toLowerCase() : value;
  // The one place that says a call's region is checked: it is a host label.
  return (
    invalidHostLabel(REGION_MEMBER, region) ?? {
      input: rest,
      region: region as Checked<StorageRegion>,
    }
  );
};

const storageRest = /*@__PURE__*/ restProtocol({
  credentials: storageCredentials,
  // The region is a host label: `checkStorage` or `splitRegion` made sure of it.
  baseUrl: (creds: Checked<StorageConfig>) =>
    creds.baseUrl ?? storageOrigin(creds.region as Checked<StorageRegion>),
  headers: (creds) => ({ AccessKey: Redacted.value(creds.password) }),
  ...failures,
});

/**
 * It keeps only `encode` and `decode`, so every call builds its request
 * through `encode` (`API.make` sends it and decodes the response); the REST
 * protocol's whole-call `call` would read the input past the region.
 */
const storage = {
  encode: (args: EncodeArgs) => {
    const split = splitRegion(args.input);
    return split instanceof InvalidInput
      ? Effect.fail(split)
      : storageRest
          .encode({ ...args, input: split.input })
          .pipe(Effect.provideService(CallRegion, split.region));
  },
  decode: (args: DecodeArgs) => storageRest.decode(args),
};

/** Edge Storage: the files of one storage zone, on its region's host. */
export const BunnyStorageProtocol: ProtocolOf<typeof storage> = storage;
