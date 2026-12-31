/**
 * The namespace an `/apis` call goes to.
 *
 * Grafana keeps one namespace per organization (`default` for organization
 * 1, `org-<id>` for another), or per stack on Grafana Cloud
 * (`stacks-<stack id>`). A call picks its namespace in this order:
 *
 * 1. the call's own `namespace` member (`Folder.getFolder({ name, namespace })`)
 * 2. the {@link Namespace} layer for every call in a scope
 *    (`Effect.provide(Namespace.of("stacks-12345"))`)
 * 3. the namespace Grafana reports for the credentials
 *    (`GET /apis/iam.grafana.app/v0alpha1/whoami`), asked once per
 *    credentials. A later switch of a user's current organization is not
 *    seen.
 *
 * {@link current} gives that namespace.
 *
 * The lookup answers the organization the credentials act on, the same one
 * the `/api` routes use: a token's own organization, or with a user name and
 * password, `X-Grafana-Org-Id` or else the user's current organization.
 */

import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkLabel } from "@distilled.cloud/core/protocol-http";
import { responseStatusOf } from "@distilled.cloud/core/response-status";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import { Credentials, type Config } from "./credentials.ts";
import { NamespaceLookupFailed } from "./errors.ts";

export class Namespace
  extends /*@__PURE__*/ Context.Service<Namespace, string>()("Grafana::Namespace") {}

/**
 * Send every `/apis` call in a scope to one namespace, e.g.
 * `Namespace.of("stacks-12345")`. A name that cannot go into a path fails
 * with `ConfigError` when the layer is built.
 */
export const of = (namespace: string): Layer.Layer<Namespace, ConfigError> =>
  Layer.effect(
    Namespace,
    checkLabel("namespace", namespace).pipe(
      Effect.as(namespace),
      Effect.mapError(
        () =>
          new ConfigError({
            message: `Not a Grafana namespace: ${JSON.stringify(String(namespace))}`,
          }),
      ),
    ),
  );

const lookupFailed = (reason: string, status: number | undefined) =>
  new NamespaceLookupFailed({
    message: `Could not look up the Grafana namespace (GET /apis/iam.grafana.app/v0alpha1/whoami): ${reason}`,
    status,
  });

const reasonOf = (cause: { readonly _tag: string; readonly message?: unknown }): string =>
  Predicate.isString(cause.message) && cause.message !== "" ? cause.message : cause._tag;

// The lookup runs on the calling fiber's `HttpClient` and `Retry`: there is no
// layer-built client to capture. `whoami` is not namespaced, so
// `GrafanaApisProtocol` sends it without asking for a namespace.
/** One `GET /apis/iam.grafana.app/v0alpha1/whoami` with exactly these credentials. */
const askGrafana = (
  config: Checked<Config>,
): Effect.Effect<string, NamespaceLookupFailed, HttpClient.HttpClient> =>
  loadModule(() => import("./whoami-operation.ts")).pipe(
    Effect.flatMap(({ getWhoAmI }) =>
      getWhoAmI({}).pipe(
        Effect.provide(lenient),
        Effect.provideService(Credentials, Effect.succeed(config)),
      ),
    ),
    Effect.mapError((cause) => lookupFailed(reasonOf(cause), responseStatusOf(cause))),
    // Under `lenient` a 200 body can be `null` or text: read the member with `?.`.
    Effect.map((answer) => answer?.namespace),
    Effect.flatMap((namespace) =>
      !Predicate.isString(namespace) || namespace === ""
        ? Effect.fail(lookupFailed("the answer has no namespace", undefined))
        : checkLabel("namespace", namespace).pipe(
            Effect.mapError(() =>
              lookupFailed(
                `the answer ${JSON.stringify(String(namespace))} cannot go into a path`,
                undefined,
              ),
            ),
            Effect.as(namespace),
          ),
    ),
  );

// The layers in ./credentials.ts hand every call the same `Config` object.
const lookups = /*@__PURE__*/ new WeakMap<
  Checked<Config>,
  Effect.Effect<string, NamespaceLookupFailed, HttpClient.HttpClient>
>();

/**
 * The namespace Grafana reports for these credentials, asked once per
 * checked `Config` (core `refreshing`): concurrent first calls share one
 * request, and a failure is asked again by the next call. A caller's
 * unbounded `Retry` still ends at 60 s.
 */
const lookup = (
  config: Checked<Config>,
): Effect.Effect<string, NamespaceLookupFailed, HttpClient.HttpClient> => {
  let cached = lookups.get(config);
  if (cached === undefined) {
    cached = refreshing(askGrafana(config), () => Infinity, {
      onTimeout: (timeoutMs) => lookupFailed(`no answer after ${timeoutMs / 1000} s`, undefined),
    });
    lookups.set(config, cached);
  }
  return cached;
};

/**
 * The namespace an `/apis` call without one goes to: the {@link Namespace}
 * layer, else the one Grafana reports for the credentials. For example, to
 * keep it as an attribute:
 * `const namespace = yield* Grafana.Namespace.current`.
 */
export const current: Effect.Effect<
  string,
  NamespaceLookupFailed,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ Effect.gen(function* () {
  const layer = yield* Effect.serviceOption(Namespace);
  if (Option.isSome(layer)) return layer.value;
  return yield* lookup(yield* Effect.flatten(Credentials));
});
