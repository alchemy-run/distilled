/**
 * StackitProtocol -- the shared bearer-REST protocol instantiated for STACKIT.
 *
 * STACKIT speaks plain JSON with no success envelope. FAILURES are
 * `{ "message": "...", "error": "..." }` (the `ErrorMessage` schema most
 * product specs share). Each product has its own host, baked into the
 * generated operation's `T.Http({ baseUrl })` from the OpenAPI `servers`
 * entry; this protocol reads that URL and rewrites it for the configured
 * region (`eu01` by default).
 *
 * Auth is `Authorization: Bearer <token>`. The API version is a PATH
 * segment (`/v1`, `/v2`, ...), so the generated operations carry versioned
 * routes against a version-less host.
 *
 * A failed status becomes the operation's typed error, then core's class
 * for the status, which the service declares (`StackitServiceErrors`).
 */

import type { Checked } from "@distilled.cloud/core/config";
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
  getAnn,
  mapKeys,
  matchTypedError,
} from "@distilled.cloud/core/protocol-http";
import {
  declaredStatusClass,
  type RestErrorEnvelope,
  unwrapRedactedDeep,
  validateSuccess,
} from "@distilled.cloud/core/protocol-rest";
import { parseRetryAfterForStatus } from "@distilled.cloud/core/retry-after";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import { httpSymbol } from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import type * as AST from "effect/SchemaAST";
import { ApiEndpoint, Credentials, type Endpoint } from "./credentials.ts";
import { StackitParseError, UnknownStackitError, type StackitServiceError } from "./errors.ts";
import type { StackitHttpTrait } from "./traits.ts";

/**
 * What every generated STACKIT operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, StackitOpError, StackitOpContext>` explicitly
 * so the compiler never infers these back out of the schema generics.
 */
export type StackitOpError =
  | StackitServiceError
  | ErrorOf<typeof StackitProtocol | typeof StackitPublicProtocol>;

/** Context (requirements) shared by every generated STACKIT operation. */
export type StackitOpContext = Credentials | HttpClient.HttpClient;

/** Context of the operations that send no credentials (`StackitPublicProtocol`). */
export type StackitPublicOpContext = HttpClient.HttpClient;

/**
 * Rewrite a spec `servers` URL for the configured region.
 *
 *   * `{region}` still in the template (IaaS v1:
 *     `https://iaas.api.{region}stackit.cloud`, default `eu01.`) is
 *     substituted. A glued `{region}stackit` means the spec's default
 *     includes the trailing dot.
 *   * `https://<svc>.api.stackit.cloud` becomes
 *     `https://<svc>.api.<region>.stackit.cloud`.
 *   * `region === "global"` leaves the URL alone (after dropping any
 *     leftover `{region}`).
 */
export const applyRegion = (specUrl: string, region: string): string => {
  if (specUrl.includes("{region}")) {
    if (region === "global") return specUrl.replaceAll("{region}", "");
    const glued = specUrl.includes("{region}stackit");
    const value = glued && !region.endsWith(".") ? `${region}.` : region;
    return specUrl.replaceAll("{region}", value);
  }
  if (region === "global") return specUrl;
  return specUrl.replace(
    /^(https:\/\/[a-z0-9-]+)\.api\.stackit\.cloud(?=[:/?]|$)/i,
    `$1.api.${region}.stackit.cloud`,
  );
};

const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const message = typeof b.message === "string" ? b.message : undefined;
  const code =
    typeof b.error === "string"
      ? b.error
      : typeof b.code === "string" || typeof b.code === "number"
        ? b.code
        : undefined;
  if (message === undefined && code === undefined) return undefined;
  return { code, message };
};

const baseUrlFor = (creds: Checked<Endpoint>, inputAst: AST.AST): string | SdkError => {
  if (creds.apiBaseUrl !== undefined && creds.apiBaseUrl !== "") {
    return creds.apiBaseUrl;
  }
  // The region becomes a label of the host name; `check` in
  // ./credentials.ts made sure it can.
  const http = getAnn(inputAst, httpSymbol) as StackitHttpTrait | undefined;
  const specUrl = http?.baseUrl;
  if (typeof specUrl !== "string" || specUrl === "") {
    return new SdkError({
      message: "STACKIT operation is missing T.Http({ baseUrl }) -- regenerate from convert",
    });
  }
  return applyRegion(specUrl, creds.region);
};

const requestFor = (
  endpoint: Checked<Endpoint>,
  headers: Record<string, string>,
  { input, inputAst }: EncodeArgs,
) => {
  const baseUrl = baseUrlFor(endpoint, inputAst);
  if (typeof baseUrl !== "string") return Effect.fail(baseUrl);
  return buildRequest({ input: unwrapRedactedDeep(input), inputAst, baseUrl, headers });
};

const stackitProtocolMethods = {
  encode: (args: EncodeArgs) =>
    Effect.gen(function* () {
      const resolve = yield* Credentials;
      const creds = yield* resolve;
      return yield* requestFor(
        creds,
        { Authorization: `Bearer ${Redacted.value(creds.token)}` },
        args,
      );
    }),
  decode: ({ response, outputAst, errors: errorClasses }: DecodeArgs) =>
    Effect.gen(function* () {
      const text = (yield* response.text) ?? "";
      let json: unknown;
      let nonJson = false;
      if (text.trim().length > 0) {
        try {
          json = JSON.parse(text);
        } catch {
          nonJson = true;
        }
      }
      const status = response.status;
      const headers = response.headers as Record<string, string | undefined>;

      if (status >= 400) {
        const env = (nonJson ? undefined : errorEnvelope(json)) ?? {};
        const message = env.message ?? (nonJson && text.trim() ? text.trim() : `HTTP ${status}`);

        const typed = matchTypedError(
          errorClasses,
          status,
          [
            {
              code: typeof env.code === "number" ? env.code : undefined,
              message,
            },
          ],
          { body: nonJson ? text : json, headers },
        );
        if (typed !== undefined) return yield* Effect.fail(typed);

        const StatusErrorClass = declaredStatusClass(status, errorClasses);
        if (StatusErrorClass) {
          return yield* Effect.fail(
            new StatusErrorClass({
              message,
              retryAfter: parseRetryAfterForStatus(status, headers),
            }),
          );
        }

        if (isRetryableServerStatus(status)) {
          return yield* Effect.fail(
            new InternalServerError({
              message,
              retryAfter: parseRetryAfterForStatus(status, headers),
            }),
          );
        }

        return yield* Effect.fail(
          new UnknownStackitError({
            status,
            code:
              typeof env.code === "string"
                ? env.code
                : env.code !== undefined
                  ? String(env.code)
                  : undefined,
            message,
            body: nonJson ? text : json,
          }),
        );
      }

      // Strict mode checks the mapped body against the output schema, and
      // parse errors withhold a body that can hold a secret (core
      // `validateSuccess`).
      const body: unknown = nonJson ? text : json === undefined ? {} : json;
      return yield* validateSuccess(
        outputAst,
        { value: mapKeys(outputAst, body, "decode"), body: nonJson ? text : json, nonJson },
        (info) => new StackitParseError(info),
      );
    }),
} satisfies Protocol<unknown, unknown>;

export const StackitProtocol: ProtocolOf<typeof stackitProtocolMethods> = stackitProtocolMethods;

const stackitPublicProtocolMethods = {
  encode: (args: EncodeArgs) =>
    Effect.flatMap(Effect.flatten(ApiEndpoint), (endpoint) => requestFor(endpoint, {}, args)),
  decode: stackitProtocolMethods.decode,
} satisfies Protocol<unknown, unknown>;

/** The operations the spec marks public (`security: []`): no `Authorization` header. */
export const StackitPublicProtocol: ProtocolOf<typeof stackitPublicProtocolMethods> =
  stackitPublicProtocolMethods;
