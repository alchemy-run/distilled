/**
 * The namespace an `/apis` call goes to.
 *
 * Grafana keeps one namespace per organization (`default` for organization
 * 1, `org-<id>` for another), or per stack on Grafana Cloud
 * (`stacks-<stack id>`). A call uses its own `namespace` member
 * (`Folder.getFolder({ name, namespace })`), else the {@link Namespace}
 * service.
 *
 * The credentials layers provide that service: with the `namespace` they are
 * given, else with the one Grafana reports for the credentials
 * (`GET /apis/iam.grafana.app/v0alpha1/whoami`), asked by the first call that
 * needs it. That is the organization the `/api` routes act on too: a token
 * belongs to one, and with a user name and password it is
 * `X-Grafana-Org-Id`, or else the user's current organization. A later switch
 * of the current organization is not seen.
 *
 * {@link of} sets another namespace for a scope.
 */

import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkLabel } from "@distilled.cloud/core/protocol-http";
import { responseStatusOf } from "@distilled.cloud/core/response-status";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import type { Config } from "./credentials.ts";
import { NamespaceLookupFailed } from "./errors.ts";

/** Resolves the namespace of an `/apis` call that names none. */
export type NamespaceEffect = Effect.Effect<string, NamespaceLookupFailed, HttpClient.HttpClient>;

export class Namespace
  extends /*@__PURE__*/ Context.Service<Namespace, NamespaceEffect>()("Grafana::Namespace") {}

/** `namespace`, or `ConfigError` when it cannot go into a path. */
export const check = (namespace: string): Effect.Effect<string, ConfigError> =>
  checkLabel("namespace", namespace).pipe(
    Effect.as(namespace),
    Effect.mapError(
      () =>
        new ConfigError({
          message: `Not a Grafana namespace: ${JSON.stringify(String(namespace))}`,
        }),
    ),
  );

/**
 * Send every `/apis` call in a scope to one namespace, e.g.
 * `Namespace.of("stacks-12345")`. Provide it closer to the calls than the
 * credentials layer, which provides a namespace too. A name that cannot go
 * into a path fails with `ConfigError` when the layer is built.
 */
export const of = (namespace: string): Layer.Layer<Namespace, ConfigError> =>
  Layer.effect(
    Namespace,
    Effect.map(check(namespace), (checked) => Effect.succeed(checked)),
  );

const lookupFailed = (reason: string, status?: number) =>
  new NamespaceLookupFailed({
    message: `Could not look up the Grafana namespace (GET /apis/iam.grafana.app/v0alpha1/whoami): ${reason}`,
    status,
  });

const reasonOf = (cause: { readonly _tag: string; readonly message?: unknown }): string =>
  Predicate.isString(cause.message) && cause.message !== "" ? cause.message : cause._tag;

const askGrafana = (config: Checked<Config>): NamespaceEffect =>
  loadModule(() => import("./whoami-operation.ts")).pipe(
    Effect.flatMap(({ whoami }) => whoami(config)),
    Effect.mapError((cause) => lookupFailed(reasonOf(cause), responseStatusOf(cause))),
    // Under `lenient` a 200 body can be `null` or text.
    Effect.map((answer) => answer?.namespace),
    Effect.flatMap((namespace) =>
      !Predicate.isString(namespace) || namespace === ""
        ? Effect.fail(lookupFailed("the answer has no namespace"))
        : Effect.mapError(check(namespace), (cause) => lookupFailed(cause.message)),
    ),
  );

/**
 * The namespace Grafana reports for these credentials. The effect asks once:
 * concurrent first calls share one request, and the next call asks again
 * after a failure.
 */
export const lookup = (config: Checked<Config>): NamespaceEffect =>
  refreshing(askGrafana(config), () => Infinity, {
    onTimeout: (timeoutMs) => lookupFailed(`no answer after ${timeoutMs / 1000} s`),
  });

/**
 * The namespace an `/apis` call without one goes to, for example to keep it
 * as an attribute: `const namespace = yield* Grafana.Namespace.current`.
 */
export const current: Effect.Effect<
  string,
  NamespaceLookupFailed,
  Namespace | HttpClient.HttpClient
> = /*@__PURE__*/ Effect.flatten(Namespace);
