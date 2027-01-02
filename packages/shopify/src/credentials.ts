/**
 * Shopify Admin GraphQL credentials -- hand-written.
 *
 * Every store has its own Admin GraphQL endpoint:
 *   `https://<shop>.myshopify.com/admin/api/2026-10/graphql.json`
 *
 * Authentication uses `X-Shopify-Access-Token: <token>`. All access tokens are
 * kept as `Redacted.Redacted<string>` from construction until the header is
 * written in `graphql-transport.ts`.
 *
 * Configuration is checked once when the layer is built ({@link check}),
 * yielding a {@link Checked} {@link Config} so no call fails with `ConfigError`
 * (`AGENTS.md` rule 18).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenRequestFailed } from "@distilled.cloud/core/oauth";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";

/** The Admin API version the SDK is generated from. */
export const API_VERSION = "2026-10";

const SHOP_DOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.myshopify\.com$/;

export interface Config {
  readonly accessToken: Redacted.Redacted<string>;
  readonly shop?: string | undefined;
  readonly apiBaseUrl: string;
}

export interface CredentialsInput {
  readonly accessToken: Redacted.Redacted<string>;
  /** Shop domain (`example.myshopify.com`) or bare subdomain (`example`). */
  readonly shop?: string | undefined;
  /** Optional origin override (host + optional port, no path; e.g. for local test servers). */
  readonly apiBaseUrl?: string | undefined;
}

/** `example` or `Example.myshopify.com.` -> `example.myshopify.com`, or the `ConfigError` refusing it. */
export const normalizeShopDomain = (raw: string): Effect.Effect<string, ConfigError> => {
  const trimmed = raw.trim().toLowerCase().replace(/\.$/, "");
  if (trimmed.length === 0) {
    return Effect.fail(new ConfigError({ message: "Shopify shop domain cannot be empty" }));
  }
  const domain = trimmed.includes(".") ? trimmed : `${trimmed}.myshopify.com`;
  if (!SHOP_DOMAIN_RE.test(domain)) {
    return Effect.fail(
      new ConfigError({
        message: `Invalid Shopify shop domain "${raw}". Expected "<shop>.myshopify.com" or "<shop>".`,
      }),
    );
  }
  return Effect.succeed(domain);
};

/** Build the Admin GraphQL endpoint URL for a checked {@link Config}. */
export const graphqlUrl = (config: Pick<Config, "apiBaseUrl">): string =>
  `${config.apiBaseUrl}/admin/api/${API_VERSION}/graphql.json`;

/**
 * Validate and normalize credentials into a {@link Checked} {@link Config}.
 * Use this when constructing a custom {@link Credentials} layer.
 */
export const check = (input: CredentialsInput): Effect.Effect<Checked<Config>, ConfigError> =>
  Effect.gen(function* () {
    const token = Redacted.value(input.accessToken).trim();
    if (token.length === 0) {
      return yield* new ConfigError({ message: "Shopify accessToken cannot be empty" });
    }
    const hasShop = input.shop !== undefined && input.shop.trim().length > 0;
    const hasBaseUrl = input.apiBaseUrl !== undefined && input.apiBaseUrl.trim().length > 0;
    if (!hasShop && !hasBaseUrl) {
      return yield* new ConfigError({
        message: "Shopify credentials require either shop or apiBaseUrl.",
      });
    }
    const shop = hasShop ? yield* normalizeShopDomain(input.shop!) : undefined;
    let apiBaseUrl: string;
    if (hasBaseUrl) {
      const origin = originFromConfig("Shopify API base URL", input.apiBaseUrl!.trim());
      if (typeof origin !== "string") return yield* origin;
      apiBaseUrl = origin;
    } else {
      apiBaseUrl = `https://${shop}`;
    }
    return {
      accessToken: Redacted.make(token),
      ...(shop !== undefined ? { shop } : {}),
      apiBaseUrl,
    } as Checked<Config>;
  });

/**
 * What the service resolves: a {@link Config} that passed {@link check}.
 * `ShopifyOAuth.appCredentials` fails with `TokenRequestFailed` when Shopify
 * refuses the token request.
 */
export class Credentials
  extends /*@__PURE__*/ Context.Service<
    Credentials,
    Effect.Effect<Checked<Config>, TokenRequestFailed>
  >()("ShopifyCredentials") {}

const layer = (
  input: Effect.Effect<CredentialsInput, ConfigError>,
): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(input, check), (checked) => Effect.succeed(checked)),
  );

/**
 * Build {@link Credentials} from an explicit redacted access token and shop
 * domain (or `apiBaseUrl`). Validation runs once when the layer is built.
 */
export const CredentialsFromToken = (
  input: CredentialsInput,
): Layer.Layer<Credentials, ConfigError> => layer(Effect.succeed(input));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("SHOPIFY_ACCESS_TOKEN"),
  ),
  shop: /*@__PURE__*/ EffectConfig.option(/*@__PURE__*/ EffectConfig.String("SHOPIFY_SHOP")),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.String("SHOPIFY_API_BASE_URL"),
  ),
});

const MISSING_TOKEN = "SHOPIFY_ACCESS_TOKEN environment variable is required.";

/**
 * Build {@link Credentials} from environment variables:
 *
 * - `SHOPIFY_ACCESS_TOKEN` (required) -- sent as `X-Shopify-Access-Token`.
 * - `SHOPIFY_SHOP` -- `<shop>.myshopify.com` or `<shop>` (required unless
 *   `SHOPIFY_API_BASE_URL` is set).
 * - `SHOPIFY_API_BASE_URL` (optional) -- override the origin URL (no path).
 *
 * Configuration is read and checked once when the layer is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ Effect.gen(function* () {
    const config = yield* envConfig.pipe(
      Effect.mapError(
        (error) =>
          new ConfigError({
            message: `Failed to read Shopify credentials: ${error.message}`,
          }),
      ),
    );

    const accessToken = Option.getOrUndefined(config.accessToken);
    if (accessToken === undefined) {
      return yield* new ConfigError({ message: MISSING_TOKEN });
    }
    return {
      accessToken,
      shop: Option.getOrUndefined(config.shop),
      apiBaseUrl: Option.getOrUndefined(config.apiBaseUrl),
    } satisfies CredentialsInput;
  }),
);
