/**
 * BraintrustProtocol -- hand-written.
 *
 * Braintrust speaks bearer-authenticated JSON REST (no response envelope), so
 * the whole protocol is one `restProtocol` call from `core/protocol-rest`.
 */

import type { ErrorOf, Operation } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { Credentials } from "./credentials.ts";
import {
  BraintrustParseError,
  DataPlaneRedirectError,
  UnknownBraintrustError,
  type BraintrustServiceError,
} from "./errors.ts";
import { streamResult } from "./traits.ts";

/** What every generated Braintrust operation fails with besides its own errors. */
export type BraintrustOpError = BraintrustServiceError | ErrorOf<typeof BraintrustProtocol>;

/** Context (requirements) shared by every generated Braintrust operation. */
export type BraintrustOpContext = Credentials | HttpClient.HttpClient;

const extractMessage = (body: unknown, fallback: string): string => {
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;
    if (typeof record.Message === "string" && record.Message.length > 0) return record.Message;
    if (typeof record.message === "string" && record.message.length > 0) return record.message;
    if (typeof record.error === "string" && record.error.length > 0) return record.error;
    if (record.error && typeof record.error === "object") {
      const errObj = record.error as Record<string, unknown>;
      if (typeof errObj.message === "string" && errObj.message.length > 0) return errObj.message;
    }
  }
  return typeof body === "string" && body.length > 0 ? body : fallback;
};

const rest = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
  }),
  errorEnvelope: (body) => ({ message: extractMessage(body, "") || undefined }),
  classifyError: ({ status, body, message }) => {
    const record = body && typeof body === "object" ? (body as Record<string, unknown>) : undefined;

    if (status === 421) {
      return new DataPlaneRedirectError({
        message,
        redirectUrl: typeof record?.RedirectUrl === "string" ? record.RedirectUrl : undefined,
        orgName: typeof record?.OrgName === "string" ? record.OrgName : undefined,
      });
    }

    return undefined;
  },
  unknownError: (info) => new UnknownBraintrustError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new BraintrustParseError({ body, cause }),
});

/** A plain call that asks a streaming operation (`T.sse`) to stream. */
const asksToStream = (op: Operation, input: unknown): boolean =>
  op.config.framing !== undefined &&
  typeof input === "object" &&
  input !== null &&
  (input as { readonly stream?: unknown }).stream === true;

/**
 * Decode `body` as `op`'s output, as if the API had answered it as JSON, so
 * response validation checks it as it checks any call.
 */
const decodeAs = (op: Operation, body: unknown) =>
  Effect.flatMap(
    Effect.try({
      try: () => JSON.stringify(body),
      catch: (cause) => new BraintrustParseError({ body: undefined, cause }),
    }),
    (text) =>
      rest.decode({
        response: HttpClientResponse.fromWeb(
          HttpClientRequest.post("/"),
          new Response(text, { status: 200, headers: { "content-type": "application/json" } }),
        ),
        outputAst: op.outputAst,
        errors: op.errors,
        config: { ...op.config, framing: undefined },
      }),
  );

const { call, stream } = rest;

/**
 * A plain call with `stream: true` to `createFunctionInvoke` or `evalLaunch`
 * reads the whole stream through `stream`, so an `error` event fails it with
 * the same {@link UnknownBraintrustError} as `.stream()` (a 200 stream cannot
 * fail through the plain call's body decode). Every other call is the REST
 * protocol's own.
 */
export const BraintrustProtocol = {
  ...rest,
  ...(call === undefined || stream === undefined
    ? {}
    : {
        call: (op: Operation, input: unknown) =>
          asksToStream(op, input)
            ? Effect.flatMap(Stream.runCollect(stream(op, input)), (frames) =>
                decodeAs(op, streamResult(Array.from(frames))),
              )
            : call(op, input),
      }),
};
