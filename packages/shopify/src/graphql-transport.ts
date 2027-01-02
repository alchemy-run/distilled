/**
 * Shopify Admin GraphQL {@link GqlTransport}:
 *   POST https://<shop>.myshopify.com/admin/api/2026-10/graphql.json
 *   with `X-Shopify-Access-Token`.
 *
 * - Acquires {@link Credentials} and {@link HttpClient.HttpClient} at layer
 *   construction (`Layer.effect`) so missing dependencies fail at compile time;
 *   resolves credentials per call so rotating or dynamic providers still work.
 * - Passes `oneShot: request.kind === "mutation"` to {@link Send.send} and
 *   rejects unfollowed 3xx redirects as {@link GraphQLTransportError}, so HTTP
 *   307/308 redirects never replay a mutation POST.
 * - Encodes JSON bodies safely (no throwing `bodyJsonUnsafe`).
 * - Attaches top-level `extensions.cost` onto each raw error object's
 *   `extensions` without clobbering existing `extensions.cost` (e.g.
 *   `MAX_COST_EXCEEDED`'s numeric cost), normalizes code-less `"Throttled"`
 *   messages to `THROTTLED`, and parses both fractional-seconds and RFC 9110
 *   `Retry-After` headers (falling back to leaky-bucket refill time when
 *   Shopify omits the header).
 * - Wires {@link Retry} for caller-controlled query retries; mutations are
 *   never automatically retried by `@distilled.cloud/core/graphql`.
 */

import {
  GqlTransport,
  GraphQLTransportError,
  type CompiledOperation,
  type RawGraphQLError,
} from "@distilled.cloud/core/graphql";
import { parseRetryAfter } from "@distilled.cloud/core/retry-after";
import * as Send from "@distilled.cloud/core/send";
import type * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { parseShopifyCost, throttleRetrySeconds } from "./cost.ts";
import { Credentials, graphqlUrl } from "./credentials.ts";
import { TELEMETRY } from "./graphql-telemetry.ts";
import { Retry } from "./retry.ts";

export type GraphQLRequirements = Credentials | HttpClient.HttpClient;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Parse `Retry-After` as fractional seconds (Shopify) or RFC 9110 integer /
 * HTTP-date via core's {@link parseRetryAfter}.
 */
const retryAfterSeconds = (
  headers: Readonly<Record<string, string | undefined>>,
): number | undefined => {
  const raw = headers["retry-after"]?.trim();
  if (!raw) return undefined;
  if (/^\d+(?:\.\d+)?$/.test(raw)) {
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  }
  const duration = parseRetryAfter(headers as Record<string, string | undefined>);
  if (duration === undefined) return undefined;
  return Math.ceil(Duration.toMillis(duration)) / 1000;
};

const isThrottledError = (error: unknown): boolean => {
  if (!isRecord(error)) return false;
  const code = isRecord(error.extensions) ? error.extensions.code : undefined;
  if (code === "THROTTLED") return true;
  return typeof code !== "string" && error.message === "Throttled";
};

const normalizeRawErrors = (rawErrors: ReadonlyArray<unknown>, cost: unknown): RawGraphQLError[] =>
  rawErrors.map((entry) => {
    if (!isRecord(entry)) return entry as RawGraphQLError;
    const rawExtensions = isRecord(entry.extensions) ? entry.extensions : undefined;
    const hasCode = typeof rawExtensions?.code === "string";
    const needsThrottleCode = !hasCode && entry.message === "Throttled";
    const needsCost =
      cost !== undefined && (rawExtensions === undefined || !("cost" in rawExtensions));
    if (!needsThrottleCode && !needsCost) return entry as RawGraphQLError;
    return {
      ...(entry as RawGraphQLError),
      extensions: {
        ...rawExtensions,
        ...(needsThrottleCode ? { code: "THROTTLED" } : {}),
        ...(needsCost ? { cost } : {}),
      },
    };
  });

export const GraphQLLive: Layer.Layer<GqlTransport, never, GraphQLRequirements> =
  /*@__PURE__*/ Layer.effect(
    GqlTransport,
    /*@__PURE__*/ Effect.gen(function* () {
      const resolve = yield* Credentials;
      const http = yield* HttpClient.HttpClient;
      return {
        execute: (request: CompiledOperation) =>
          Effect.gen(function* () {
            const credentials = yield* resolve.pipe(
              Effect.mapError(
                (cause) =>
                  new GraphQLTransportError({
                    message: `Shopify credentials failed: ${cause.message}`,
                    ...(cause.status !== undefined ? { status: cause.status } : {}),
                    cause,
                  }),
              ),
            );
            const context = yield* Effect.withFiber((fiber) =>
              Effect.succeed(fiber.context as Context.Context<any>),
            );
            const url = graphqlUrl(credentials);
            const httpRequest = yield* HttpClientRequest.post(url).pipe(
              HttpClientRequest.setHeaders({
                "X-Shopify-Access-Token": Redacted.value(credentials.accessToken),
                Accept: "application/graphql-response+json, application/json",
              }),
              HttpClientRequest.bodyJson({
                query: request.document,
                variables: request.variables,
                operationName: request.operationName,
              }),
              Effect.mapError(
                (cause) =>
                  new GraphQLTransportError({
                    message: "Failed to encode Shopify Admin GraphQL request body",
                    cause,
                  }),
              ),
            );
            const response = yield* Send.send(
              context,
              http,
              httpRequest,
              request.kind === "mutation",
            ).pipe(
              Effect.mapError(
                (cause) =>
                  new GraphQLTransportError({
                    message: "Shopify Admin GraphQL HTTP request failed",
                    cause,
                  }),
              ),
            );
            const status = response.status;
            const headerRetryAfter = retryAfterSeconds(response.headers);
            if (status >= 300 && status < 400) {
              return yield* new GraphQLTransportError({
                message: `Shopify HTTP ${status} redirect was not followed`,
                status,
                retryAfter: headerRetryAfter,
              });
            }
            const text = yield* response.text.pipe(
              Effect.mapError(
                (cause) =>
                  new GraphQLTransportError({
                    message: "Could not read Shopify Admin GraphQL response",
                    status,
                    retryAfter: headerRetryAfter,
                    cause,
                  }),
              ),
            );
            const body = yield* Effect.try({
              try: () => JSON.parse(text) as unknown,
              catch: (cause) =>
                new GraphQLTransportError({
                  message:
                    status >= 400
                      ? `Shopify HTTP ${status} returned a non-GraphQL response`
                      : "Shopify Admin GraphQL response is not JSON",
                  status,
                  retryAfter: headerRetryAfter,
                  cause,
                }),
            });
            const envelope = isRecord(body)
              ? (body as {
                  data?: unknown;
                  errors?: unknown;
                  extensions?: { cost?: unknown };
                })
              : {};
            const cost = parseShopifyCost(envelope.extensions);
            const rawErrors = Array.isArray(envelope.errors) ? envelope.errors : [];
            const errors = normalizeRawErrors(rawErrors, envelope.extensions?.cost);
            const throttled = status === 429 || rawErrors.some(isThrottledError);
            const retryAfter =
              headerRetryAfter ?? (throttled ? throttleRetrySeconds(cost) : undefined);

            if (status >= 400 && errors.length === 0) {
              const detail =
                typeof envelope.errors === "string"
                  ? `: ${envelope.errors}`
                  : " returned no GraphQL errors";
              return yield* new GraphQLTransportError({
                message: `Shopify HTTP ${status}${detail}`,
                status,
                retryAfter,
              });
            }
            const headers =
              retryAfter !== undefined
                ? { ...response.headers, "retry-after": String(retryAfter) }
                : response.headers;
            return {
              data: envelope.data,
              errors,
              status,
              headers,
            };
          }),
        telemetry: TELEMETRY,
        retry: Retry,
      };
    }),
  );
