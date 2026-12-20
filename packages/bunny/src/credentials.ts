/**
 * bunny.net credentials -- hand-written.
 *
 * Two keys, both sent as the `AccessKey` header:
 *
 * - {@link Credentials}: the account API key (dashboard > Account > API
 *   key, `BUNNYNET_API_KEY`). It works on every API but Edge Storage: core,
 *   scripting, containers, database and shield on `api.bunny.net` (Edge
 *   Script logs on `scripting-logging.bunny.net`), stream on
 *   `video.bunnycdn.com`, logging on `logging.bunnycdn.com` and origin
 *   errors on `cdn-origin-logging.bunny.net`. Stream also accepts a video
 *   library's own API key (`VideoLibrary.ApiKey`): give that as `apiKey` to
 *   call `stream` with nothing else.
 * - {@link StorageCredentials}: a storage zone's password
 *   (`StorageZone.Password`, or the read-only one), for the files in that
 *   zone. The account key is refused there.
 *
 * A storage zone lives in one region, and the region picks the host: a
 * call's own `region` member, else the layer's (default `de`, the main
 * region `storage.bunnycdn.com`).
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}, {@link checkStorage}): a missing key, a base URL that is
 * not an origin, or a region that can't be a host label is a `ConfigError`
 * at setup, and no call fails for it.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { invalidHostLabelConfig, originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import type * as Redacted from "effect/Redacted";

// =============================================================================
// Account key
// =============================================================================

/** The origin of each host the account key calls. */
export interface BaseUrls {
  /** Core, scripting, shield; containers under `/mc`, database under `/database`. */
  readonly api: string;
  /** Edge Script logs. */
  readonly scriptingLogs: string;
  readonly stream: string;
  readonly logging: string;
  readonly originErrors: string;
}

/** Production hosts, from each document's `servers`. */
export const DEFAULT_BASE_URLS: BaseUrls = {
  api: "https://api.bunny.net",
  scriptingLogs: "https://scripting-logging.bunny.net",
  stream: "https://video.bunnycdn.com",
  logging: "https://logging.bunnycdn.com",
  originErrors: "https://cdn-origin-logging.bunny.net",
};

export interface Config {
  /** The account API key, or a video library's key for `stream` alone. */
  readonly apiKey: Redacted.Redacted<string>;
  readonly baseUrls: BaseUrls;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "BunnyCredentials",
  ) {}

/**
 * Check `config`: fails with `ConfigError` for a base URL that is not an
 * origin. For a `Credentials` layer of your own, for example one that
 * rotates keys.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const origins: { -readonly [K in keyof BaseUrls]: string } = { ...config.baseUrls };
  for (const name of Object.keys(origins) as Array<keyof BaseUrls>) {
    const origin = originFromConfig(`bunny.net ${name} base URL`, origins[name]);
    if (origin instanceof ConfigError) return Effect.fail(origin);
    origins[name] = origin;
  }
  // The one place that says a Config is checked.
  return Effect.succeed({ apiKey: config.apiKey, baseUrls: origins } as Checked<Config>);
};

/**
 * The hosts of the operations that send no credentials. Default
 * {@link DEFAULT_BASE_URLS}; `CredentialsFromEnv` and `credentials` set it to
 * their checked base URLs.
 */
export const ApiBaseUrls = /*@__PURE__*/ Context.Reference<Effect.Effect<BaseUrls>>(
  "BunnyApiBaseUrls",
  { defaultValue: () => Effect.succeed(DEFAULT_BASE_URLS) },
);

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(Effect.flatMap(config, check), (checked) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed(checked)),
        Layer.succeed(ApiBaseUrls, Effect.succeed(checked.baseUrls)),
      ),
    ),
  );

const optionalString = (name: string) =>
  EffectConfig.String(name).pipe(EffectConfig.option, EffectConfig.map(Option.getOrUndefined));

/** Why a read of `name` failed: it is missing, or the provider could not be read. */
const unreadable = (name: string) => () =>
  new ConfigError({ message: `${name} environment variable is required`, key: name });

/**
 * Reads `BUNNYNET_API_KEY` (required) and `BUNNYNET_API_BASE_URL` (optional,
 * the `api.bunny.net` origin), once: when the layer is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ EffectConfig.all({
    apiKey: /*@__PURE__*/ EffectConfig.Redacted("BUNNYNET_API_KEY"),
    api: /*@__PURE__*/ optionalString("BUNNYNET_API_BASE_URL"),
  }).pipe(
    /*@__PURE__*/ Effect.map(({ apiKey, api }) => ({
      apiKey,
      baseUrls: api === undefined ? DEFAULT_BASE_URLS : { ...DEFAULT_BASE_URLS, api },
    })),
    /*@__PURE__*/ Effect.mapError(/*@__PURE__*/ unreadable("BUNNYNET_API_KEY")),
  ),
);

/** Credentials from a redacted key and optional base URLs. */
export const credentials = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly baseUrls?: Partial<BaseUrls>;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      apiKey: config.apiKey,
      baseUrls: { ...DEFAULT_BASE_URLS, ...config.baseUrls },
    }),
  );

// =============================================================================
// Edge Storage
// =============================================================================

/**
 * A storage region, the code of a storage zone's `Region` in any case:
 * `de` (the main region), `uk`, `ny`, `la`, `sg`, `se`, `br`, `jh`, `syd`.
 * It picks the host a storage call goes to.
 */
export type StorageRegion = string;

/** The main region, served from `storage.bunnycdn.com` itself. */
export const DEFAULT_STORAGE_REGION: StorageRegion = "de";

export interface StorageConfig {
  /** The storage zone's password, or its read-only password. */
  readonly password: Redacted.Redacted<string>;
  /** The region of a call that names none. */
  readonly region: StorageRegion;
  /**
   * An origin every storage call goes to, whatever its region: a proxy or a
   * test server.
   */
  readonly baseUrl?: string | undefined;
}

/** What the service resolves: a {@link StorageConfig} that passed {@link checkStorage}. */
export class StorageCredentials
  extends /*@__PURE__*/ Context.Service<
    StorageCredentials,
    Effect.Effect<Checked<StorageConfig>>
  >()("BunnyStorageCredentials") {}

/**
 * Check `config`: fails with `ConfigError` for a region that can't be a
 * host label, or a `baseUrl` that is not an origin. For a
 * `StorageCredentials` layer of your own.
 */
export const checkStorage = (
  config: StorageConfig,
): Effect.Effect<Checked<StorageConfig>, ConfigError> => {
  const region = config.region.toLowerCase();
  const invalid = invalidHostLabelConfig("bunny.net storage region", region);
  if (invalid !== undefined) return Effect.fail(invalid);
  const baseUrl =
    config.baseUrl === undefined
      ? undefined
      : originFromConfig("bunny.net storage base URL", config.baseUrl);
  if (baseUrl instanceof ConfigError) return Effect.fail(baseUrl);
  // The one place that says a StorageConfig is checked.
  return Effect.succeed({ password: config.password, region, baseUrl } as Checked<StorageConfig>);
};

const storageLayer = (
  config: Effect.Effect<StorageConfig, ConfigError>,
): Layer.Layer<StorageCredentials, ConfigError> =>
  Layer.effect(
    StorageCredentials,
    Effect.map(Effect.flatMap(config, checkStorage), (checked) => Effect.succeed(checked)),
  );

/**
 * Reads `BUNNYNET_STORAGE_PASSWORD` (required) and `BUNNYNET_STORAGE_REGION`
 * (optional, default `de`), once: when the layer is built.
 */
export const StorageCredentialsFromEnv: Layer.Layer<StorageCredentials, ConfigError> =
  /*@__PURE__*/ storageLayer(
    /*@__PURE__*/ EffectConfig.all({
      password: /*@__PURE__*/ EffectConfig.Redacted("BUNNYNET_STORAGE_PASSWORD"),
      region: /*@__PURE__*/ EffectConfig.String("BUNNYNET_STORAGE_REGION").pipe(
        /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_STORAGE_REGION),
      ),
    }).pipe(/*@__PURE__*/ Effect.mapError(/*@__PURE__*/ unreadable("BUNNYNET_STORAGE_PASSWORD"))),
  );

/**
 * Storage credentials from a zone's redacted password and its region, e.g.
 * the `Password` and `Region` of a `Core.getStorageZone` result.
 */
export const storageCredentials = (config: {
  readonly password: Redacted.Redacted<string>;
  readonly region?: StorageRegion;
  readonly baseUrl?: string;
}): Layer.Layer<StorageCredentials, ConfigError> =>
  storageLayer(
    Effect.succeed({
      password: config.password,
      region: config.region ?? DEFAULT_STORAGE_REGION,
      baseUrl: config.baseUrl,
    }),
  );
