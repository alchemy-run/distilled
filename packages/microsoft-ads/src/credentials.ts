/**
 * Microsoft Advertising (Bing Ads v13 REST) credentials -- hand-written.
 *
 * Microsoft Advertising REST requests authenticate with:
 *   - `Authorization: Bearer <accessToken>` (OAuth 2.0 token with scope
 *     `https://ads.microsoft.com/ads.manage`)
 *   - `DeveloperToken: <developerToken>` (universal sandbox token: `BBD37VB98`)
 *   - optional `CustomerId` and `CustomerAccountId` scoping headers (required
 *     by advertiser-scoped services such as Campaign Management, Bulk,
 *     Reporting, and AdInsight; optional for customer-discovery calls such as
 *     `customerManagement.getCurrentUser`).
 *
 * Six services are served across five hostnames, with separate production and
 * sandbox environments (`environment: "production" | "sandbox"`). Every origin
 * and required field is validated once when the layer is built ({@link check})
 * so bad configuration fails with `ConfigError` at setup, never mid-call.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export type Environment = "production" | "sandbox";

export interface ServiceEndpoints {
  readonly campaignBaseUrl: string;
  readonly bulkBaseUrl: string;
  readonly reportingBaseUrl: string;
  readonly adInsightBaseUrl: string;
  readonly clientCenterBaseUrl: string;
}

/** Microsoft Advertising v13 production REST hosts. */
export const PRODUCTION_ENDPOINTS: ServiceEndpoints = {
  campaignBaseUrl: "https://campaign.api.bingads.microsoft.com",
  bulkBaseUrl: "https://bulk.api.bingads.microsoft.com",
  reportingBaseUrl: "https://reporting.api.bingads.microsoft.com",
  adInsightBaseUrl: "https://adinsight.api.bingads.microsoft.com",
  clientCenterBaseUrl: "https://clientcenter.api.bingads.microsoft.com",
};

/** Microsoft Advertising v13 sandbox REST hosts. */
export const SANDBOX_ENDPOINTS: ServiceEndpoints = {
  campaignBaseUrl: "https://campaign.api.sandbox.bingads.microsoft.com",
  bulkBaseUrl: "https://bulk.api.sandbox.bingads.microsoft.com",
  reportingBaseUrl: "https://reporting.api.sandbox.bingads.microsoft.com",
  adInsightBaseUrl: "https://adinsight.api.sandbox.bingads.microsoft.com",
  clientCenterBaseUrl: "https://clientcenter.api.sandbox.bingads.microsoft.com",
};

/**
 * Microsoft's documented universal sandbox developer token. Works only against
 * {@link SANDBOX_ENDPOINTS}.
 */
export const SANDBOX_DEVELOPER_TOKEN = "BBD37VB98";

/** Return the default host map for `environment`. */
export const endpointsFor = (environment: Environment): ServiceEndpoints =>
  environment === "sandbox" ? SANDBOX_ENDPOINTS : PRODUCTION_ENDPOINTS;

export interface Config extends ServiceEndpoints {
  /** OAuth 2.0 bearer access token (`https://ads.microsoft.com/ads.manage`). */
  readonly accessToken: Redacted.Redacted<string>;
  /** Microsoft Advertising developer token. */
  readonly developerToken: Redacted.Redacted<string>;
  /** Target environment (`"production"` or `"sandbox"`). */
  readonly environment: Environment;
  /** Optional `CustomerId` header for customer/advertiser-scoped operations. */
  readonly customerId?: string;
  /** Optional `CustomerAccountId` header for account-scoped operations. */
  readonly customerAccountId?: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "MicrosoftAdsCredentials",
  ) {}

const hasControlChars = (value: string): boolean => /[\r\n\0]/.test(value);

const checkOptionalId = (
  label: string,
  value: string | undefined,
): string | undefined | ConfigError => {
  if (value === undefined) return undefined;
  if (hasControlChars(value)) {
    return new ConfigError({
      message: `Microsoft Ads ${label} must not contain control characters`,
    });
  }
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
};

/**
 * Validate `config`: fails with `ConfigError` on an empty token, unknown
 * environment, non-origin base URL, or unsafe header value.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const accessToken = Redacted.value(config.accessToken).trim();
  if (accessToken === "" || hasControlChars(accessToken)) {
    return Effect.fail(
      new ConfigError({
        message: "Microsoft Ads accessToken must be a non-empty single-line string",
      }),
    );
  }
  const developerToken = Redacted.value(config.developerToken).trim();
  if (developerToken === "" || hasControlChars(developerToken)) {
    return Effect.fail(
      new ConfigError({
        message: "Microsoft Ads developerToken must be a non-empty single-line string",
      }),
    );
  }
  if (config.environment !== "production" && config.environment !== "sandbox") {
    return Effect.fail(
      new ConfigError({
        message: `Microsoft Ads environment must be "production" or "sandbox", got "${String(config.environment)}"`,
      }),
    );
  }

  const campaignBaseUrl = originFromConfig("Microsoft Ads campaignBaseUrl", config.campaignBaseUrl);
  if (campaignBaseUrl instanceof ConfigError) return Effect.fail(campaignBaseUrl);
  const bulkBaseUrl = originFromConfig("Microsoft Ads bulkBaseUrl", config.bulkBaseUrl);
  if (bulkBaseUrl instanceof ConfigError) return Effect.fail(bulkBaseUrl);
  const reportingBaseUrl = originFromConfig(
    "Microsoft Ads reportingBaseUrl",
    config.reportingBaseUrl,
  );
  if (reportingBaseUrl instanceof ConfigError) return Effect.fail(reportingBaseUrl);
  const adInsightBaseUrl = originFromConfig(
    "Microsoft Ads adInsightBaseUrl",
    config.adInsightBaseUrl,
  );
  if (adInsightBaseUrl instanceof ConfigError) return Effect.fail(adInsightBaseUrl);
  const clientCenterBaseUrl = originFromConfig(
    "Microsoft Ads clientCenterBaseUrl",
    config.clientCenterBaseUrl,
  );
  if (clientCenterBaseUrl instanceof ConfigError) return Effect.fail(clientCenterBaseUrl);

  const customerId = checkOptionalId("customerId", config.customerId);
  if (customerId instanceof ConfigError) return Effect.fail(customerId);
  const customerAccountId = checkOptionalId("customerAccountId", config.customerAccountId);
  if (customerAccountId instanceof ConfigError) return Effect.fail(customerAccountId);

  const normalized: Config = {
    accessToken: Redacted.make(accessToken),
    developerToken: Redacted.make(developerToken),
    environment: config.environment,
    customerId,
    customerAccountId,
    campaignBaseUrl,
    bulkBaseUrl,
    reportingBaseUrl,
    adInsightBaseUrl,
    clientCenterBaseUrl,
  };
  return Effect.succeed(normalized as Checked<Config>);
};

const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.Redacted("MICROSOFT_ADS_ACCESS_TOKEN"),
  developerToken: /*@__PURE__*/ EffectConfig.Redacted("MICROSOFT_ADS_DEVELOPER_TOKEN"),
  environment: /*@__PURE__*/ EffectConfig.String("MICROSOFT_ADS_ENVIRONMENT").pipe(
    /*@__PURE__*/ EffectConfig.withDefault("production"),
  ),
  customerId: /*@__PURE__*/ EffectConfig.String("MICROSOFT_ADS_CUSTOMER_ID").pipe(
    EffectConfig.option,
  ),
  customerAccountId: /*@__PURE__*/ EffectConfig.String("MICROSOFT_ADS_ACCOUNT_ID").pipe(
    EffectConfig.option,
  ),
});

/**
 * Credentials from environment variables:
 *   - `MICROSOFT_ADS_ACCESS_TOKEN` (required)
 *   - `MICROSOFT_ADS_DEVELOPER_TOKEN` (required; `BBD37VB98` for sandbox)
 *   - `MICROSOFT_ADS_CUSTOMER_ID` (optional)
 *   - `MICROSOFT_ADS_ACCOUNT_ID` (optional)
 *   - `MICROSOFT_ADS_ENVIRONMENT` (optional: `"production"` or `"sandbox"`, default `"production"`)
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (e) =>
        new ConfigError({
          message: `MICROSOFT_ADS_ACCESS_TOKEN and MICROSOFT_ADS_DEVELOPER_TOKEN environment variables are required: ${e.message}`,
        }),
    ),
    /*@__PURE__*/ Effect.flatMap(
      ({ accessToken, developerToken, environment, customerId, customerAccountId }) => {
        const env = environment.trim().toLowerCase();
        if (env !== "production" && env !== "sandbox") {
          return Effect.fail(
            new ConfigError({
              message: `MICROSOFT_ADS_ENVIRONMENT must be "production" or "sandbox", got "${environment}"`,
            }),
          );
        }
        return Effect.succeed({
          accessToken,
          developerToken,
          environment: env,
          customerId: customerId._tag === "Some" ? customerId.value : undefined,
          customerAccountId:
            customerAccountId._tag === "Some" ? customerAccountId.value : undefined,
          ...endpointsFor(env),
        } satisfies Config);
      },
    ),
  ),
);

/** Construct a credentials layer from redacted tokens and optional scope/host overrides. */
export const credentials = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly developerToken: Redacted.Redacted<string>;
  readonly environment?: Environment;
  readonly customerId?: string;
  readonly customerAccountId?: string;
  readonly campaignBaseUrl?: string;
  readonly bulkBaseUrl?: string;
  readonly reportingBaseUrl?: string;
  readonly adInsightBaseUrl?: string;
  readonly clientCenterBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> => {
  const environment = config.environment ?? "production";
  const defaults = endpointsFor(environment);
  return layer(
    Effect.succeed({
      accessToken: config.accessToken,
      developerToken: config.developerToken,
      environment,
      customerId: config.customerId,
      customerAccountId: config.customerAccountId,
      campaignBaseUrl: config.campaignBaseUrl ?? defaults.campaignBaseUrl,
      bulkBaseUrl: config.bulkBaseUrl ?? defaults.bulkBaseUrl,
      reportingBaseUrl: config.reportingBaseUrl ?? defaults.reportingBaseUrl,
      adInsightBaseUrl: config.adInsightBaseUrl ?? defaults.adInsightBaseUrl,
      clientCenterBaseUrl: config.clientCenterBaseUrl ?? defaults.clientCenterBaseUrl,
    }),
  );
};

/**
 * Convenience layer targeting the Microsoft Advertising sandbox environment.
 * Defaults `developerToken` to Microsoft's universal sandbox token
 * (`BBD37VB98`) unless overridden.
 */
export const sandbox = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly developerToken?: Redacted.Redacted<string>;
  readonly customerId?: string;
  readonly customerAccountId?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  credentials({
    accessToken: config.accessToken,
    developerToken: config.developerToken ?? Redacted.make(SANDBOX_DEVELOPER_TOKEN),
    environment: "sandbox",
    customerId: config.customerId,
    customerAccountId: config.customerAccountId,
  });

/**
 * Layer that overrides or clears `CustomerId` / `CustomerAccountId` on an
 * existing `Credentials` layer while preserving per-call token resolution
 * (rotating OAuth tokens continue to refresh on every request).
 *
 * Pass a string to set a header, `null` to explicitly clear it, or omit a
 * property to inherit it from the outer credentials. Note that account-scoped
 * operations also carry `AccountId` in their JSON body; keep the header and
 * body account IDs aligned.
 */
export const accountScope = (scope: {
  readonly customerId?: string | null;
  readonly customerAccountId?: string | null;
}): Layer.Layer<Credentials, ConfigError, Credentials> =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const checkedCustomerId =
        scope.customerId === null || scope.customerId === undefined
          ? scope.customerId
          : checkOptionalId("customerId", scope.customerId);
      if (checkedCustomerId instanceof ConfigError) return yield* checkedCustomerId;
      if (
        scope.customerId !== null &&
        scope.customerId !== undefined &&
        checkedCustomerId === undefined
      ) {
        return yield* new ConfigError({
          message: "Microsoft Ads customerId must be non-empty (pass null to clear)",
        });
      }

      const checkedAccountId =
        scope.customerAccountId === null || scope.customerAccountId === undefined
          ? scope.customerAccountId
          : checkOptionalId("customerAccountId", scope.customerAccountId);
      if (checkedAccountId instanceof ConfigError) return yield* checkedAccountId;
      if (
        scope.customerAccountId !== null &&
        scope.customerAccountId !== undefined &&
        checkedAccountId === undefined
      ) {
        return yield* new ConfigError({
          message: "Microsoft Ads customerAccountId must be non-empty (pass null to clear)",
        });
      }

      const outerResolve = yield* Credentials;
      return Effect.map(outerResolve, (current) => {
        const next: Config = {
          ...current,
          customerId:
            checkedCustomerId === undefined
              ? current.customerId
              : checkedCustomerId === null
                ? undefined
                : checkedCustomerId,
          customerAccountId:
            checkedAccountId === undefined
              ? current.customerAccountId
              : checkedAccountId === null
                ? undefined
                : checkedAccountId,
        };
        return next as Checked<Config>;
      });
    }),
  );
