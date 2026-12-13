/**
 * Agent37 protocols -- hand-written.
 *
 * Both planes speak plain JSON REST (no success envelope), so each protocol
 * is a `restProtocol` call from `core/protocol-rest`:
 *
 *   Sandbox API  {@link Agent37Protocol}: `Authorization: Bearer <key>` on
 *                the credentials' `apiBaseUrl`. `signup` mints the first key,
 *                so it goes through {@link Agent37PublicProtocol}, which
 *                sends no credentials (scripts/generate.ts picks it for
 *                operations with an empty `smithy.api#auth` trait).
 *
 *   Agent API    {@link Agent37AgentProtocol}: `X-Agent37-Key: <key>` on the
 *                instance's host, the credentials' `agentBaseUrl` with the
 *                instance id in it. The instance is the call's own
 *                `instanceId` member, which is not sent, else the
 *                {@link AgentInstance} layer.
 *
 *   response:    2xx JSON is the payload. A failure's code is in
 *                `{ error: { code, message } }`, or is the flat string of a
 *                transport error, `{ error: "<code>" }`; it maps to the
 *                service's classes, then the shared HTTP-status classes, then
 *                {@link UnknownAgent37Error}.
 */

import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError, InvalidInput } from "@distilled.cloud/core/errors";
import type { EncodeArgs, ErrorOf, Operation } from "@distilled.cloud/core/protocol";
import { invalidHostLabel } from "@distilled.cloud/core/protocol-http";
import {
  restProtocol,
  type RestErrorEnvelope,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import {
  Credentials,
  DEFAULT_API_BASE_URL,
  AgentInstance,
  type InstanceId,
} from "./credentials.ts";
import {
  Agent37ParseError,
  UnknownAgent37Error,
  type Agent37AgentServiceError,
  type Agent37ServiceError,
} from "./errors.ts";

/**
 * What every generated Sandbox API operation fails with besides its own
 * errors: the errors declared on the service, and the errors declared on the
 * protocols. Generated service files annotate operations with
 * `API.OperationMethod<I, O, Agent37OpError, Agent37OpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type Agent37OpError =
  | Agent37ServiceError
  | ErrorOf<typeof Agent37Protocol | typeof Agent37PublicProtocol>;

/** Context (requirements) of every authenticated Sandbox API operation. */
export type Agent37OpContext = Credentials | HttpClient.HttpClient;

/** Context of `signup`, which sends no credentials. */
export type Agent37PublicOpContext = HttpClient.HttpClient;

/** What every generated Agent API operation fails with besides its own errors. */
export type Agent37AgentOpError = Agent37AgentServiceError | ErrorOf<typeof Agent37AgentProtocol>;

/**
 * Context of every Agent API operation. {@link AgentInstance} is optional and not
 * listed: a call's `instanceId` member can stand in for it.
 */
export type Agent37AgentOpContext = Credentials | HttpClient.HttpClient;

const str = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

/** `{ error: { code, message } }`, or a transport error's `{ error: "<code>", message? }`. */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const { error, message } = body as Record<string, unknown>;
  if (error !== null && typeof error === "object") {
    const nested = error as Record<string, unknown>;
    return { code: str(nested.code), message: str(nested.message) };
  }
  const flat = str(error);
  return flat === undefined && str(message) === undefined
    ? undefined
    : { code: flat, message: str(message) ?? flat };
};

const failures = {
  errorEnvelope,
  // The documented fields (`detail`, `param`, `hint`, `response_id`) sit
  // inside `error`.
  errorFieldsAt: "/error",
  unknownError: (info: RestErrorInfo) => new UnknownAgent37Error(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new Agent37ParseError({ body, cause }),
};

export const Agent37Protocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({ Authorization: `Bearer ${Redacted.value(creds.apiKey)}` }),
  ...failures,
});

/**
 * The Sandbox API origin for a call that sends no credentials: the
 * credentials' `apiBaseUrl` when a layer provides them, else the default.
 */
const publicBaseUrl = /*@__PURE__*/ Effect.flatMap(
  /*@__PURE__*/ Effect.serviceOption(Credentials),
  (creds) =>
    Option.isSome(creds)
      ? Effect.map(creds.value, (config) => config.apiBaseUrl)
      : Effect.succeed(DEFAULT_API_BASE_URL),
);

export const Agent37PublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: publicBaseUrl,
  baseUrl: (apiBaseUrl) => apiBaseUrl,
  headers: () => ({}),
  ...failures,
});

/** The input member that picks the instance for one call (scripts/generate.ts adds it). */
const INSTANCE_MEMBER = "instanceId";

/**
 * The call's own instance and the input without it; `undefined` when the call
 * names none, and {@link InvalidInput} when it can't be a host label.
 */
const ownInstance = (
  input: unknown,
):
  | { readonly instanceId: Checked<InstanceId>; readonly input: unknown }
  | InvalidInput
  | undefined => {
  if (input === null || typeof input !== "object") return undefined;
  const value = (input as Record<string, unknown>)[INSTANCE_MEMBER];
  if (value === undefined) return undefined;
  const { [INSTANCE_MEMBER]: _, ...rest } = input as Record<string, unknown>;
  const invalid = invalidHostLabel(INSTANCE_MEMBER, value);
  if (invalid !== undefined) return invalid;
  // The one place that says a call's instance id is checked: it is a host label.
  return { instanceId: String(value) as Checked<InstanceId>, input: rest };
};

const agentRest = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.gen(function* () {
    const { apiKey, agentBaseUrl } = yield* yield* Credentials;
    // An optional service, like a region: a call's own `instanceId` provides
    // it, and without either the call fails.
    const fromLayer = yield* Effect.serviceOption(AgentInstance);
    if (Option.isNone(fromLayer)) {
      return yield* new ConfigError({
        message:
          "No Agent37 instance: set the call's `instanceId`, provide `Agent37.agentInstance(id)`, or set AGENT37_INSTANCE_ID",
      });
    }
    const instanceId = yield* fromLayer.value;
    return { apiKey, agentBaseUrl, instanceId };
  }),
  // The instance id is a host label: `checkInstance` or `ownInstance` made
  // sure of it.
  baseUrl: (creds) => creds.agentBaseUrl.replace("{instanceId}", creds.instanceId),
  headers: (creds) => ({ "X-Agent37-Key": Redacted.value(creds.apiKey) }),
  ...failures,
});

const withInstance = (instanceId: Checked<InstanceId>) =>
  Effect.provideService(AgentInstance, Effect.succeed(instanceId));

const { call, stream } = agentRest;

/**
 * A call's `instanceId` member, when set, is the AgentInstance for that call and is
 * not sent; one that can't be a host label fails the call with InvalidInput.
 */
export const Agent37AgentProtocol = {
  encode: (args: EncodeArgs) => {
    const own = ownInstance(args.input);
    return own === undefined
      ? agentRest.encode(args)
      : own instanceof InvalidInput
        ? Effect.fail(own)
        : agentRest.encode({ ...args, input: own.input }).pipe(withInstance(own.instanceId));
  },
  decode: agentRest.decode,
  ...(call === undefined
    ? {}
    : {
        call: (operation: Operation, input: unknown) => {
          const own = ownInstance(input);
          return own === undefined
            ? call(operation, input)
            : own instanceof InvalidInput
              ? Effect.fail(own)
              : call(operation, own.input).pipe(withInstance(own.instanceId));
        },
      }),
  ...(stream === undefined
    ? {}
    : {
        stream: (operation: Operation, input: unknown) => {
          const own = ownInstance(input);
          return own === undefined
            ? stream(operation, input)
            : own instanceof InvalidInput
              ? Stream.fail(own)
              : stream(operation, own.input).pipe(
                  Stream.provideService(AgentInstance, Effect.succeed(own.instanceId)),
                );
        },
      }),
};
