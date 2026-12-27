#!/usr/bin/env -S node --conditions=bun
/**
 * generate-blood — compile one package's models into its Blood SDK.
 *
 *   pnpm generate:blood neon
 *   pnpm generate:blood            # every package
 *
 * It reads what the Effect SDK is generated from: the package's
 * `generate.ts` options, its converted and patched models, its
 * service errors, and its credentials and protocol (see
 * `packages/dev/src/codegen/blood-client.ts`). The output is `blood/<pkg>/`.
 * A hand-written `client.blood`, one without the AUTO-GENERATED line, is kept.
 */

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import {
  type BloodClient,
  type Login,
  describeErrors,
  emitClient,
  emitOpenClient,
  settingsOf,
  emitServiceEndpoint,
  operationKey,
  operationFacts,
  probeClient,
  readServiceErrors,
  type OperationFacts,
  type ServedEndpoint,
  servedEndpoints,
} from "../packages/dev/src/codegen/blood-client.ts";
import { graphqlErrors, graphqlToSmithy } from "../packages/dev/src/codegen/blood-graphql.ts";
import { emitPartitions } from "../packages/dev/src/codegen/blood-rules.ts";
import { type BloodSdk, bloodSdks } from "../packages/dev/src/codegen/blood-sdks.ts";
import {
  generateApiErrors,
  generateBlood,
  generateGrpc,
  SampleSecret,
  segment,
  str,
  type BloodMatcher,
  type BloodRegions,
  type BloodSample,
  type BloodService,
  type BloodSse,
  type BloodWire,
  type BloodServiceError,
  type Omission,
} from "../packages/dev/src/codegen/blood.ts";
import { captureGeneratorOptions } from "../packages/dev/src/codegen/cli.ts";
import { collectModels } from "../packages/dev/src/codegen/models.ts";
import { inheritServiceErrors } from "../packages/dev/src/codegen/operations.ts";
import { splitByStability } from "../packages/dev/src/codegen/stability.ts";

const repo = path.resolve(import.meta.dirname, "..");

/** AWS's endpoint rules, run by the compiler its TypeScript SDK is generated with. */
const awsRules = async (): Promise<(ruleSet: any) => BloodRegions> => {
  const { compileRuleSet } = await import("../packages/aws/scripts/compile-rules.ts");
  const { partitionsData } = await import("../packages/s3/src/rules-engine/aws-functions.ts");
  const regions = [...new Set(partitionsData.partitions.flatMap((p) => Object.keys(p.regions)))];
  return (ruleSet) => {
    const resolve = compileRuleSet(ruleSet);
    return Object.assign(
      (region: string) => {
        const found = resolve({ Region: region });
        return found.type === "endpoint" ? found.endpoint : undefined;
      },
      { regions },
    );
  };
};
const GENERATED = "// AUTO-GENERATED";

/**
 * What a provider's `protocol.ts` reads from a failure in code, where the
 * other providers state it as a matcher.
 */
const bodyCodes = (at: string, codes: readonly (string | number)[], rank = 3): BloodMatcher[] =>
  codes.map((code) => ({ body: { [at]: code }, rank }));
const codes = (...all: number[]): BloodMatcher[] => all.map((code) => ({ code, rank: 3 }));
/** A failure whose body has text at `at`, which outranks its status. */
const says = (at: string): BloodMatcher[] => [{ body: { [at]: { matches: "." } }, rank: 2 }];
const tiktok = (...codes: string[]): BloodMatcher[] => bodyCodes("/error/code", codes);

/** The SDKs that try an operation's own errors before the codes any operation can return. */
const OWN_FIRST = new Set(["azure", "cloudflare", "slack", "stripe", "wechat"]);

/** Where a body must have text for its status to mean anything: other failures are unknown. */
const ENVELOPE_AT: Record<string, string> = { stripe: "/error/type" };

const EXTRA_MATCHERS: Record<string, Record<string, BloodMatcher[]>> = {
  anthropic: { ServiceUnavailable: [{ status: 529 }] },
  cloudflare: {
    TooManyRequests: [
      ...codes(971),
      { status: 429, rank: 2 },
      {
        message: {
          matches: "(?i)\\b(rate ?limit(ed|ing)?|throttl(ed|ing) your request)\\b",
        },
        rank: 2,
      },
    ],
    Unauthorized: codes(6003, 9103, 9106, 9109, 10000),
    Forbidden: codes(10001),
    InvalidRoute: codes(7003),
    GatewayTimeout: [{ code: 1000, message: { matches: "(?i)\\btimeout\\b" }, rank: 5 }],
    InternalServerError: [
      { code: 1000, message: { matches: "(?i)internal (server )?error" }, rank: 4 },
    ],
    Unknown: codes(1000),
  },
  "fly-io": {
    SpritesNotEnabled: [
      { message: { matches: "(?i)sprites not enabled" }, rank: 3 },
      { body: { "/code": { matches: "(?i)sprites not enabled" } }, rank: 3 },
    ],
  },
  github: {
    TooManyRequests: [403, 429].flatMap((status): BloodMatcher[] => [
      { status, headers: { "retry-after": { matches: "." } }, rank: 3 },
      { status, headers: { "x-ratelimit-remaining": "0" }, rank: 3 },
      { status, message: { matches: "(?i)rate limit" }, rank: 3 },
    ]),
  },
  notion: { ServiceUnavailable: [{ status: 529 }] },
  rivet: { EngineNotReady: [{ status: 404, lacks: "x-rivet-ray-id", rank: 3 }] },
  slack: {
    Unauthorized: bodyCodes("/error", [
      "not_authed",
      "invalid_auth",
      "account_inactive",
      "token_revoked",
      "token_expired",
    ]),
    InternalServerError: bodyCodes("/error", ["internal_error", "fatal_error"]),
    ServiceUnavailable: bodyCodes("/error", ["service_unavailable"]),
    GatewayTimeout: bodyCodes("/error", ["request_timeout"]),
    SlackRateLimited: [
      ...bodyCodes("/error", ["rate_limited", "ratelimited"]),
      { status: 429, rank: 3 },
    ],
    SlackError: says("/error"),
  },
  stripe: {
    CardError: bodyCodes("/error/type", ["card_error"]),
    IdempotencyError: bodyCodes("/error/type", ["idempotency_error"]),
    InvalidRequestError: bodyCodes("/error/type", ["invalid_request_error"]),
    ApiError: bodyCodes("/error/type", ["api_error"]),
    PaymentError: [{ status: 402 }],
    ExternalDependencyFailed: [{ status: 424 }],
  },
  supabase: {
    FreeProjectLimitReached: [{ message: { includes: "active free projects" }, rank: 3 }],
    NotFound: [{ status: 406 }],
  },
  technitium: {
    Forbidden: [{ body: { "/status": "error", "/errorMessage": "Access was denied." }, rank: 4 }],
    TechnitiumError: bodyCodes("/status", ["error"]),
    Unauthorized: bodyCodes("/status", ["invalid-token"]),
    TwoFactorAuthRequired: bodyCodes("/status", ["2fa-required"]),
    InternalServerError: [{ status: 501 }, { status: 505 }],
  },
  tiktok: {
    TooManyRequests: tiktok("rate_limit_exceeded"),
    InternalServerError: [...tiktok("internal_error"), ...bodyCodes("/error", ["server_error"])],
    ServiceUnavailable: bodyCodes("/error", ["temporarily_unavailable"]),
    BadRequest: tiktok("invalid_param", "invalid_params"),
    AccessTokenInvalid: tiktok("access_token_invalid"),
    ScopeNotAuthorized: tiktok("scope_not_authorized"),
    ScopePermissionMissed: tiktok("scope_permission_missed"),
    ClientNotAuthorized: tiktok("client_not_authorized"),
    UnauditedClientCanOnlyPostToPrivateAccounts: tiktok(
      "unaudited_client_can_only_post_to_private_accounts",
    ),
    UrlOwnershipUnverified: tiktok("url_ownership_unverified"),
    PrivacyLevelOptionMismatch: tiktok("privacy_level_option_mismatch"),
    SpamRiskTooManyPosts: tiktok("spam_risk_too_many_posts"),
    SpamRiskTooManyPendingShare: tiktok("spam_risk_too_many_pending_share"),
    SpamRiskUserBannedFromPosting: tiktok("spam_risk_user_banned_from_posting"),
    ReachedActiveUserCap: tiktok("reached_active_user_cap"),
    AppVersionCheckFailed: tiktok("app_version_check_failed"),
    InvalidPublishId: tiktok("invalid_publish_id"),
    TokenNotAuthorizedForSpecifiedPublishId: tiktok(
      "token_not_authorized_for_specified_publish_id",
    ),
    PublishNotCancellable: tiktok("publish_not_cancellable"),
    InvalidFileUpload: tiktok("invalid_file_upload"),
    FileFormatCheckFailed: tiktok("file_format_check_failed"),
    PictureSizeCheckFailed: tiktok("picture_size_check_failed"),
    VideoPullFailed: tiktok("video_pull_failed"),
    PhotoPullFailed: tiktok("photo_pull_failed"),
    TiktokApiError: says("/error/code"),
    TiktokOAuthError: says("/error"),
  },
  "tiktok-business": {
    TooManyRequests: bodyCodes("/code", [40016, 40100, 40132, 40133]),
    Unauthorized: bodyCodes("/code", [40102, 40104, 40105]),
    InternalServerError: bodyCodes("/code", [50000, 50002, 51305]),
    ServiceUnavailable: bodyCodes("/code", [60001]),
    TiktokBusinessError: [{ status: 200 }],
  },
  viber: {
    Unauthorized: bodyCodes("/status", [2]),
    TooManyRequests: bodyCodes("/status", [12]),
    ViberError: [{ status: 200 }],
  },
  "x-ads": {
    TooManyRequests: [
      { status: 429, rank: 6 },
      ...bodyCodes("/errors/0/code", [
        "TOO_MANY_REQUESTS",
        "RATE_LIMIT_EXCEEDED",
        "TWEET_RATE_LIMIT_EXCEEDED",
      ]).map((m) => ({ ...m, rank: 6 })),
    ],
    ServiceUnavailable: [
      { status: 503, rank: 5 },
      ...bodyCodes("/errors/0/code", ["SERVICE_UNAVAILABLE", "OVER_CAPACITY"]).map((m) => ({
        ...m,
        rank: 5,
      })),
    ],
    InternalServerError: [
      { status: 500, rank: 4 },
      ...bodyCodes("/errors/0/code", ["INTERNAL_ERROR"]).map((m) => ({ ...m, rank: 4 })),
    ],
  },
  wechat: {
    ServiceUnavailable: bodyCodes("/errcode", [-1]),
    Unauthorized: bodyCodes("/errcode", [40001, 40014, 41001, 42001]),
    Forbidden: bodyCodes("/errcode", [48001, 48004, 40164, 61004]),
    TooManyRequests: bodyCodes("/errcode", [45011]),
    WeChatError: [{ status: 200 }],
  },
};

/**
 * Facts of a client that differ by operation in the Effect SDK, or that only
 * the right answer shows, so one probe can't tell them.
 */
/** A refresh token of an Atlassian app, whose calls go through the gateway. */
function atlassian(prefix: string): Login {
  return {
    token: `${prefix}_ACCESS_TOKEN`,
    derive: {
      [`${prefix}_BASE_URL`]: [
        `${prefix}_CLOUD_ID`,
        `https://api.atlassian.com/ex/${prefix.toLowerCase()}/{${prefix}_CLOUD_ID}`,
      ],
    },
    grants: [
      {
        name: "RefreshToken",
        doc: "An OAuth 2.0 app's refresh token, which changes with each use.",
        vars: [`${prefix}_CLIENT_ID`, `${prefix}_CLIENT_SECRET`, `${prefix}_REFRESH_TOKEN`],
        step: "The Atlassian refresh token exchange",
        url: "https://auth.atlassian.com/oauth/token",
        rotates: true,
        json: {
          grant_type: "refresh_token",
          client_id: `{${prefix}_CLIENT_ID}`,
          client_secret: `{${prefix}_CLIENT_SECRET}`,
          refresh_token: "{refresh}",
        },
      },
    ],
  };
}

/** A message in several parts: `distilled.Words.Listed`. */
const listed = (place: string, ...lists: string[]): string =>
  `words: .Listed { place: ${place}, between: "; ", lists: [${lists.map((l) => `distilled.Listed { ${l} }`).join(", ")}] }`;

const CLIENT_FACTS: Record<string, Partial<BloodClient>> = {
  // `channelAccessTokenEndpoint` of the Effect SDK.
  line: {
    homes: {
      "services/channel_access_token.ts": {
        field: "channel_access_token_base_url",
        doc: "Where channel access tokens are issued, `https://api.line.me` by default: `api_base_url` doesn't change it.",
        usual: "https://api.line.me",
      },
    },
  },
  // Every Cloudflare v4 response wraps its result.
  cloudflare: {
    // An OAuth login is renewed.
    fallible: true,
    resultAt: "/result",
    // Valid tokens flake under load, and say so in these words.
    more: 'transient_when: "(?i)authentication error|unable to authenticate request|^internal error",\n        whole_message: true, errors_at: "/errors", error_at: "/error"',
    messageAt: ["/errors/0/message", "/error/message", "/message"],
  },
  microsoft: {
    settings: [
      {
        env: "AZURE_AUTHORITY_HOST",
        doc: "where tokens are issued, `https://login.microsoftonline.com` by default",
      },
    ],
  },
  "mongodb-atlas": {
    settings: [{ env: "MONGODB_ATLAS_API_BASE_URL", doc: "the API's address", base: true }],
  },
  questrade: {
    settings: [
      {
        env: "QUESTRADE_LOGIN_URL",
        doc: "where a refresh token is redeemed, `https://login.questrade.com` by default",
      },
    ],
  },
  verified: {
    settings: [
      {
        env: "VERIFIED_NAMESPACE",
        doc: "the company or user that calls act in, such as `/companies/<id>`",
        header: "x-namespace",
      },
      {
        env: "VERIFIED_WITHOUT_IP_LOCK",
        doc: "`1` for a token that works from any address",
      },
    ],
  },
  "daytona-v2": {
    settings: [
      { env: "DAYTONA_REGION", doc: "the region that creates and searches of sandboxes go to" },
    ],
  },
  // A session is signed in to.
  "surrealdb-cloud": { fallible: true },
  // Its workload token is a file that is read again for each call.
  namespacelabs: { fallible: true },
  scaleway: {
    more: listed(
      ".Within",
      `at: "/details", name: "/argument_name", text: ["/help_message", "/reason"]`,
    ),
    settings: [
      {
        env: "SCW_DEFAULT_REGION",
        doc: "the region of a call that names none",
        label: { member: "region", usual: "fr-par" },
      },
      {
        env: "SCW_DEFAULT_ZONE",
        doc: "the zone of a call that names none",
        label: { member: "zone", usual: "fr-par-1" },
      },
      { env: "SCW_DEFAULT_ORGANIZATION_ID", doc: "the organization, for callers that need its id" },
      { env: "SCW_DEFAULT_PROJECT_ID", doc: "the project, for callers that need its id" },
    ],
  },
  github: { more: 'reset_header: "x-ratelimit-reset",\n        throttled_wait_ms: .Some(60_000)' },
  mailchimp: { more: "words: .Problem" },
  confluence: {
    messageAt: ["/message", "/error_description"],
    more: listed(".Before", `at: "/errors", name: "/title", text: ["/detail"], bare_name: true`),
  },
  entire: {
    messageAt: ["/detail", "/error", "/title"],
    more: listed('.After { usual: "" }', `at: "/errors", name: "/location", text: ["/message"]`),
  },
  gitlab: {
    more: listed(
      ".Instead",
      `at: "/message", kept_as: .Names, after: " ", apart: true, unnamed: "base"`,
    ),
  },
  jira: {
    messageAt: ["/message"],
    more: listed(".Before", `at: "/errorMessages"`, `at: "/errors", entries: true`),
  },
  mux: { more: listed(".Instead", `at: "/error/messages"`) },
  polar: {
    more: listed(".Instead", `at: "/detail", kept_as: .List, name: "/loc", text: ["/msg"]`),
  },
  proxmox: {
    more: listed(
      '.After { usual: "Parameter verification failed." }',
      `at: "/errors", kept_as: .Names, entries: true`,
    ).replace('"; "', '"\\n"'),
  },
  shotstack: {
    more: listed(
      ".Instead",
      `at: "/errors", kept_as: .List, text: ["/detail", "/message", "/title"]`,
    ),
  },
  slack: {
    messageAt: ["/response_metadata/messages/0", "/errors/0", "/error"],
    codeAt: ["/error"],
  },
  stripe: { messageAt: ["/error/message"], more: "hide_text: true" },
  technitium: {
    more: "hide_text: true",
    messageAt: ["/errorMessage"],
    resultAt: "/response",
    failsWhen: '.Unless { at: "/status", ok: ["ok"] }',
  },
  telegram: { more: 'wait_at: "/parameters/retry_after"' },
  tiktok: {
    messageAt: ["/error/message"],
    more: `only_with: [("/error_description", "/error")],
        ${listed(
          '.Otherwise { last: ["/error_description", "/error"] }',
          `at: "/error", name: "/code", bare_name: true, text: [], before: "TikTok API error: "`,
        )}`,
    failsWhen: '.Not { at: "/error/code", ok: ["ok", ""] }',
  },
  "tiktok-business": { failsWhen: '.Not { at: "/code", ok: ["0", "20001"] }' },
  viber: {
    messageAt: ["/status_message", "/message", "/error"],
    more: 'only_with: [("/status_message", "/status")]',
    failsWhen: '.Not { at: "/status", ok: ["0"] }',
  },
  wechat: {
    messageAt: ["/errmsg", ""],
    codeAt: ["/errcode"],
    failsWhen: '.Not { at: "/errcode", ok: ["0"] }',
    ownToken: true,
  },
  zerossl: {
    messageAt: ["/error/info", "/error/type"],
    more: "hide_text: true",
    failsWhen: '.Any([.Is { at: "/success", is: "false" }, .Is { at: "/success", is: "0" }])',
  },
};

/** The SDKs that trade a credential for the token they send. */
const LOGINS: Record<string, Login> = {
  anthropic: {
    token: "ANTHROPIC_AUTH_TOKEN",
    grants: [
      {
        name: "Federated",
        doc: "A workload's identity token, which a federation rule trusts.",
        vars: [
          "ANTHROPIC_FEDERATION_RULE_ID",
          "ANTHROPIC_ORGANIZATION_ID",
          "ANTHROPIC_SERVICE_ACCOUNT_ID?",
          "ANTHROPIC_WORKSPACE_ID?",
        ],
        step: "The Anthropic federation token exchange",
        url: "{base}/v1/oauth/token",
        headers: {
          "anthropic-beta": "oauth-2025-04-20,oidc-federation-2026-04-01",
          "anthropic-version": "2023-06-01",
        },
        json: {
          grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
          assertion: "{subject}",
          federation_rule_id: "{ANTHROPIC_FEDERATION_RULE_ID}",
          organization_id: "{ANTHROPIC_ORGANIZATION_ID}",
          service_account_id: "{ANTHROPIC_SERVICE_ACCOUNT_ID}",
          workspace_id: "{ANTHROPIC_WORKSPACE_ID}",
        },
      },
    ],
  },
  auth0: {
    token: "AUTH0_MANAGEMENT_TOKEN",
    grants: [
      {
        name: "ClientCredentials",
        doc: "A machine-to-machine application.",
        vars: ["AUTH0_CLIENT_ID", "AUTH0_CLIENT_SECRET", "AUTH0_AUDIENCE?"],
        step: "The Auth0 client-credentials exchange",
        url: "https://{AUTH0_DOMAIN}/oauth/token",
        form: {
          grant_type: "client_credentials",
          client_id: "{AUTH0_CLIENT_ID}",
          client_secret: "{AUTH0_CLIENT_SECRET}",
          audience: "https://{AUTH0_DOMAIN}/api/v2/",
        },
      },
    ],
  },
  confluence: atlassian("CONFLUENCE"),
  jira: atlassian("JIRA"),
  dropbox: {
    token: "DROPBOX_ACCESS_TOKEN",
    grants: [
      {
        name: "RefreshToken",
        doc: "An app's refresh token.",
        vars: ["DROPBOX_APP_KEY", "DROPBOX_REFRESH_TOKEN", "DROPBOX_APP_SECRET?"],
        step: "The Dropbox access token request",
        url: "{base}/oauth2/token",
        earlyMs: 300_000,
        form: {
          grant_type: "refresh_token",
          refresh_token: "{DROPBOX_REFRESH_TOKEN}",
          client_id: "{DROPBOX_APP_KEY}",
          client_secret: "{DROPBOX_APP_SECRET}",
        },
      },
    ],
  },
  github: {
    token: "GITHUB_TOKEN",
    grants: [
      {
        name: "AppInstallation",
        doc: "An installation of a GitHub App, by the App's private key.",
        vars: ["GITHUB_APP_ID", "GITHUB_APP_PRIVATE_KEY", "GITHUB_APP_INSTALLATION_ID"],
        step: "Asking for the App's installation token",
        url: "",
        request:
          "installation_request(config.base(), app_id, app_private_key, app_installation_id)?",
        tokenAt: "/token",
      },
      {
        name: "App",
        doc: "A GitHub App itself, for the endpoints about Apps.",
        vars: ["GITHUB_APP_ID", "GITHUB_APP_PRIVATE_KEY"],
        step: "",
        url: "",
        mint: "app_token(app_id, app_private_key)?",
      },
    ],
  },
  limrun: {
    token: "LIM_API_KEY",
    grants: [
      {
        name: "Workload",
        doc: "A workload's identity token, by the binding that trusts it.",
        vars: ["LIMRUN_BINDING_ID"],
        step: "The Limrun token exchange",
        url: "https://sts.limrun.com/v1/access_tokens",
        form: {
          grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
          subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
          subject_token: "{subject}",
          audience: "{LIMRUN_BINDING_ID}",
        },
      },
    ],
  },
  microsoft: {
    token: "MICROSOFT_GRAPH_BEARER_TOKEN",
    grants: [
      {
        name: "ClientSecret",
        doc: "An application's client secret.",
        vars: ["AZURE_TENANT_ID", "AZURE_CLIENT_ID", "AZURE_CLIENT_SECRET"],
        step: "The Microsoft Entra ID token request",
        url: "{AZURE_AUTHORITY_HOST|https://login.microsoftonline.com}/{AZURE_TENANT_ID}/oauth2/v2.0/token",
        earlyMs: 300_000,
        form: {
          grant_type: "client_credentials",
          client_id: "{AZURE_CLIENT_ID}",
          client_secret: "{AZURE_CLIENT_SECRET}",
          scope: "https://graph.microsoft.com/.default",
        },
      },
    ],
  },
  "daytona-v2": {
    token: "DAYTONA_API_KEY",
    grants: [
      {
        name: "Jwt",
        doc: "A signed-in user's token, for one project.",
        vars: ["DAYTONA_JWT_TOKEN", "DAYTONA_PROJECT_ID"],
        step: "The Daytona token exchange",
        url: "{base}/auth/token",
        earlyMs: 30_000,
        headers: { authorization: "Bearer {DAYTONA_JWT_TOKEN}", "x-daytona-source": "distilled" },
        json: {
          grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
          subject_token: "{DAYTONA_JWT_TOKEN}",
          subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
          project_id: "{DAYTONA_PROJECT_ID}",
          audience: "daytona:api",
        },
      },
    ],
  },
  "mongodb-atlas": {
    token: "MONGODB_ATLAS_ACCESS_TOKEN",
    grants: [
      {
        name: "ServiceAccount",
        doc: "A service account.",
        vars: ["MONGODB_ATLAS_CLIENT_ID", "MONGODB_ATLAS_CLIENT_SECRET"],
        step: "The MongoDB Atlas token exchange",
        url: "{base}/api/oauth/token",
        headers: { authorization: "{basic:MONGODB_ATLAS_CLIENT_ID:MONGODB_ATLAS_CLIENT_SECRET}" },
        form: { grant_type: "client_credentials" },
      },
    ],
  },
  questrade: {
    token: "QUESTRADE_ACCESS_TOKEN",
    grants: [
      {
        name: "RefreshToken",
        doc: "A refresh token, each of which works once.",
        vars: ["QUESTRADE_REFRESH_TOKEN"],
        step: "The Questrade refresh token redemption",
        url: "{QUESTRADE_LOGIN_URL|https://login.questrade.com}/oauth2/token",
        form: { grant_type: "refresh_token", refresh_token: "{refresh}" },
        rotates: true,
        lifetimeMs: 1_800_000,
        also: { QUESTRADE_API_SERVER: "/api_server" },
        alsoOn: "questrade.com",
      },
    ],
  },
  "starburst-galaxy": {
    token: "STARBURST_GALAXY_ACCESS_TOKEN",
    grants: [
      {
        name: "ClientCredentials",
        doc: "A client ID and its secret.",
        vars: ["STARBURST_GALAXY_CLIENT_ID", "STARBURST_GALAXY_CLIENT_SECRET"],
        step: "The Starburst Galaxy token request",
        url: "{base}/oauth/v2/token",
        headers: {
          authorization: "{basic:STARBURST_GALAXY_CLIENT_ID:STARBURST_GALAXY_CLIENT_SECRET}",
        },
        form: { grant_type: "client_credentials" },
      },
    ],
  },
  tailscale: {
    token: "TAILSCALE_API_KEY",
    grants: [
      {
        name: "OauthClient",
        doc: "An OAuth client.",
        vars: [
          "TAILSCALE_OAUTH_CLIENT_ID",
          "TAILSCALE_OAUTH_CLIENT_SECRET",
          "TAILSCALE_OAUTH_SCOPE?",
          "TAILSCALE_TAILNET?",
        ],
        step: "The Tailscale OAuth token exchange",
        url: "{base}/oauth/token",
        form: {
          grant_type: "client_credentials",
          client_id: "{TAILSCALE_OAUTH_CLIENT_ID}",
          client_secret: "{TAILSCALE_OAUTH_CLIENT_SECRET}",
          scope: "{TAILSCALE_OAUTH_SCOPE}",
          tailnet: "{TAILSCALE_TAILNET}",
        },
      },
      {
        name: "Workload",
        doc: "A workload's identity token, by the OAuth client that trusts it.",
        vars: ["TAILSCALE_WORKLOAD_CLIENT_ID"],
        step: "The Tailscale workload identity token exchange",
        url: "{base}/oauth/token-exchange",
        form: { client_id: "{TAILSCALE_WORKLOAD_CLIENT_ID}", jwt: "{subject}" },
      },
    ],
  },
  tiktok: {
    token: "TIKTOK_ACCESS_TOKEN",
    grants: [
      {
        name: "RefreshToken",
        doc: "A user's refresh token.",
        vars: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", "TIKTOK_REFRESH_TOKEN"],
        step: "The TikTok OAuth token request",
        url: "{base}/v2/oauth/token/",
        earlyMs: 300_000,
        rotates: true,
        form: {
          client_key: "{TIKTOK_CLIENT_KEY}",
          client_secret: "{TIKTOK_CLIENT_SECRET}",
          grant_type: "refresh_token",
          refresh_token: "{refresh}",
        },
      },
      {
        name: "ClientCredentials",
        doc: "The app itself.",
        vars: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"],
        step: "The TikTok OAuth token request",
        url: "{base}/v2/oauth/token/",
        earlyMs: 300_000,
        form: {
          client_key: "{TIKTOK_CLIENT_KEY}",
          client_secret: "{TIKTOK_CLIENT_SECRET}",
          grant_type: "client_credentials",
        },
      },
    ],
  },
  verified: {
    token: "VERIFIED_TOKEN",
    grants: [
      {
        name: "Password",
        doc: "A user's email address and password.",
        vars: ["VERIFIED_EMAIL", "VERIFIED_PASSWORD"],
        step: "The Verified login",
        url: "",
        request: "login_request(config, email, password)",
        tokenAt: "/token",
        lifetimeMs: 604_800_000,
        earlyMs: 86_400_000,
      },
    ],
  },
  wechat: {
    token: "WECHAT_ACCESS_TOKEN",
    grants: [
      {
        name: "AppSecret",
        doc: "An official account's AppID and AppSecret.",
        vars: ["WECHAT_APP_ID", "WECHAT_APP_SECRET"],
        step: "The WeChat access token request",
        url: "{base}/cgi-bin/stable_token",
        earlyMs: 300_000,
        json: {
          grant_type: "client_credential",
          appid: "{WECHAT_APP_ID}",
          secret: "{WECHAT_APP_SECRET}",
        },
      },
    ],
  },
  "yandex-cloud": {
    token: "YC_IAM_TOKEN",
    grants: [
      {
        name: "OauthToken",
        doc: "A Yandex account's OAuth token.",
        vars: ["YC_OAUTH_TOKEN"],
        step: "The Yandex Cloud IAM token exchange",
        url: "https://iam.api.cloud.yandex.net/iam/v1/tokens",
        json: { yandexPassportOauthToken: "{YC_OAUTH_TOKEN}" },
        tokenAt: "/iamToken",
        earlyMs: 300_000,
      },
      {
        name: "ServiceAccountKey",
        doc: "A service account's authorized key, the JSON file as it is.",
        vars: ["YC_SERVICE_ACCOUNT_KEY"],
        step: "The Yandex Cloud IAM token exchange",
        url: "",
        request: "key_request(service_account_key)?",
        tokenAt: "/iamToken",
        earlyMs: 300_000,
      },
    ],
  },
};

/** SDKs with an HTTP binding of their own in place of core's, or none. */
const OWN_HTTP = new Set([
  "aws",
  "boxd",
  "hashnode",
  "linear",
  "modal",
  "railway",
  "tencentcloud",
  "yandex-cloud",
]);

/** What a provider's `protocol.ts` does to values before core encodes them. */
const WIRE: Record<string, BloodWire> = {
  meta: { jsonQuery: true },
  "meta-threads": { jsonQuery: true },
  proxmox: { digits: true },
  slack: { flat: true },
  stripe: { brackets: true },
  "tiktok-business": { jsonQuery: true },
};

/** The protocols that set `emptyJsonBody`. */
const EMPTY_JSON_BODY = new Set([
  "AmlProtocol",
  "EnvdProtocol",
  "EsignProtocol",
  "NamespaceLabsProtocol",
  "ViberProtocol",
]);

/** Coinbase's classes by `errorType`: tables in its `errors.ts`. */
const coinbaseMatchers = async (src: string): Promise<Record<string, BloodMatcher[]>> => {
  const { ERROR_TYPE_MAP, STANDARD_ERROR_TYPE_MAP } = await import(path.join(src, "errors.ts"));
  const out: Record<string, BloodMatcher[]> = {};
  for (const [type, cls] of Object.entries<{ name: string }>({
    ...ERROR_TYPE_MAP,
    ...STANDARD_ERROR_TYPE_MAP,
  }))
    out[cls.name] = [...(out[cls.name] ?? []), { body: { "/errorType": type }, rank: 5 }];
  out.PaymentRequired = [...(out.PaymentRequired ?? []), { status: 402 }];
  return out;
};

/** Azure's classes by error code, and by what a message says: tables in its `errors.ts`. */
const azureMatchers = async (src: string): Promise<Record<string, BloodMatcher[]>> => {
  const { AZURE_ERROR_CODE_MAP, AZURE_ERROR_MESSAGE_MATCHERS } = await import(
    path.join(src, "errors.ts")
  );
  const out: Record<string, BloodMatcher[]> = {};
  const add = (cls: { name: string }, m: BloodMatcher): void => {
    out[cls.name] = [...(out[cls.name] ?? []), m];
  };
  for (const [order, m] of AZURE_ERROR_MESSAGE_MATCHERS.entries())
    add(m.error, {
      ...(m.code === undefined ? {} : { codeIs: m.code }),
      message: { includes: m.includes },
      rank: 9,
      order,
    });
  for (const [code, cls] of Object.entries<{ name: string }>(AZURE_ERROR_CODE_MAP)) {
    add(cls, { codeIs: code, rank: 8 });
    add(cls, { detail: code, rank: 7 });
  }
  return out;
};

const isGenerated = (file: string): boolean => readFileSync(file, "utf8").startsWith(GENERATED);

/** The compiler builds no file over 16 MiB. */
const FILE_LIMIT = 8_000_000;

/** A generated file as files of the same namespace, each under the limit. */
const parts = (text: string): string[] => {
  if (text.length <= FILE_LIMIT) return [text];
  const head = text.slice(0, text.indexOf("\n\n") + 2);
  const out: string[] = [];
  let at = head.length;
  while (at < text.length) {
    let end = text.length;
    if (end - at > FILE_LIMIT) {
      // Between two definitions: a blank line, then something at the margin.
      end = at + FILE_LIMIT;
      do end = text.lastIndexOf("\n}\n\n", end - 1);
      while (end > at && /^[\s})]/.test(text.slice(end + 4, end + 5)));
      if (end <= at) throw new Error("Error: a definition is larger than a file can be");
      end += 4;
    }
    out.push(head + text.slice(at, end));
    at = end;
  }
  return out;
};

/** Delete the generated files under `dir`, and the directories that leaves empty. */
const clean = (dir: string): void => {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const at = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      clean(at);
      if (readdirSync(at).length === 0) rmSync(at, { recursive: true });
    } else if (entry.name.endsWith(".blood") && isGenerated(at)) rmSync(at);
  }
};

/** Where a GraphQL package posts, when not to `/graphql`. */
const GRAPHQL_PATHS: Record<string, string> = { railway: "/graphql/v2", hashnode: "/" };

interface Service {
  readonly resource: string;
  readonly unstable: boolean;
  readonly model: any;
  /** Types no operation has: the payloads of webhooks. */
  readonly roots?: readonly string[];
}

/** With this set, sample calls of each package are written here for `scripts/compare-blood.ts`. */
// oxlint-disable-next-line node/no-process-env -- one script tells the other
const SAMPLES = process.env.BLOOD_SAMPLES;
/** Whether those calls leave out all they can. */
// oxlint-disable-next-line node/no-process-env -- set by scripts/compare-blood.ts for this process
const LEAST = process.env.BLOOD_SAMPLES_LEAST === "1";

/** Read a package's patched models into `services`, and return its service errors. */
const loadServices = async (
  { name: pkg, root, script, src }: BloodSdk,
  services: Service[],
): Promise<{
  serviceErrors: BloodServiceError[];
  memberName: ((name: string) => string) | undefined;
}> => {
  const options = await captureGeneratorOptions(() => import(script));
  const smithyDir = path.resolve(root, options.smithyDir ?? ".generated-specs");
  const models = new Map<string, string>();
  for (const [file, text] of await collectModels(() => options.convert({ resource: "" }))) {
    if (path.dirname(file) === smithyDir && !options.excludeModel?.(path.basename(file))) {
      models.set(path.basename(file), text);
    }
  }
  const manual = options.manualSpecsDir ? path.resolve(root, options.manualSpecsDir) : undefined;
  if (manual && existsSync(manual)) {
    for (const file of readdirSync(manual).filter((f) => f.endsWith(".json"))) {
      models.set(file, readFileSync(path.join(manual, file), "utf8"));
    }
  }

  const extra =
    pkg === "azure"
      ? await azureMatchers(src)
      : pkg === "coinbase"
        ? await coinbaseMatchers(src)
        : EXTRA_MATCHERS[pkg];
  const serviceErrors = (
    await readServiceErrors(
      src,
      Object.keys(extra ?? {}).filter((e) => e !== "Unknown"),
    )
  ).map((e) =>
    // Tencent's class is the part of the code before its first dot.
    pkg === "rivet" && e.name === "EngineNotReady"
      ? {
          ...e,
          matchers: extra?.[e.name] ?? e.matchers,
          says: "The Rivet engine did not answer: its endpoint returned a 404 without x-rivet-ray-id (${message})",
        }
      : pkg === "tencentcloud" && e.matchers.every((m) => m.status === undefined)
        ? {
            ...e,
            matchers: [{ body: { "/Response/Error/Code": { matches: `^${e.name}(\\.|$)` } } }],
          }
        : // AWS knows an error by its code, which is the class's name.
          pkg === "aws" && e.matchers.length === 0
          ? { ...e, matchers: [{ codeName: e.name }] }
          : {
              ...e,
              matchers: [...e.matchers, ...(extra?.[e.name] ?? [])].map((m) =>
                ENVELOPE_AT[pkg] &&
                m.status !== undefined &&
                Object.keys(m).every((k) => k === "status" || k === "order")
                  ? { ...m, body: { [ENVELOPE_AT[pkg]]: { matches: "." } } }
                  : m,
              ),
            },
  );
  for (const [file, text] of [...models].sort(([a], [b]) => a.localeCompare(b))) {
    models.delete(file);
    const model = JSON.parse(text);
    const resource = options.resourceName?.({ model, file }) ?? file.replace(/\.json$/, "");
    options.transformModel?.(model, resource);
    const halves = splitByStability(model);
    for (const unstable of [false, true]) {
      const half = unstable ? halves.unstable : halves.stable;
      if (!half) continue;
      inheritServiceErrors(half.shapes ?? {});
      const shapes = Object.values<any>(half.shapes ?? {});
      const calls = shapes.some((s) => s?.type === "operation");
      const roots =
        unstable || (pkg === "aws" && calls)
          ? []
          : [...(options.spec(half).extraRoots?.([], half.shapes) ?? [])].filter(
              (id) => half.shapes[id],
            );
      if (pkg === "resend" && !calls && roots.length) {
        // Its payloads tell themselves apart by their `type`.
        const event = `${roots[0].split("#")[0]}#WebhookEvent`;
        half.shapes[event] = {
          type: "union",
          members: Object.fromEntries(roots.map((id) => [id.split("#")[1], { target: id }])),
          traits: { "smithy.api#documentation": "Every event a webhook delivers, by its `type`." },
        };
        roots.push(event);
      }
      if (calls || roots.length) services.push({ resource, unstable, model: half, roots });
    }
  }
  return {
    serviceErrors,
    memberName: services.length ? options.spec(services[0].model).memberName : undefined,
  };
};

const generate = async (sdk: BloodSdk): Promise<void> => {
  const { name: pkg, src } = sdk;
  const out = path.join(repo, "blood", pkg);
  const name = segment(pkg);
  const services: Service[] = [];
  let serviceErrors: BloodServiceError[];
  let memberName: ((name: string) => string) | undefined;
  if (sdk.graphql) {
    // These packages write a query builder of their own, not Smithy operations.
    const [text] = (await collectModels(() => import(sdk.script))).values();
    const graphql = JSON.parse(text);
    serviceErrors = graphqlErrors(graphql);
    services.push({
      resource: pkg,
      unstable: false,
      model: graphqlToSmithy(graphql, GRAPHQL_PATHS[pkg] ?? "/graphql"),
    });
  } else {
    ({ serviceErrors, memberName } = await loadServices(sdk, services));
  }
  // A package of one service has no namespace per service.
  const calling = services.filter(
    (s) =>
      s.model.shapes && Object.values<any>(s.model.shapes).some((x) => x?.type === "operation"),
  );
  const single = new Set(calling.map((s) => s.resource)).size === 1;

  mkdirSync(out, { recursive: true });
  clean(out);
  const write = (file: string, whole: string): void => {
    const [text, ...more] = parts(whole);
    for (const [i, part] of more.entries()) write(file.replace(".blood", `_${i + 2}.blood`), part);
    const at = path.join(out, file);
    mkdirSync(path.dirname(at), { recursive: true });
    writeFileSync(at, text);
  };
  write(
    "api.blood",
    generateApiErrors(
      name,
      serviceErrors,
      EXTRA_MATCHERS[pkg]?.Unknown,
      existsSync(path.join(src, "errors.ts"))
        ? /^export class (Unknown\w+Error)\b/m.exec(
            readFileSync(path.join(src, "errors.ts"), "utf8"),
          )?.[1]
        : undefined,
    ),
  );
  const manualClient = existsSync(path.join(out, "client.blood"));
  let clientNote = "hand-written";
  let unread: readonly string[] = [];
  let foreign: ReadonlyMap<string, string> = new Map();
  let client: BloodClient | undefined;
  let anonymous: ReadonlySet<string> = new Set();
  let env: Record<string, string> = {};
  const samples: Array<BloodSample & { module: string }> = [];
  // A client that does more with a call than core does has a `send` of its own.
  const ownClient = path.join(out, "client.blood");
  const sends =
    existsSync(ownClient) &&
    /^pub fn send<T>\(op: distilled\.Operation/m.test(readFileSync(ownClient, "utf8"));
  const awsRegions = pkg === "aws" ? await awsRules() : undefined;
  if (!manualClient) {
    try {
      const servers = new Set<string>();
      // A model that names its services' hosts says all there is to say of them.
      const own = services.some(({ model }) =>
        [model.metadata, ...Object.values<any>(model.shapes).map((s) => s?.traits)].some((t) =>
          Object.keys(t ?? {}).some((k) => /(^|#)(baseUrl|server)$/.test(k)),
        ),
      );
      for (const { model } of services) {
        for (const shape of Object.values<any>(model.shapes)) {
          const server = shape?.traits?.["smithy.api#http"]?.server;
          if (typeof server === "string") servers.add(server);
        }
      }
      client = {
        ...(await probeClient(sdk, servers, !own)),
        ...CLIENT_FACTS[pkg],
        login: LOGINS[pkg],
      };
      ({ foreign, anonymous } = client);
      const { apart, seen } = client;
      const open = services.some(({ model }) =>
        Object.values<any>(model.shapes ?? {}).some(
          (s) => s?.type === "operation" && s.traits?.["smithy.api#auth"]?.length === 0,
        ),
      );
      client = {
        ...client,
        publicCalls:
          open ||
          anonymous.size > 0 ||
          (seen.headers.size > 0 && [...apart.values()].some((a) => a.headers.size === 0)),
      };
      env = Object.fromEntries(client.env);
      write("client.blood", emitClient(pkg, name, client));
      clientNote = "generated";
      unread = client.unread;
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e);
      write("client.blood", emitOpenClient(name, why));
      clientNote = `open: ${why}`;
    }
  }
  // What the package's hand-written files say of the operations its client does not send.
  const served: ServedEndpoint[] = readdirSync(out)
    .filter((f) => f.endsWith(".blood") && !f.endsWith("_tests.blood"))
    .filter((f) => !isGenerated(path.join(out, f)))
    .flatMap((f) => servedEndpoints(readFileSync(path.join(out, f), "utf8"), name));
  const facts = OWN_HTTP.has(pkg) ? new Map<string, OperationFacts>() : await operationFacts(sdk);
  if (served.length && OWN_HTTP.has(pkg)) throw new Error(`Error: ${pkg} can't say what it serves`);
  for (const s of served)
    for (const p of s.protocols)
      if (![...facts.values()].some((f) => f.protocol === p))
        throw new Error(`Error: ${s.fn} serves ${p}, which no operation of ${pkg} is sent with`);
  // `makeSse({ ... })` in the package's traits: how all its streams are framed.
  const framing = existsSync(path.join(src, "traits.ts"))
    ? /makeSse\((\{[\s\S]*?\})?\)/.exec(readFileSync(path.join(src, "traits.ts"), "utf8"))
    : null;
  const sse: BloodSse | undefined = framing
    ? // The package's own source: an object literal.
      (JSON.parse(
        (framing[1] ?? "{}").replace(/(\w+):/g, '"$1":').replace(/,(\s*[}\]])/g, "$1"),
      ) as BloodSse)
    : undefined;
  const words = new Set(
    readdirSync(out, { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith(".blood") && !f.includes(path.sep))
      .flatMap((f) =>
        [...readFileSync(path.join(out, f), "utf8").matchAll(/^pub const (\w*WORDS):/gm)].map(
          (m) => m[1],
        ),
      ),
  );
  const ownFails =
    /pub fn endpoint\(\)[^{]*(?:needs \{[^}]*\})?\s*fails \{([^}]*)\}/.exec(
      readFileSync(path.join(out, "client.blood"), "utf8"),
    )?.[1] ?? "";
  if (pkg === "aws") {
    const { partitions } = JSON.parse(
      readFileSync(path.join(repo, "packages/s3/src/rules-engine/partitions.json"), "utf8"),
    );
    write(
      "partitions.blood",
      `${GENERATED} by pnpm generate:blood. Do not edit.\nnamespace aws.rules\n\n${emitPartitions(partitions, str).join("\n")}\n`,
    );
  }
  if (pkg === "google") {
    const { REGIONAL_ENDPOINTS } = await import(path.join(src, "regional-endpoints.ts"));
    const arms = Object.entries<{ template: string; locations: string[] }[]>(
      REGIONAL_ENDPOINTS,
    ).map(
      ([base, hosts]) =>
        `        ${str(base.replace(/\/$/, ""))} => [${hosts.map((h) => `(${str(h.template)}, [${h.locations.map(str).join(", ")}])`).join(", ")}]`,
    );
    write(
      "regions.blood",
      `${GENERATED} by pnpm generate:blood. Do not edit.\nnamespace google\n\n/// The regional hosts of the service at \`base\`, the preferred first, each with its locations.\npriv fn regional_hosts(base: str) -> Vec<(str, Vec<str>)> {\n    match base {\n${arms.join("\n")}\n        _ => []\n    }\n}\n`,
    );
  }
  const descriptors = path.join(src, "descriptors.ts");
  const grpc = existsSync(descriptors)
    ? generateGrpc(name, (await import(descriptors)).descriptors)
    : undefined;
  if (grpc) write("schema.blood", grpc.schema);
  const omitted: Array<Omission & { service: string }> = [];
  let emitted = 0;
  for (const { resource, unstable, model, roots } of services) {
    const file = `${unstable ? "unstable-services" : sdk.services}/${resource}.ts`;
    for (const [id, shape] of Object.entries<any>(model.shapes)) {
      const http = shape?.type === "operation" && shape.traits?.["smithy.api#http"];
      const fact = facts.get(`${file} ${operationKey(id.split("#").at(-1)!)}`);
      if (http) Object.assign(http, fact?.http);
      // Errors the operation's service lists and the package's main one does not.
      const others = describeErrors(fact?.serviceErrors ?? []).filter(
        (e) => !serviceErrors.some((s) => s.name === e.name) && e.matchers.length > 0,
      );
      for (const e of others) {
        const own = `com.distilled.service#${e.name}`;
        if ((shape.errors ?? []).some((x: any) => x.target.endsWith(`#${e.name}`))) continue;
        model.shapes[own] ??= {
          type: "structure",
          members: {},
          traits: {
            "smithy.api#error": "client",
            "distilled#errorMatchers": e.matchers,
            "distilled.errors#categories": e.categories,
          },
        };
        shape.errors = [...(shape.errors ?? []), { target: own }];
      }
    }
    const at = [
      ...(single && calling.some((s) => s.resource === resource) ? [] : [segment(resource)]),
      ...(unstable ? ["unstable"] : []),
    ];
    const module = file;
    const apart = client?.apart.get(module);
    const namespace = [name, ...at].join(".");
    const service: BloodService = generateBlood(model, {
      blocked:
        foreign.get(module) ??
        (apart && at.length === 0 ? "its host or headers differ from the client's" : undefined),
      ...(client && apart && at.length > 0
        ? { endpoint: emitServiceEndpoint(pkg, name, namespace, client, apart, module) }
        : {}),
      blockedOperation: (operation) =>
        client?.foreignOperations.get(`${module} ${operationKey(operation)}`),
      sse,
      wire: WIRE[pkg],
      ownFirst: OWN_FIRST.has(pkg),
      endpointOf: (operation, uri, server) => {
        const protocol = facts.get(`${module} ${operationKey(operation)}`)?.protocol;
        return served.find(
          (s) =>
            protocol !== undefined &&
            s.protocols.includes(protocol) &&
            (s.server === undefined || s.server === server) &&
            (s.under.length === 0 ||
              s.under.some((u) => uri === u || uri.startsWith(`${u}/`) || uri.startsWith(`${u}?`))),
        );
      },
      endpointFails: (pkg === "aws" ? "distilled.CredentialsError" : ownFails)
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean)
        .map((f) => (f.includes(".") ? f : `${name}.${f}`)),
      anonymous: anonymous.has(module),
      ...(grpc ? { grpc } : {}),
      root: name,
      namespace,
      system: `${pkg}-api`,
      serviceErrors,
      labelDefaults: Object.fromEntries(
        (CLIENT_FACTS[pkg]?.settings ?? []).flatMap(({ label }) =>
          label ? [[label.member, `${name}.usual_${label.member}()`]] : [],
        ),
      ),
      ...(pkg === "daytona-v2"
        ? {
            headerDefaults: {
              "x-daytona-region": { fn: `${name}.usual_region`, from: "region_id" },
            },
          }
        : {}),
      words,
      signsIn: pkg === "google" || (client?.login !== undefined && client.publicCalls === true),
      ...(pkg === "wechat" ? { tokenMember: "access_token" } : {}),
      emptyJsonBody: (operation) =>
        EMPTY_JSON_BODY.has(facts.get(`${module} ${operationKey(operation)}`)?.protocol ?? ""),
      wholeBody: (operation) =>
        facts.get(`${module} ${operationKey(operation)}`)?.protocol ===
        "ClickHouseCloudPaginatedProtocol",
      roots: roots ?? [],
      send: sends ? `${name}.send` : undefined,
      strategyOf: (operation) => facts.get(`${module} ${operationKey(operation)}`)?.strategy,
      lastItemCursor: pkg === "resend" || pkg === "stripe",
      ...(awsRegions ? { awsRegions } : {}),
      ...(SAMPLES
        ? { samples: { memberName: memberName ?? ((n: string) => n), least: LEAST } }
        : {}),
    });
    const dir = at.join("/");
    if (service.emitted > 0 || roots?.length) {
      for (const kind of ["types", "errors", "operations"] as const) {
        if (service[kind].split("\n").length > 4)
          write(path.join(dir, `${kind}.blood`), service[kind]);
      }
      if (service.endpoint !== undefined) write(path.join(dir, "endpoint.blood"), service.endpoint);
    }
    for (const s of service.samples) samples.push({ ...s, module });
    emitted += service.emitted;
    omitted.push(...service.omitted.map((o) => ({ ...o, service: at.join(".") || name })));
  }
  if (!existsSync(path.join(out, "package.blood"))) {
    write(
      "package.blood",
      `/// The ${pkg} SDK, generated by \`pnpm generate:blood ${pkg}\`.
Package {
    name: "${name}"
    version: "0.1.0"
    deps: [
        Dep { name: "distilled", caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler] }
        Dep { name: "http", source: .Blood, caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler] }
${
  grpc
    ? `        Dep { name: "distilled.grpc", caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler] }
        Dep { name: "proto", source: .Blood, caps: [] }
`
    : ""
}    ]
}
`,
    );
  }
  if (SAMPLES) {
    writeFileSync(
      path.join(SAMPLES, `${pkg}.json`),
      JSON.stringify(
        { name, env, ways: signIns(client), settings: client ? settingsOf(client) : [], samples },
        (_, v) => (v instanceof SampleSecret ? { $secret: v.value } : v),
      ),
    );
  }
  const omissions = path.join(out, "OMITTED.md");
  if (omitted.length) {
    const lines = omitted.map(
      (o) => `| ${o.service} | ${o.operation} | ${o.part} | ${o.reason.replaceAll("|", "\\|")} |`,
    );
    writeFileSync(
      omissions,
      `# What the ${pkg} SDK leaves out\n\nBlood can't express these yet, or the generator doesn't. Written by \`pnpm generate:blood ${pkg}\`.\n\n| Service | Operation | Part | Why |\n| --- | --- | --- | --- |\n${lines.sort().join("\n")}\n`,
    );
  } else rmSync(omissions, { force: true });
  console.log(
    JSON.stringify({
      pkg,
      services: services.length,
      emitted,
      operations: omitted.filter((o) => o.part === "operation").length,
      pages: omitted.filter((o) => o.part === "pages").length,
      client: clientNote,
      ...(unread.length ? { unread } : {}),
    }),
  );
};

/** Made-up environments for a client's other sign-ins, for `scripts/compare-blood.ts`. */
const signIns = (client: BloodClient | undefined): Record<string, string>[] => {
  if (!client) return [];
  const rest = Object.fromEntries(
    [...client.env].filter(([k]) => !client.login || k !== client.login.token),
  );
  return [
    ...client.ways.map((w) => Object.fromEntries(w.env)),
    ...(client.login?.grants ?? []).flatMap((g) => {
      const needed = g.vars.filter((v) => !v.endsWith("?"));
      if (/\{subject\}|_app|app_|key_request/.test(JSON.stringify(g))) return [];
      const derived = Object.fromEntries(
        Object.values(client.login?.derive ?? {}).map(([from]) => [from, "abc-123"]),
      );
      const kept = Object.entries(rest).filter(
        ([k]) => !(k in (client.login?.derive ?? {})) && !(k in (g.also ?? {})),
      );
      return [
        {
          ...Object.fromEntries(kept),
          ...derived,
          ...Object.fromEntries(needed.map((v) => [v, v.toLowerCase().replaceAll("_", "-")])),
        },
      ];
    }),
  ];
};

const args = process.argv.slice(2);
if (args.length === 1) {
  const log = console.log;
  console.log = (...a: unknown[]) =>
    typeof a[0] === "string" && a[0].startsWith("{") ? log(...a) : undefined;
  const sdk = bloodSdks(repo).find((s) => s.name === args[0]);
  if (sdk === undefined) throw new Error(`Error: no SDK is named ${args[0]}`);
  await generate(sdk);
  // A probed SDK can leave a timer running.
  process.exit(0);
}
const all = args.length ? args : bloodSdks(repo).map((s) => s.name);
const failed: string[] = [];
for (const pkg of all) {
  const run = spawnSync(
    process.execPath,
    ["--conditions=bun", "--max-old-space-size=12000", import.meta.filename, pkg],
    { encoding: "utf8", maxBuffer: 1 << 28 },
  );
  if (run.status === 0) process.stdout.write(run.stdout);
  else {
    failed.push(pkg);
    const why =
      run.stderr.split("\n").find((l) => /Error|error/.test(l)) ?? run.stderr.slice(0, 200);
    console.log(JSON.stringify({ pkg, failed: why.slice(0, 300) }));
  }
}
if (failed.length) {
  console.error(`${failed.length} package(s) failed: ${failed.join(", ")}`);
  process.exit(1);
}
