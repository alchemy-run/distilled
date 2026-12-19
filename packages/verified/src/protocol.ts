/**
 * Verified protocols -- the shared bearer-REST protocol, once per API.
 *
 * Both Verified APIs are plain JSON with no success envelope, on one host:
 * the eSign API at the credentials' `baseUrl`
 * (`https://app.verified.eu/api`) and the AML API at `<baseUrl>/aml/v1`. So
 * each generated module calls its own protocol, `EsignProtocol` or
 * `AmlProtocol`; both read the one `Credentials` service.
 *
 *   request:  `Authorization: Bearer <token>` and `X-Namespace: <namespace>`
 *             (the call's `namespace`, else the credentials'; see
 *             namespace.ts). The call's `namespace` is taken out of the
 *             input before the request is built, so it never reaches the
 *             body.
 *
 *   response: 2xx JSON is the payload. A failure body is
 *             `{ error: { status, message } }` (AML) or `{ message }`,
 *             `{ code, message }`, `{ err }` (eSign); its message becomes
 *             the error's `message`.
 */

import type { DecodeArgs, EncodeArgs, ErrorOf, ProtocolOf } from "@distilled.cloud/core/protocol";
import { InvalidInput } from "@distilled.cloud/core/protocol-http";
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
import { Credentials, invalidNamespace, LoginBaseUrl } from "./credentials.ts";
import { UnknownVerifiedError, VerifiedParseError, type VerifiedServiceError } from "./errors.ts";
import type { NamespaceInput } from "./namespace.ts";

/**
 * What every generated Verified operation fails with besides its own
 * errors: the service's errors, and the protocol's. Generated service files
 * annotate operations with
 * `API.OperationMethod<I, O, VerifiedOpError, VerifiedOpContext>` explicitly
 * so the compiler never infers these back out of the schema generics.
 */
// Both protocols are built the same way, so they fail the same ways.
export type VerifiedOpError =
  | VerifiedServiceError
  | ErrorOf<typeof EsignProtocol | typeof EsignPublicProtocol>;

/** Context (requirements) shared by every generated Verified operation. */
export type VerifiedOpContext = Credentials | HttpClient.HttpClient;

/** Context of the login, which sends no credentials. */
export type VerifiedPublicOpContext = HttpClient.HttpClient;

/** The call's own namespace, for the credentials of that one call. */
const CallNamespace = /*@__PURE__*/ Context.Reference<string | undefined>(
  "@distilled.cloud/verified/CallNamespace",
  { defaultValue: () => undefined },
);

/** The credentials with the call's namespace over the layer's. */
const credentials = /*@__PURE__*/ Effect.gen(function* () {
  const creds = yield* yield* Credentials;
  const namespace = yield* CallNamespace;
  return namespace === undefined ? creds : { ...creds, namespace };
});

const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const nested =
    b.error !== null && typeof b.error === "object" ? (b.error as Record<string, unknown>) : b;
  const message =
    typeof nested.message === "string"
      ? nested.message
      : typeof b.err === "string"
        ? b.err
        : typeof b.error === "string"
          ? b.error
          : undefined;
  const code = typeof b.code === "string" || typeof b.code === "number" ? b.code : undefined;
  return { code, message };
};

const failures = {
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownVerifiedError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new VerifiedParseError({ body, cause }),
};

const rest = (path: string) =>
  restProtocol({
    // Resolved on the calling fiber per request.
    credentials,
    baseUrl: (creds) => `${creds.baseUrl}${path}`,
    headers: (creds) => ({
      Authorization: `Bearer ${Redacted.value(creds.token)}`,
      ...(creds.namespace === undefined ? {} : { "X-Namespace": creds.namespace }),
    }),
    // The docs create an envelope with `POST ... {}`; a bodied call with no
    // body members sends that `{}`.
    emptyJsonBody: true,
    ...failures,
  });

const publicRest = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.map(Effect.service(LoginBaseUrl), (baseUrl) => baseUrl),
  baseUrl: (baseUrl: string) => baseUrl,
  headers: () => ({}),
  ...failures,
});

/**
 * The input without its `namespace`, and that namespace; a namespace that
 * can't be a header is refused with `InvalidInput`.
 */
const splitNamespace = (
  input: unknown,
): { readonly input: unknown; readonly namespace: string | undefined } | InvalidInput => {
  if (input === null || typeof input !== "object" || !("namespace" in input)) {
    return { input, namespace: undefined };
  }
  const { namespace, ...rest } = input as NamespaceInput & Record<string, unknown>;
  if (namespace === undefined) return { input: rest, namespace: undefined };
  const invalid = typeof namespace === "string" ? invalidNamespace(namespace) : "not a string";
  return invalid === undefined
    ? { input: rest, namespace }
    : new InvalidInput({ member: "namespace", message: invalid });
};

/**
 * `rest` with the call's `namespace` applied to its credentials. It keeps
 * only `encode` and `decode`, so every call builds its request through
 * `encode` (`API.make` sends it and decodes the response); the REST
 * protocol's whole-call `call` would read the input past the namespace.
 */
const withNamespace = <P extends ReturnType<typeof rest>>(protocol: P) => ({
  encode: (args: EncodeArgs) => {
    const split = splitNamespace(args.input);
    return split instanceof InvalidInput
      ? Effect.fail(split)
      : protocol
          .encode({ ...args, input: split.input })
          .pipe(Effect.provideService(CallNamespace, split.namespace));
  },
  decode: (args: DecodeArgs) => protocol.decode(args),
});

const esign = /*@__PURE__*/ withNamespace(/*@__PURE__*/ rest(""));
const aml = /*@__PURE__*/ withNamespace(/*@__PURE__*/ rest("/aml/v1"));
const esignPublic = {
  encode: (args: EncodeArgs) => {
    const split = splitNamespace(args.input);
    return split instanceof InvalidInput
      ? Effect.fail(split)
      : publicRest.encode({ ...args, input: split.input });
  },
  decode: (args: DecodeArgs) => publicRest.decode(args),
};

/** The eSign API: envelopes, documents, recipients, signing. */
export const EsignProtocol: ProtocolOf<typeof esign> = esign;
/** The eSign operations that send no credentials: the login. */
export const EsignPublicProtocol: ProtocolOf<typeof esignPublic> = esignPublic;
/** The AML API v3: projects, persons, assessments, forms, workflows. */
export const AmlProtocol: ProtocolOf<typeof aml> = aml;
