/**
 * Grafana credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber).
 *
 * Grafana authenticates HTTP API requests in one of two ways:
 *
 *   - a service account token, sent as `Authorization: Bearer <token>`
 *     ({@link fromApiKey});
 *   - a user's name and password, sent as HTTP Basic ({@link fromBasicAuth}).
 *     A new self-hosted Grafana has no service account yet, so creating the
 *     first one takes the admin user.
 *
 * The optional `X-Grafana-Org-Id` header selects the organization the action
 * applies to.
 *
 * `apiBaseUrl` is the instance's URL, which may include the path Grafana is
 * served under. The legacy OpenAPI document's server URL is `/api` and its
 * paths are relative to that prefix, so the protocol appends `/api` for
 * those; the `/apis` routes start at the instance's URL.
 */

import { toBase64 } from "@distilled.cloud/core/base64";
import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";

/** Grafana OSS default listen address (the instance origin, not `/api`). */
export const DEFAULT_API_BASE_URL = "http://localhost:3000";

export interface Config {
  /** The whole `Authorization` header value: `Bearer ...` or `Basic ...`. */
  readonly authorization: Redacted.Redacted<string>;
  /** The instance's URL, with the path it is served under, if any. */
  readonly apiBaseUrl: string;
  readonly orgId?: number | string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "GrafanaCredentials",
  ) {}

const refuse = (message: string) => Effect.fail(new ConfigError({ message }));

/**
 * Check `config`, for a `Credentials` layer of your own. It fails with
 * `ConfigError` unless:
 *
 *   - `authorization` has a scheme and a credential after it, such as the
 *     token in `Bearer <token>`;
 *   - `apiBaseUrl` is an `http:` or `https:` URL, with no user name,
 *     password, query or fragment. It may have a path, because Grafana can be
 *     served under one, which core `originFromConfig` refuses;
 *   - `orgId`, when set, is a positive whole number, written plainly: Grafana
 *     reads `X-Grafana-Org-Id` as a base-10 integer and acts in the user's
 *     default organization when it can't, so `"1e3"` or `"0x10"` would
 *     silently act in the wrong one.
 *
 * The checked `apiBaseUrl` has no trailing `/` or `/api`, and the checked
 * `orgId` is a number. No message repeats a value, because a URL or a header
 * can hold a secret.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const authorization = Redacted.value(config.authorization);
  const space = authorization.indexOf(" ");
  if (space <= 0 || authorization.slice(space + 1).trim() === "") {
    return refuse("The Grafana credential must not be empty");
  }
  const url = URL.parse(config.apiBaseUrl);
  if (url === null || (url.protocol !== "https:" && url.protocol !== "http:")) {
    return refuse("The Grafana URL must be an http: or https: URL");
  }
  if (url.username !== "" || url.password !== "") {
    return refuse(
      "The Grafana URL must not hold a user name or password: use fromBasicAuth instead",
    );
  }
  if (url.search !== "" || url.hash !== "") {
    return refuse("The Grafana URL must not have a query or a fragment");
  }
  const orgId = config.orgId === undefined ? undefined : Number(config.orgId);
  if (
    orgId !== undefined &&
    !(Number.isSafeInteger(orgId) && orgId > 0 && String(orgId) === String(config.orgId))
  ) {
    return refuse("The Grafana organization ID must be a positive whole number");
  }
  const apiBaseUrl = `${url.origin}${url.pathname}`.replace(/\/+$/, "").replace(/\/api$/, "");
  // The one place that says a Config is checked.
  return Effect.succeed({ ...config, apiBaseUrl, orgId } as Checked<Config>);
};

const bearer = (token: Redacted.Redacted<string>): Redacted.Redacted<string> =>
  Redacted.make(`Bearer ${Redacted.value(token)}`);

/**
 * HTTP Basic ends the user name at the first `:`, so a name that holds one
 * would sign in as another user.
 */
const basic = (
  username: string,
  password: Redacted.Redacted<string>,
): Effect.Effect<Redacted.Redacted<string>, ConfigError> =>
  username === "" || username.includes(":")
    ? refuse('The Grafana username must not be empty or contain ":"')
    : Redacted.value(password) === ""
      ? refuse("The Grafana password must not be empty")
      : Effect.succeed(
          Redacted.make(`Basic ${toBase64(`${username}:${Redacted.value(password)}`)}`),
        );

/** Where a Grafana is and which organization to act in. */
export interface InstanceConfig {
  /** The instance's URL, with the path it is served under. Default {@link DEFAULT_API_BASE_URL}. */
  readonly apiBaseUrl?: string;
  readonly orgId?: number | string;
}

/**
 * A checked {@link Config} for a service account token, for a caller that
 * provides `Credentials` per call. Run it first, then provide the result:
 * `Effect.provideService(Credentials, Effect.succeed(config))`. Providing
 * this effect itself type-checks, but then every call fails with
 * `ConfigError`, which is not in the operation's error type.
 */
export const configFromApiKey = (
  config: InstanceConfig & { readonly apiKey: Redacted.Redacted<string> },
): Effect.Effect<Checked<Config>, ConfigError> =>
  check({
    authorization: bearer(config.apiKey),
    apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    orgId: config.orgId,
  });

/**
 * A checked {@link Config} for a Grafana user's name and password. Run it
 * first and provide the result, as for {@link configFromApiKey}.
 */
export const configFromBasicAuth = (
  config: InstanceConfig & {
    readonly username: string;
    readonly password: Redacted.Redacted<string>;
  },
): Effect.Effect<Checked<Config>, ConfigError> =>
  Effect.flatMap(basic(config.username, config.password), (authorization) =>
    check({
      authorization,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      orgId: config.orgId,
    }),
  );

/** A layer that resolves `config` once, when it is built. */
const layer = (
  config: Effect.Effect<Checked<Config>, ConfigError>,
): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(config, (checked) => Effect.succeed(checked)),
  );

/** Layer from a redacted service account token + optional instance URL / org. */
export const fromApiKey = (
  config: InstanceConfig & { readonly apiKey: Redacted.Redacted<string> },
): Layer.Layer<Credentials, ConfigError> => layer(configFromApiKey(config));

/**
 * Layer from a Grafana user's name and redacted password + optional instance
 * URL / org. Self-hosted Grafana only: Grafana Cloud takes service account
 * tokens.
 */
export const fromBasicAuth = (
  config: InstanceConfig & {
    readonly username: string;
    readonly password: Redacted.Redacted<string>;
  },
): Layer.Layer<Credentials, ConfigError> => layer(configFromBasicAuth(config));

/** An optional variable. An empty one counts as unset. */
const optional = (name: string) =>
  EffectConfig.option(EffectConfig.String(name)).pipe(
    EffectConfig.map((value) => Option.getOrUndefined(Option.filter(value, (v) => v !== ""))),
  );

/** An optional secret. A blank one counts as unset, as in gcx. */
const optionalRedacted = (name: string) =>
  EffectConfig.option(EffectConfig.Redacted(name)).pipe(
    EffectConfig.map((value) =>
      Option.getOrUndefined(Option.filter(value, (secret) => Redacted.value(secret).trim() !== "")),
    ),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ optionalRedacted("GRAFANA_TOKEN"),
  user: /*@__PURE__*/ optional("GRAFANA_USER"),
  password: /*@__PURE__*/ optionalRedacted("GRAFANA_PASSWORD"),
  url: /*@__PURE__*/ optional("GRAFANA_URL"),
  orgId: /*@__PURE__*/ optional("GRAFANA_ORG_ID"),
});

/**
 * Reads GRAFANA_TOKEN, or GRAFANA_USER and GRAFANA_PASSWORD (the names
 * Grafana's CLI, gcx, reads), plus GRAFANA_URL (optional instance URL) and
 * GRAFANA_ORG_ID (optional). The token wins when both are set, and a blank
 * token or password counts as unset, as in gcx. It reads through whatever
 * `ConfigProvider` is installed, and only the process environment when none
 * is.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ Effect.gen(function* () {
    const env = yield* envConfig.pipe(
      Effect.mapError(
        (cause) =>
          new ConfigError({ message: `Failed to read Grafana configuration: ${cause.message}` }),
      ),
    );
    const instance = { apiBaseUrl: env.url, orgId: env.orgId };
    if (env.token !== undefined) {
      return yield* configFromApiKey({ apiKey: env.token, ...instance });
    }
    if (env.user !== undefined && env.password !== undefined) {
      return yield* configFromBasicAuth({
        username: env.user,
        password: env.password,
        ...instance,
      });
    }
    if (env.user !== undefined || env.password !== undefined) {
      const [set, unset] =
        env.user !== undefined
          ? ["GRAFANA_USER", "GRAFANA_PASSWORD"]
          : ["GRAFANA_PASSWORD", "GRAFANA_USER"];
      return yield* new ConfigError({
        message: `${set} is set but ${unset} is not: set both, or GRAFANA_TOKEN`,
      });
    }
    return yield* new ConfigError({
      message:
        "GRAFANA_TOKEN, or GRAFANA_USER and GRAFANA_PASSWORD, environment variables are required",
    });
  }),
);
