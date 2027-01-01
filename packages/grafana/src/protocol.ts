/**
 * GrafanaProtocol -- hand-written.
 *
 * Grafana speaks JSON REST with bearer or basic auth (no response envelope),
 * so the protocol is one `restProtocol` call from `core/protocol-rest`, plus
 * the namespace of the `/apis` routes:
 *
 *   request:  credentials -> `Authorization: Bearer <token>`, or `Basic` for
 *             a user name and password, + optional `X-Grafana-Org-Id`,
 *             resolved from the calling fiber on every request. The legacy
 *             spec's paths are relative to `/api`, so the instance's URL
 *             (which may include a path) is joined with that prefix; the
 *             `/apis` routes start at the instance's URL.
 *             `GrafanaApisProtocol`, which only the `/apis` modules use,
 *             fills in a `{namespace}` the call leaves out, from the
 *             `Namespace` service (src/namespace.ts).
 *
 *   response: 2xx JSON is the payload (sensitive members delivered as
 *             `Redacted`); non-2xx `{ message?, status? }` bodies, and the
 *             `/apis` routes' `Status` objects, map to the operation's typed
 *             error classes by status, then the shared HTTP-status classes,
 *             then {@link UnknownGrafanaError}.
 */

import type { ErrorOf, Protocol, ProtocolOf } from "@distilled.cloud/core/protocol";
import { checkLabel, getAnn } from "@distilled.cloud/core/protocol-http";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import { httpSymbol, type HttpTrait } from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Predicate from "effect/Predicate";
import * as Redacted from "effect/Redacted";
import type * as AST from "effect/SchemaAST";
import { Credentials } from "./credentials.ts";
import { UnknownGrafanaError, GrafanaParseError, type GrafanaServiceError } from "./errors.ts";
import { current as currentNamespace, type Namespace } from "./namespace.ts";

/**
 * What every generated Grafana operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, GrafanaOpError, GrafanaOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type GrafanaOpError = GrafanaServiceError | ErrorOf<typeof GrafanaProtocol>;

/**
 * {@link GrafanaOpError} for the operations of the `/apis` modules. Their
 * protocol can also fail with `NamespaceLookupFailed`, when a namespaced call
 * leaves the namespace to Grafana and Grafana doesn't answer one; a
 * cluster-scoped operation lists it too but never asks.
 */
export type GrafanaApisOpError = GrafanaServiceError | ErrorOf<typeof GrafanaApisProtocol>;

/** Context (requirements) shared by every generated Grafana operation. */
export type GrafanaOpContext = Credentials | HttpClient.HttpClient;

/** {@link GrafanaOpContext} for the operations of the `/apis` modules. */
export type GrafanaApisOpContext = GrafanaOpContext | Namespace;

const namespaced = /*@__PURE__*/ new WeakMap<AST.AST, boolean>();

const isNamespaced = (inputAst: AST.AST): boolean => {
  let known = namespaced.get(inputAst);
  if (known === undefined) {
    known =
      (getAnn(inputAst, httpSymbol) as HttpTrait | undefined)?.uri.includes("{namespace}") === true;
    namespaced.set(inputAst, known);
  }
  return known;
};

/** The protocol of the legacy `/api` operations. */
export const GrafanaProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  // `check` has stripped a trailing `/` and `/api`.
  baseUrl: (creds, { uri }) =>
    uri.startsWith("/apis/") ? creds.apiBaseUrl : `${creds.apiBaseUrl}/api`,
  headers: (creds) => {
    const headers: Record<string, string> = {
      Authorization: Redacted.value(creds.authorization),
    };
    if (creds.orgId !== undefined) {
      headers["X-Grafana-Org-Id"] = String(creds.orgId);
    }
    return headers;
  },
  // Grafana's error body is `{ message?: string, status?: string }` -- the
  // factory's default lenient envelope covers it.
  unknownError: (info) => new UnknownGrafanaError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new GrafanaParseError({ body, cause }),
});

// `decode` wraps `GrafanaProtocol.decode` so a `/legacy`-only bundle drops this object.
const methods = {
  encode: (args) =>
    Effect.gen(function* () {
      if (!isNamespaced(args.inputAst)) return yield* GrafanaProtocol.encode(args);
      const input: { readonly namespace?: unknown } = Predicate.isObject(args.input)
        ? args.input
        : {};
      const namespace = input.namespace ?? (yield* currentNamespace);
      // The schema's label is optional, so core would send an empty one.
      yield* checkLabel("namespace", namespace);
      return yield* GrafanaProtocol.encode({ ...args, input: { ...input, namespace } });
    }),
  decode: (args) => GrafanaProtocol.decode(args),
} satisfies Protocol<unknown, unknown>;

/**
 * The protocol of the `/apis` operations: {@link GrafanaProtocol}, plus the
 * namespace a call leaves out.
 */
export const GrafanaApisProtocol: ProtocolOf<typeof methods> = methods;
