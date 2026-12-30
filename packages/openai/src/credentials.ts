/**
 * OpenAI credentials -- hand-written.
 *
 * Two services, for OpenAI's two kinds of key. {@link Credentials} holds a
 * project API key (https://platform.openai.com/api-keys), which every module
 * but `admin` uses. {@link AdminCredentials} holds an admin key
 * (https://platform.openai.com/settings/organization/admin-keys), which the
 * organization administration operations of `@distilled.cloud/openai/admin`
 * require; they refuse a project key, and the other modules refuse an admin
 * key.
 *
 * A layer reads and checks its configuration when it is built and fails there
 * with `ConfigError`.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.openai.com/v1";

export interface Config {
  /** Sent as `Authorization: Bearer`. */
  readonly apiKey: Redacted.Redacted<string>;
  /** API root, the version path included. */
  readonly apiBaseUrl: string;
  /** Sent as `OpenAI-Organization`, for a key of a user in several organizations. */
  readonly organization?: string | undefined;
  /** Sent as `OpenAI-Project`, for a key that reaches several projects. */
  readonly project?: string | undefined;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "OpenAICredentials",
  ) {}

export class AdminCredentials
  extends /*@__PURE__*/ Context.Service<AdminCredentials, Effect.Effect<Config>>()(
    "OpenAIAdminCredentials",
  ) {}

export interface ConfigInput {
  readonly apiKey: Redacted.Redacted<string>;
  /** Default {@link DEFAULT_API_BASE_URL}. A proxy's URL may have a path. */
  readonly apiBaseUrl?: string | undefined;
  readonly organization?: string | undefined;
  readonly project?: string | undefined;
}

const refuse = (message: string) => Effect.fail(new ConfigError({ message }));

/**
 * Check a configuration: the key is set, and `apiBaseUrl` is an `http(s)`
 * URL with no query or fragment. For a credentials layer of your own.
 */
export const check = (
  config: ConfigInput,
): Effect.Effect<EffectConfig.Checked<Config>, ConfigError> => {
  if (Redacted.value(config.apiKey).trim() === "") return refuse("The OpenAI API key is empty");
  const given = config.apiBaseUrl ?? DEFAULT_API_BASE_URL;
  const url = URL.canParse(given) ? new URL(given) : undefined;
  if (
    url === undefined ||
    (url.protocol !== "https:" && url.protocol !== "http:") ||
    url.search !== "" ||
    url.hash !== "" ||
    url.username !== "" ||
    url.password !== ""
  ) {
    return refuse(
      "The OpenAI apiBaseUrl must be an http(s) URL with no user, query or fragment, such as https://api.openai.com/v1",
    );
  }
  return Effect.succeed({
    apiKey: config.apiKey,
    apiBaseUrl: url.href.replace(/\/+$/, ""),
    organization: config.organization,
    project: config.project,
  } as EffectConfig.Checked<Config>);
};

/** {@link Credentials} from a project API key. */
export const fromApiKey = (config: ConfigInput): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, Effect.map(check(config), Effect.succeed));

/** {@link AdminCredentials} from an admin key. */
export const fromAdminKey = (config: ConfigInput): Layer.Layer<AdminCredentials, ConfigError> =>
  Layer.effect(AdminCredentials, Effect.map(check(config), Effect.succeed));

const fromEnv = (keyName: string) =>
  Effect.gen(function* () {
    const apiKey = yield* EffectConfig.get(keyName);
    if (!apiKey) {
      return yield* new ConfigError({ message: `${keyName} environment variable is required` });
    }
    const config = yield* check({
      apiKey: Redacted.make(apiKey),
      apiBaseUrl: (yield* EffectConfig.get("OPENAI_BASE_URL")) || undefined,
      organization: (yield* EffectConfig.get("OPENAI_ORG_ID")) || undefined,
      project: (yield* EffectConfig.get("OPENAI_PROJECT_ID")) || undefined,
    });
    return Effect.succeed(config);
  });

/**
 * {@link Credentials} from `OPENAI_API_KEY` and, when set, `OPENAI_BASE_URL`,
 * `OPENAI_ORG_ID` and `OPENAI_PROJECT_ID`, the names OpenAI's own SDKs read.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ fromEnv("OPENAI_API_KEY"),
);

/** {@link AdminCredentials} from `OPENAI_ADMIN_KEY` and the same optional variables. */
export const AdminCredentialsFromEnv: Layer.Layer<AdminCredentials, ConfigError> =
  /*@__PURE__*/ Layer.effect(AdminCredentials, /*@__PURE__*/ fromEnv("OPENAI_ADMIN_KEY"));
