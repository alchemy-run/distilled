#!/usr/bin/env -S node --conditions=bun
/**
 * compare-blood — check that a Blood SDK sends what its Effect twin sends.
 *
 *   node --conditions=bun scripts/compare-blood.ts neon stripe
 *   node --conditions=bun scripts/compare-blood.ts aws/s3/sqs    # those services
 *   node --conditions=bun scripts/compare-blood.ts neon --responses
 *
 * It makes up a call of each kind of operation a package has, runs it in both
 * SDKs over a client that answers from memory, and compares the method, URL,
 * headers and body. Nothing goes over the network. It needs `blood` on the PATH.
 *
 *   --least       leaves out all the input that is optional
 *   --responses   answers both with the same failures, and compares the errors they become
 *   --bodies      answers with a body of the output type, and writes back what was read from it
 *   --pages       walks the same pages
 *   --sign-ins    signs in each way the provider takes
 *   --settings    sets each environment variable that can be left out
 *   --spans       compares the telemetry
 *   --logs        looks for secrets in what debug logs show
 *   --limit=N, --only=Op,Op   which operations it calls
 *   --samples=dir generates a package once, for several modes
 */

import { spawnSync } from "node:child_process";
import * as crypto from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import * as path from "node:path";
import * as Cause from "effect/Cause";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import * as Tracer from "effect/Tracer";
import { errorWords, layerOf } from "../packages/dev/src/codegen/blood-client.ts";
import { type BloodSdk, bloodSdks } from "../packages/dev/src/codegen/blood-sdks.ts";
import { segment, str } from "../packages/dev/src/codegen/blood.ts";

const repo = path.resolve(import.meta.dirname, "..");
/** Calls compared per package: one of a dozen services, then one of each signature. */
const LIMIT = Number(/--limit=(\d+)/.exec(process.argv.join(" "))?.[1] ?? 24);

/** A throwaway Ed25519 key, in the two forms providers hand one out. */
function ed25519(): { secret: string; pem: string } {
  const seed = Buffer.alloc(32, 7);
  const key = crypto.createPrivateKey({
    key: Buffer.concat([Buffer.from("302e020100300506032b657004220420", "hex"), seed]),
    format: "der",
    type: "pkcs8",
  });
  const x = Buffer.from(key.export({ format: "jwk" }).x!, "base64url");
  return {
    secret: Buffer.concat([seed, x]).toString("base64"),
    pem: key.export({ format: "pem", type: "pkcs8" }) as string,
  };
}

/** The credentials of an SDK that keeps them elsewhere, or has several. */
const LAYERS: Record<
  string,
  (src: string, env: Record<string, string>) => Promise<Layer.Layer<any, any, any>>
> = {
  celld: async (src, env) => (await import(path.join(src, "endpoint.ts"))).of(env.CELLD_URL),
  expo: async (src) => (await import(path.join(src, "push-credentials.ts"))).PushCredentialsFromEnv,
  onepassword: async (src) => {
    const c = await load(src);
    return Layer.mergeAll(
      c.ConnectCredentialsFromEnv,
      c.EventsCredentialsFromEnv,
      c.PartnershipCredentialsFromEnv,
      c.OAuthCredentialsFromEnv,
      c.UsersCredentialsFromEnv,
    );
  },
};

/** A throwaway RSA key as a JWK. Its signatures, unlike those of P-256, are the same each time. */
const rsaJwk = (): string =>
  JSON.stringify(
    crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ format: "jwk" }),
  );

/** The environment of a package whose Blood client is written by hand. */
const ENV: Record<string, Record<string, string>> = {
  iceberg: {
    ICEBERG_CATALOG_URI: "https://catalog.example.com/",
    ICEBERG_TOKEN: "ice",
    ICEBERG_PREFIX: "/wh one/é%2f/",
  },
  acme: {
    ACME_ACCOUNT_KEY: rsaJwk(),
    ACME_DIRECTORY_URL: "https://ca.example.com/directory",
    ACME_ACCOUNT_URL: "https://ca.example.com/acct/1",
    ACME_EAB_KID: "eab-1",
    ACME_EAB_HMAC_KEY: "c2VjcmV0LXNlY3JldA",
  },
  azure: { AZURE_BEARER_TOKEN: "tok_test", AZURE_SUBSCRIPTION_ID: "sub_test" },
  boxd: { BOXD_API_KEY: "bxd_test" },
  bluesky: { BLUESKY_IDENTIFIER: "me.example.com", BLUESKY_APP_PASSWORD: "pw" },
  celld: { CELLD_URL: "https://celld.example.com" },
  coinbase: { CDP_API_KEY_ID: "key-1", CDP_API_KEY_SECRET: ed25519().secret },
  expo: { EXPO_TOKEN: "expo_test" },
  "expo-graphql": { EXPO_TOKEN: "expo_test" },
  "fly-io-graphql": { FLY_API_TOKEN: "fly_test" },
  "github-graphql": { GITHUB_TOKEN: "ghp_test" },
  hashnode: { HASHNODE_API_KEY: "hn_test" },
  linear: { LINEAR_API_KEY: "lin_test" },
  railway: { RAILWAY_API_TOKEN: "rw_test" },
  kalshi: { KALSHI_API_KEY_ID: "key-1", KALSHI_PRIVATE_KEY: ed25519().pem },
  modal: { MODAL_TOKEN_ID: "ak-1", MODAL_TOKEN_SECRET: "as-1" },
  onepassword: {
    OP_CONNECT_TOKEN: "connect",
    OP_EVENTS_API_TOKEN: "events",
    OP_PARTNERSHIP_API_TOKEN: "partner",
    OP_USERS_API_CLIENT_ID: "client",
    OP_USERS_API_CLIENT_SECRET: "secret",
  },
  opensearch: {
    OPENSEARCH_URL: "https://search.example.com",
    OPENSEARCH_AWS_SERVICE: "aoss",
    AWS_REGION: "eu-west-1",
    AWS_ACCESS_KEY_ID: "AKIDEXAMPLE",
    AWS_SECRET_ACCESS_KEY: "s",
  },
  polymarket: {
    POLY_ADDRESS: "0x1",
    CLOB_API_KEY: "clob",
    CLOB_SECRET: "c2VjcmV0LXNlY3JldA==",
    CLOB_PASS_PHRASE: "pass",
    RELAYER_API_KEY: "relayer",
    RELAYER_API_KEY_ADDRESS: "0x2",
    POLYMARKET_PROXY: "0x3",
    POLYMARKET_SECRET: "perps",
  },
  "x-ads": {
    X_ADS_CONSUMER_KEY: "ck",
    X_ADS_CONSUMER_SECRET: "cs",
    X_ADS_ACCESS_TOKEN: "at",
    X_ADS_ACCESS_TOKEN_SECRET: "ats",
  },
  google: { GOOGLE_ACCESS_TOKEN: "ya29.test" },
  linear: { LINEAR_API_KEY: "lin_test" },
  resend: { RESEND_API_KEY: "re_test" },
  aws: { AWS_ACCESS_KEY_ID: "AKIDEXAMPLE", AWS_SECRET_ACCESS_KEY: "s", AWS_REGION: "eu-west-1" },
  stackit: { STACKIT_SERVICE_ACCOUNT_TOKEN: "sa_test" },
  tencentcloud: {
    TENCENTCLOUD_SECRET_ID: "id",
    TENCENTCLOUD_SECRET_KEY: "key",
    TENCENTCLOUD_REGION: "ap-guangzhou",
  },
};

/**
 * What else a package's calls need: a second client's layer, in both
 * languages, given the package's `src`.
 */
const EXTRA: Record<
  string,
  {
    readonly blood: readonly string[];
    readonly effect: (src: string) => Promise<Layer.Layer<any, any, any>>;
  }
> = {
  // The file a workload identity would read its token from.
  azure: { blood: ["std.sys.Fs.Empty"], effect: async () => Layer.empty as any },
  onepassword: {
    blood: [
      "onepassword.Connect.Of(onepassword.TokenConfig.connect_from_env()?)",
      "onepassword.Events.Of(onepassword.TokenConfig.events_from_env()?)",
      "onepassword.Partnership.Of(onepassword.TokenConfig.partnership_from_env()?)",
      "onepassword.OAuth.Of(onepassword.OAuthConfig.from_env()?)",
      "onepassword.Users.Client(onepassword.OAuthConfig.from_env()?)",
    ],
    effect: async () => Layer.empty as any,
  },
  mailchimp: {
    blood: [
      'mailchimp.TransactionalCredentials.Of(mailchimp.TransactionalConfig { api_key: distilled.Secret.new("md_test") })',
    ],
    effect: async (src) =>
      (await load(src)).fromTransactionalApiKey({ apiKey: Redacted.make("md_test") }),
  },
  clerk: {
    blood: [
      'clerk.PlatformCredentials.Of(clerk.PlatformConfig { api_key: distilled.Secret.new("ak_test") })',
    ],
    effect: async (src) =>
      (await load(src)).platformFromApiKey({ apiKey: Redacted.make("ak_test") }),
  },
  "fly-io": {
    blood: [
      'fly_io.SpritesCredentials.Of(fly_io.SpritesConfig { token: distilled.Secret.new("sp") })',
    ],
    effect: async (src) => (await load(src)).spritesCredentials({ token: Redacted.make("sp") }),
  },
  convex: {
    blood: [
      'convex.Deployment.Of(convex.DeploymentConfig { url: "https://otter.convex.cloud", token: .Some(distilled.Secret.new("dep")) })',
    ],
    // One service holds either: a deployment's calls read it in place of the account's.
    effect: async () => Layer.empty as any,
  },
  digitalocean: {
    blood: [
      'digitalocean.FunctionsCredentials.Of(digitalocean.FunctionsConfig { api_host: "https://faas.example.com", user: "u", secret: distilled.Secret.new("p") })',
    ],
    effect: async (src) =>
      (await load(src)).fromFunctionsKey({
        apiHost: "https://faas.example.com",
        user: "u",
        secret: Redacted.make("p"),
      }),
  },
  e2b: {
    blood: [
      'e2b.SandboxConnection.Of(e2b.SandboxConfig { sandbox_id: "sbx1", access_token: .Some(distilled.Secret.new("envd")) })',
      'e2b.VolumeConnection.Of(e2b.VolumeConfig { token: distilled.Secret.new("vol") })',
    ],
    effect: async (src) => {
      const c = await load(src);
      return Layer.mergeAll(
        c.sandboxConnection({ sandboxId: "sbx1", accessToken: Redacted.make("envd") }),
        c.volumeConnection({ token: Redacted.make("vol") }),
      );
    },
  },
  agent37: {
    blood: ['agent37.Instance.Of("inst1")'],
    effect: async (src) => (await load(src)).agentInstance("inst1"),
  },
  limrun: {
    blood: [
      'limrun.InstanceConnection.Of(limrun.InstanceConfig { api_url: "https://mac.example.com", token: distilled.Secret.new("t") })',
      "limrun.TokenService.Standard",
    ],
    effect: async (src) => {
      const c = await load(src);
      return Layer.mergeAll(
        c.instanceConnection({ apiUrl: "https://mac.example.com", token: Redacted.make("t") }),
        c.tokenService(),
      );
    },
  },
  bunny: {
    blood: [
      'bunny.StorageCredentials.Of(bunny.StorageConfig { password: distilled.Secret.new("pw") })',
    ],
    effect: async (src) => (await load(src)).storageCredentials({ password: Redacted.make("pw") }),
  },
  unifi: {
    blood: ['unifi.Console.Of(unifi.ConsoleLocation.Remote { console_id: "ab:1" })'],
    effect: async () => Layer.empty as any,
  },
  s2: {
    blood: ['s2.Basin.Of(s2.BasinConfig { basin: "logs" })'],
    effect: async () => Layer.empty as any,
  },
  "daytona-v2": {
    blood: ['daytona_v2.Sandbox.Of(daytona_v2.SandboxConfig { sandbox_id: "sbx1" })'],
    effect: async () => Layer.empty as any,
  },
  daytona: {
    blood: ['daytona.Sandbox.Of(daytona.SandboxConfig { sandbox_id: "sbx1" })'],
    effect: async () => Layer.empty as any,
  },
};
const load = (src: string): Promise<Record<string, any>> =>
  import(path.join(src, "credentials.ts"));

/** Variables that only the Effect SDK reads. */
const EFFECT_ENV: Record<string, Record<string, string>> = {
  s2: { S2_BASIN: "logs" },
  unifi: { UNIFI_CONSOLE_ID: "ab:1" },
  daytona: { DAYTONA_SANDBOX_ID: "sbx1" },
  "daytona-v2": { DAYTONA_SANDBOX_ID: "sbx1" },
};

interface Sent {
  readonly method: string;
  readonly url: string;
  readonly headers: Record<string, string>;
  readonly body: string;
}
interface Sample {
  readonly module: string;
  readonly operation: string;
  readonly call: string;
  readonly input: unknown;
  readonly signature: string;
  readonly fails: boolean;
  readonly output?: unknown;
  readonly pages?: string;
  readonly errors: readonly string[];
  readonly streams: boolean;
}

/** A canned response, to see what each SDK makes of it. */
interface Reply {
  readonly status: number;
  readonly headers?: Record<string, string>;
  readonly body: string;
}
const json = (status: number, body: unknown, headers?: Record<string, string>): Reply => ({
  status,
  body: JSON.stringify(body),
  ...(headers ? { headers } : {}),
});
const REPLIES: readonly Reply[] = [
  ...[
    400, 401, 402, 403, 404, 405, 406, 408, 409, 410, 412, 413, 415, 418, 421, 422, 423, 424, 429,
    451, 500, 501, 502, 503, 504, 505, 529,
  ].map((status) => json(status, {})),
  ...[400, 404, 500].flatMap((status) => [
    { status, body: "" },
    { status, body: "<html><body>bad gateway</body></html>" },
    { status, body: "plain words" },
    json(status, { message: "m1", code: "c1" }),
    json(status, { error: { message: "m2", code: "c2", type: "t2" } }),
    json(status, { error: "e3", error_description: "d3" }),
    json(status, { errors: [{ message: "m4", code: "c4" }] }),
    json(status, { detail: "d5", title: "t5" }),
    json(status, { message: "m6", code: 42 }),
  ]),
  // Failures of several parts.
  ...[
    { errors: { name: "bad", size: "big" } },
    { errors: { name: ["bad", "worse"] }, message: "m7" },
    { message: { name: ["bad", "worse"] } },
    { message: ["one", "two"] },
    { errors: ["one", "two"] },
    { errors: [{ message: "one" }, { message: "two" }] },
    { errors: [{ field: "name", message: "bad" }], message: "m8", title: "t8", detail: "d8" },
    { detail: [{ loc: ["body", "name"], msg: "bad", type: "missing" }] },
    { error: { message: "m9", details: [{ field: "name", message: "bad" }] } },
    { errorMessages: ["one", "two"], errors: { name: "bad" } },
    { errors: [{ title: "one", detail: "first" }, { title: "two" }], message: "m10" },
    { error: { messages: ["one", "two"], message: "m11", type: "t11" } },
    { error: { message: "m12", details: "d12", code: "c12" } },
    { message: "m13", details: [{ argument_name: "size", help_message: "too big" }] },
    { detail: "d14", errors: [{ location: "body.name", message: "bad" }] },
  ].map((body) => json(400, body)),
  json(429, { message: "slow down" }, { "retry-after": "3" }),
  json(403, { message: "API rate limit exceeded" }, { "x-ratelimit-remaining": "0" }),
];
/** The failures of a gRPC server: every status, and what a proxy in front of it can say. */
const GRPC_REPLIES: readonly Reply[] = [
  ...Array.from({ length: 16 }, (_, i) => ({
    status: 200,
    body: "",
    headers: {
      "content-type": "application/grpc",
      "grpc-status": String(i + 1),
      "grpc-message": "not%20now",
    },
  })),
  ...[400, 401, 403, 404, 429, 500, 502, 503, 504].map((status) => ({ status, body: "" })),
];
/** What a provider answers in its own way, such as a failure under a 200. */
const OWN_REPLIES: Record<string, readonly Reply[]> = {
  slack: [
    "invalid_auth",
    "token_expired",
    "internal_error",
    "service_unavailable",
    "request_timeout",
    "ratelimited",
    "channel_not_found",
  ].map((error) => json(200, { ok: false, error })),
  aws: [
    ["ThrottlingException", 400],
    ["AccessDeniedException", 403],
    ["AccessDenied", 403],
    ["ResourceNotFoundException", 404],
    ["Odd", 400],
  ].flatMap(([code, status]) => [
    json(Number(status), { __type: `com.amazonaws.x#${code}`, message: "m" }),
    json(Number(status), { message: "m" }, { "x-amzn-errortype": `${code}:http://x` }),
    {
      status: Number(status),
      body: `<ErrorResponse><Error><Type>Sender</Type><Code>${code}</Code><Message>m</Message></Error><RequestId>r</RequestId></ErrorResponse>`,
      headers: { "content-type": "text/xml" },
    },
    {
      status: Number(status),
      body: `<Error><Code>${code}</Code><Message>m</Message></Error>`,
      headers: { "content-type": "application/xml" },
    },
  ]),
  stripe: ["card_error", "idempotency_error", "invalid_request_error", "api_error", "odd"].flatMap(
    (type) =>
      [400, 402, 409, 424, 500].map((status) => json(status, { error: { type, message: "m" } })),
  ),
  tiktok: [
    ["rate_limit_exceeded", 429],
    ["internal_error", 500],
    ["invalid_params", 400],
    ["access_token_invalid", 401],
    ["scope_not_authorized", 401],
    ["reached_active_user_cap", 403],
    ["odd_code", 400],
    ["odd_code", 200],
    ["ok", 200],
  ].map(([code, status]) => json(Number(status), { error: { code, message: "m", log_id: "l" } })),
  "tiktok-business": [0, 20001, 40016, 40100, 40102, 40105, 50000, 51305, 60001, 40002].map(
    (code) => json(200, { code, message: "m", data: {} }),
  ),
  wechat: [0, -1, 40001, 48001, 45011, 40003].map((errcode) =>
    json(200, { errcode, errmsg: "said" }),
  ),
  viber: [0, 1, 2, 12].map((status) => json(200, { status, status_message: "said" })),
  supabase: [json(400, { message: "2 active free projects" })],
  technitium: [
    json(200, { status: "ok", response: {} }),
    json(200, { status: "error", errorMessage: "Access was denied." }),
    json(200, { status: "error", errorMessage: "No such zone" }),
    json(200, { status: "invalid-token", errorMessage: "bad" }),
    json(200, { status: "2fa-required", errorMessage: "2fa" }),
  ],
  telegram: [
    json(429, { ok: false, error_code: 429, description: "slow", parameters: { retry_after: 3 } }),
  ],
  coinbase: [
    "already_exists",
    "policy_violation",
    "not_found",
    "rate_limit_exceeded",
    "odd",
  ].flatMap((errorType) => [400, 409, 500].map((s) => json(s, { errorType, errorMessage: "m" }))),
  "x-ads": ["RATE_LIMIT_EXCEEDED", "OVER_CAPACITY", "INTERNAL_ERROR", "ODD"].flatMap((code) =>
    [400, 403, 503].map((s) => json(s, { errors: [{ code, message: "m" }] })),
  ),
  zerossl: [json(200, { success: false, error: { code: 101, type: "invalid_access_key" } })],
  bunny: [json(200, { error: { success: false, message: "m", errorKey: "k" } })],
  motherduck: [
    json(200, { jsonrpc: "2.0", id: 1, error: { code: -32602, message: "bad" } }),
    json(200, { result: { isError: true, content: [{ type: "text", text: "no" }] } }),
    json(200, {
      result: { isError: true, structuredContent: { errorType: "X", error: "why" } },
    }),
    json(200, { result: { structuredContent: { success: true } } }),
  ],
  rivet: [
    json(404, { group: "actor", code: "not_found", message: "m" }, { "x-rivet-ray-id": "r" }),
    json(404, {}, { "x-rivet-ray-id": "r" }),
  ],
  cloudflare: [
    ...[971, 6003, 9109, 10000, 10001, 7003, 1000].map((code) =>
      json(400, { success: false, errors: [{ code, message: "m" }], result: null }),
    ),
    json(200, { success: false, errors: [{ code: 7777, message: "m" }], result: null }),
  ],
  proxmox: [json(400, { message: "Parameter verification failed.\n", errors: { vmid: "bad\n" } })],
  tencentcloud: [
    "AuthFailure.X",
    "RequestLimitExceeded",
    "InternalError",
    "ResourceNotFound.Y",
    "Odd",
  ].map((Code) => json(200, { Response: { Error: { Code, Message: "m" }, RequestId: "r" } })),
};

/** What came of a call: the error's name and message, or `ok`. */
type End = readonly [name: string, message: string];
/** Whether the responses are compared, and not the requests: `--responses`. */
const RESPONSES = process.argv.includes("--responses");

/** The layers a test starts from: the package's credentials, read from `env`. */
const providing = (
  pkg: string,
  name: string,
  client: string,
): {
  readonly config: readonly string[];
  readonly layers: string;
  readonly routes: readonly string[];
} => {
  const reads = client.includes("pub fn Config.from_env");
  const fallible = /fn Config\.from_env\(\)[^{]*needs \{[^}]*\}\s*fails/.test(client);
  return {
    routes: Object.entries(routesOf(pkg)).flatMap(([url, r], i) => [
      `            let said${i} = http.ClientHeaders.new()`,
      ...Object.entries(r.headers ?? {}).map(
        ([k, v]) => `            said${i}.set(${str(k)}, ${str(v)}) ?? ()`,
      ),
      `            http.ClientStubCtrl.add_route(http.StubRoute.any(.Url { url: ${str(url)} }, .Ok { status: ${r.status}, headers: said${i}, body: std.bytes.of_str(${str(r.body)}) }))`,
    ]),
    config: reads ? [`        let config = ${name}.Config.from_env()${fallible ? "?" : ""}`] : [],
    layers: [
      "http.Client.Stub(http.ClientStubConfig.empty())",
      ...(reads ? [`${name}.Credentials.Of(move config)`] : []),
      ...(EXTRA[pkg]?.blood ?? []),
    ].join(", "),
  };
};

/** Whether successful bodies are read and written back: `--bodies`. */
const BODIES = process.argv.includes("--bodies");
/** What every call is answered with, for the calls that first ask for a token. The last is shown. */
const TOKENS: Record<string, string> = {
  /** Every provider's own spelling of a token, for a sign-in that trades for one. */
  "*": JSON.stringify({
    access_token: "traded",
    token: "traded",
    iamToken: "traded",
    expires_in: 3600,
    refresh_token: "rotated",
    api_server: "https://api01.iq.questrade.com/",
  }),
  bluesky: '{"accessJwt":"a.b.c","refreshJwt":"d.e.f","did":"did:plc:1"}',
  onepassword: '{"access_token":"a.b.c","expires_in":900,"token_type":"Bearer"}',
  azure: '{"access_token":"a.b.c","refresh_token":"d.e.f"}',
};

/** What an SDK reads before its calls, by URL. */
const ROUTES: Record<string, Record<string, Reply>> = {
  acme: {
    "https://ca.example.com/directory": json(
      200,
      Object.fromEntries(
        ["newNonce", "newAccount", "newOrder", "revokeCert"].map((n) => [
          n,
          `https://ca.example.com/${n}`,
        ]),
      ),
      { "replay-nonce": "n-1" },
    ),
    "https://ca.example.com/newNonce": {
      status: 200,
      body: "",
      headers: { "replay-nonce": "n-1" },
    },
  },
};

/** What a sign-in is answered with while the calls after it fail. */
const signedIn = (pkg: string, url: string): Record<string, Reply> => ({
  [url]: { status: 200, body: TOKENS[pkg] },
});
const routesOf = (pkg: string): Record<string, Reply> =>
  !RESPONSES && !BODIES && !process.argv.includes("--spans")
    ? (ROUTES[pkg] ?? {})
    : pkg === "bluesky"
      ? signedIn(pkg, "https://bsky.social/xrpc/com.atproto.server.createSession")
      : pkg === "onepassword"
        ? signedIn(pkg, "https://api.1password.com/v1/oauth/token")
        : (ROUTES[pkg] ?? {});

/** The most pages a walk is followed for. */
const PAGES = 12;

const secrets = (v: any): any =>
  Array.isArray(v)
    ? v.map(secrets)
    : v !== null && typeof v === "object"
      ? "$secret" in v
        ? Redacted.make(v.$secret)
        : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, secrets(x)]))
      : v;

const TRACE = "0af7651916cd43dd8448eb211c80319c";
const SPAN = "b7ad6b7169203331";

/** A tracer that keeps its spans. A tracer of the app's own is what makes the SDK record. */
const recording = (spans: Tracer.Span[]): Tracer.Tracer =>
  Tracer.make({
    span: (options) => {
      const span = Object.defineProperties(new Tracer.NativeSpan(options), {
        traceId: { value: TRACE },
        spanId: { value: SPAN },
      }) as Tracer.Span;
      spans.push(span);
      return span;
    },
  });

/** The body of an answer: the reply's own, however empty, or what the package takes for a token. */
const replied = (reply: Reply | undefined, token: string | undefined): string =>
  reply === undefined ? (token ?? "{}") : reply.body;

/** A GraphQL package's roots as operations, each of which selects one scalar. */
const rootsOf = async (sdk: BloodSdk): Promise<Record<string, unknown>> => {
  const { Query } = await import("../packages/core/src/query.ts");
  const module = await import(path.join(sdk.src, "graphql.ts"));
  const roots = Object.assign({}, ...Object.values(module).filter((v) => typeof v === "object"));
  const scalar = (query: any, type: any, depth = 0): any => {
    if (type.tag === "scalar") return query;
    if (type.tag === "list")
      return query.pipe(Query.map((item: any) => scalar(item, type.of, depth + 1)));
    // A field without arguments, if the type has one.
    const fields = Object.entries<any>(type.meta.fields).sort(
      ([, a], [, b]) => Number(!!a.argTypes) - Number(!!b.argTypes),
    );
    const plain = fields.find(([, f]) => f.kind === "scalar");
    if (plain) return query[plain[0]];
    const [name, field] = fields.find(([, f]) => f.kind !== "scalar" && depth < 4) ?? [];
    if (name === undefined) return query;
    const inner = { tag: "object", meta: field.of };
    return scalar(
      query[name],
      field.kind === "object" ? inner : { tag: "list", of: inner },
      depth + 1,
    );
  };
  return Object.fromEntries(
    Object.entries<any>(roots).map(([name, root]) => [
      name,
      (args: unknown) =>
        Query.fn(() => {
          const query = root(args);
          return scalar(query, query.expr.type);
        })(),
    ]),
  );
};

const effectSends = async (
  sdk: BloodSdk,
  env: Record<string, string>,
  sample: Sample,
  reply?: Reply,
  all?: Sent[],
  pages = false,
  /** Collects the spans of the call, whose ids are the ones Blood's tracer gives. */
  spans?: Tracer.Span[],
): Promise<Sent | End | string> => {
  const module: Record<string, any> = sdk.graphql
    ? await rootsOf(sdk)
    : await import(path.join(sdk.modules, sample.module));
  const wanted = sample.operation.toLowerCase().replaceAll("_", "");
  const op = Object.entries(module).find(
    ([name, v]) => typeof v === "function" && name.toLowerCase().replaceAll("_", "") === wanted,
  )?.[1];
  if (op === undefined) return `no operation ${sample.operation}`;
  const own = LAYERS[sdk.name];
  const layers = own ? {} : await load(sdk.src);
  const CredentialsFromEnv = own
    ? await own(sdk.src, env)
    : sdk.name === "convex" && /deployment|functions/.test(sample.module)
      ? layers.fromDeployment({ url: "https://otter.convex.cloud", token: Redacted.make("dep") })
      : (layerOf(sdk.name, layers, (name) => env[name]) ??
        layers.CredentialsFromEnv ??
        layers.fromEnv());
  // The one SDK whose region is a layer of its own.
  const region: Layer.Layer<any, any, any> =
    sdk.name === "aws"
      ? (await import(path.join(sdk.src, "region.ts"))).of(env.AWS_REGION)
      : Layer.empty;
  const extra = sdk.graphql
    ? (await import(path.join(sdk.src, "graphql-transport.ts"))).GraphQLLive
    : ((await EXTRA[sdk.name]?.effect(sdk.src)) ?? Layer.empty);
  let sent: Sent | undefined;
  let routed: Sent | undefined;
  const client = HttpClient.make((request) =>
    Effect.gen(function* () {
      const web = yield* HttpClientRequest.toWeb(request).pipe(Effect.orDie);
      const route = routesOf(sdk.name)[web.url];
      if (route) {
        routed = { method: web.method, url: web.url, headers: { ...request.headers }, body: "" };
        return HttpClientResponse.fromWeb(
          request,
          new Response(route.body || null, { status: route.status, headers: route.headers }),
        );
      }
      const own = request.body as { readonly body?: unknown };
      // A web request can't have a body on a GET, and some APIs document one.
      const body =
        web.method === "GET" && own.body instanceof Uint8Array
          ? new TextDecoder().decode(own.body)
          : yield* Effect.promise(() => web.text());
      if (sent && !TOKENS[sdk.name] && !all)
        return HttpClientResponse.fromWeb(request, new Response("{}"));
      sent = {
        method: web.method,
        url: web.url,
        // Only the web request knows the boundary of a form.
        headers: {
          ...(request.headers as Record<string, string>),
          ...(web.headers.get("content-type")?.startsWith("multipart/")
            ? { "content-type": web.headers.get("content-type")! }
            : {}),
        },
        body,
      };
      all?.push(sent);
      return HttpClientResponse.fromWeb(
        request,
        new Response(replied(reply, TOKENS[all ? "*" : sdk.name]), {
          status: reply?.status ?? 200,
          headers: { "content-type": "application/json", ...reply?.headers },
        }),
      );
    }),
  );
  if (pages && typeof op.pages !== "function") return "it has no pages";
  const made = pages
    ? Stream.take(op.pages(secrets(sample.input)), PAGES)
    : op(secrets(sample.input));
  const run = (Stream.isStream(made) ? Stream.runDrain(made as any) : made) as Effect.Effect<
    any,
    any,
    any
  >;
  const retry = path.join(sdk.src, "retry.ts");
  const once = reply && existsSync(retry) && (await import(retry)).none;
  const exit = await Effect.runPromiseExit(
    (once ? (once(run) as typeof run) : run).pipe(
      Effect.provide(extra),
      Effect.provide(CredentialsFromEnv as Layer.Layer<any, any, any>),
      Effect.provide(region),
      Effect.provideService(HttpClient.HttpClient, client),
      Effect.provideService(
        ConfigProvider.ConfigProvider,
        ConfigProvider.fromUnknown({ ...env, ...EFFECT_ENV[sdk.name] }),
      ),
      spans ? Effect.provideService(Tracer.Tracer, recording(spans)) : (x: any) => x,
      Effect.timeout("10 seconds"),
    ) as Effect.Effect<any, any>,
  );
  if (spans) return sent ?? "sent nothing";
  if (reply && !pages) {
    if (exit._tag === "Success") return ["ok", ""];
    const error: any = Cause.squash(exit.cause);
    // AWS's parser says so of a failure no error stands for.
    if (String(error?.message).startsWith("No error code found")) return ["Unknown", ""];
    return [String(error?._tag ?? error?.name), String(error?.message ?? "")];
  }
  return sent ?? routed ?? `sent nothing: ${JSON.stringify(exit).slice(0, 300)}`;
};

const testsOf = (
  pkg: string,
  name: string,
  grpc: boolean,
  client: string,
  env: Record<string, string>,
  samples: ReadonlyArray<Sample & { readonly env?: Record<string, string> }>,
  /** Whether to show every request, the ones for a token too. */
  all = false,
): string => {
  const answer = TOKENS[all ? "*" : pkg];
  return [
    `namespace ${name}.compare`,
    "",
    "priv fn show(i: u64, r: http.ClientRequest) needs { std.sys.Stdio } {",
    "    let w = std.json.Writer.new()",
    "    let (kind, body): (str, str) = match r.body {",
    '        .Empty => ("", "")',
    '        .Bytes { data } => ("", std.text.from_utf8_lossy(data))',
    '        .Text { data } => ("text/plain", data.clone())',
    '        .Json { data } => ("application/json", data.clone())',
    "    }",
    '    let method = match r.method { .Get => "GET", .Head => "HEAD", .Post => "POST", .Put => "PUT", .Patch => "PATCH", .Delete => "DELETE", _ => "other" }',
    "    let headers: Vec<Vec<str>> = []",
    "    for h in r.headers.entries() { headers.push([h.name.clone(), std.text.from_utf8_lossy(h.value)]) }",
    "    w.object { w =>",
    '        w.field_str("method", method)',
    '        w.field_str("url", r.url)',
    '        w.field("headers", headers)',
    '        w.field_str("kind", kind)',
    '        w.field_str("body", body)',
    "    }",
    '    std.sys.Stdio.eprintln("\\n@@$i ${std.json.Writer.finish(move w)}")',
    "}",
    "",
    ...samples.flatMap((s, i) => [
      `test ${str(`${i} ${s.operation}`)} {`,
      "    let vars = std.sys.EnvMap.empty()",
      ...Object.entries(s.env ?? env).map(
        ([k, v]) => `    vars = std.sys.EnvMap.set(move vars, ${str(k)}, ${str(v)})?`,
      ),
      "    provide { std.sys.Env.Fixed(move vars) } {",
      ...providing(pkg, name, client).config,
      `        ${grpc ? "provide { std.sys.Host, http.DnsLookup } { " : ""}provide { ${providing(pkg, name, client).layers}, distilled.Defaults, std.sys.Clock.Fixed, std.sys.Random.Fixed } {`,
      ...providing(pkg, name, client).routes,
      "            http.ClientStubCtrl.set_default_reply(.Some(.Ok { status: 200, body: std.bytes.of_str(" +
        str(answer ?? "{}") +
        ") }))",
      `            try { let _ = ${s.call.replace(/<T>/g, "<std.json.Value>")} } catch { _ => {} }`,
      "            let seen = http.ClientStubCtrl.requests()",
      all
        ? `            provide { std.sys.SystemStdio } { for n in 0..seen.len() { show(${i} * 100 + n, seen[n]) } }`
        : `            if seen.len() > 0 { provide { std.sys.SystemStdio } { show(${i}, seen[${answer || ROUTES[pkg] ? "seen.len() - 1" : "0"}]) } }`,
      `        }${grpc ? " }" : ""}`,
      "    }",
      "}",
      "",
    ]),
  ].join("\n");
};

/** `body` as the package's client takes it for a success: with what says so, in its envelope. */
const enveloped = (client: string, body: unknown): { sent: string; body: unknown } => {
  const own = structuredClone(body) as any;
  // `.Not { at: "/status", ok: ["0"] }`: a member that says all is well.
  for (const [, at, ok] of client.matchAll(/\.(?:Not|Unless) \{ at: "([^"]*)", ok: \["([^"]*)"/g)) {
    const path = at.slice(1).split("/");
    let holder = own;
    for (const key of path.slice(0, -1)) holder = holder?.[key];
    const last = path.at(-1)!;
    if (holder && typeof holder === "object" && last in holder)
      holder[last] = typeof holder[last] === "number" ? Number(ok) : ok;
  }
  const at = /result_at: "\/?([^"]*)"/.exec(client)?.[1];
  // A page keeps its envelope, which the cursor is in.
  const inside = at && !(own !== null && typeof own === "object" && at in own);
  const whole = inside
    ? { success: true, status: "ok", [at]: own }
    : own !== null && typeof own === "object" && !Array.isArray(own)
      ? {
          ...own,
          ...("success" in own ? { success: typeof own.success === "number" ? 1 : true } : {}),
          ...("ok" in own ? { ok: true } : {}),
        }
      : own;
  return { sent: JSON.stringify(whole), body: inside ? own : whole };
};

const bodyTestsOf = (
  pkg: string,
  name: string,
  client: string,
  env: Record<string, string>,
  samples: readonly Sample[],
): string => {
  return [
    `namespace ${name}.compare`,
    "",
    ...samples.flatMap((s, i) => [
      `test ${str(`${i} ${s.operation}`)} {`,
      "    let vars = std.sys.EnvMap.empty()",
      ...Object.entries(env).map(
        ([k, v]) => `    vars = std.sys.EnvMap.set(move vars, ${str(k)}, ${str(v)})?`,
      ),
      "    provide { std.sys.Env.Fixed(move vars) } {",
      ...providing(pkg, name, client).config,
      `        provide { ${providing(pkg, name, client).layers}, distilled.Retry.Off, distilled.Telemetry.Off, distilled.SigningKeys.Kept, distilled.Validation.Of(distilled.Mode.Strict), std.sys.Clock.Fixed, std.sys.Random.Fixed, std.sys.SystemStdio } {`,
      ...providing(pkg, name, client).routes,
      `            http.ClientStubCtrl.set_default_reply(.Some(.Ok { status: 200, body: std.bytes.of_str(${str(enveloped(client, s.output).sent)}) }))`,
      "            try {",
      `                let got = ${s.call}`,
      `                std.sys.Stdio.eprintln("\\n@@${i} \${std.json.encode(got)}")`,
      "            } catch {",
      `                http.ClientError.Response { kind: .Decode { detail }, .. } => std.sys.Stdio.eprintln("\\n@@${i} \${std.json.encode(detail)}")`,
      `                _ => std.sys.Stdio.eprintln("\\n@@${i} \\"it failed\\"")`,
      "            }",
      "        }",
      "    }",
      "}",
      "",
    ]),
  ].join("\n");
};

/** Headers each answer has: the ids providers give their requests. */
const ANSWER_HEADERS = {
  "x-request-id": "req-1",
  "request-id": "req-2",
  "x-amzn-requestid": "amz-1",
  "x-amz-id-2": "amz-2",
  "cf-ray": "ray-1",
  "x-ms-request-id": "ms-1",
  "x-ms-correlation-request-id": "ms-2",
};

const spanTestsOf = (
  pkg: string,
  name: string,
  client: string,
  env: Record<string, string>,
  samples: readonly Sample[],
  bodies: readonly string[],
  grpc: boolean,
): string =>
  [
    ...testsOf(pkg, name, false, client, env, []).split("\n"),
    'priv fn word(v: distilled.Attr) -> str { match v { .Str(s) => std.json.encode(s), .Int(n) => "$n", .Float(x) => distilled.num_text(x), .Bool(b) => "$b", .Strs(all) => std.json.encode(all) } }',
    "",
    "/// Prints what a span has, as the harness reads it.",
    "layer Spy(i: u64): distilled.Telemetry needs { std.sys.Stdio } {",
    "    fn verbose() -> bool { false }",
    "    fn enter(within: distilled.Trace, step: str, attributes: [(str, distilled.Attr)]) -> distilled.Trace { distilled.Trace {} }",
    "    fn leave(part: distilled.Trace, step: str, attributes: [(str, distilled.Attr)], error: Option<str>) {}",
    `    fn start(op: distilled.Operation) -> distilled.Trace { distilled.Trace { id: 1, trace_id: ${str(TRACE)}, span_id: ${str(SPAN)}, sampled: true } }`,
    "    fn link(trace: distilled.Trace, to: distilled.Trace, attributes: [(str, distilled.Attr)]) {",
    '        std.sys.Stdio.eprintln("\\n@+$i ${std.json.encode(to.span_id)}")',
    "    }",
    "    fn finish(trace: distilled.Trace, op: distilled.Operation, attributes: [(str, distilled.Attr)], error: Option<str>) {",
    "        let all: Vec<str> = []",
    '        for a in op.attributes { all.push("[${std.json.encode(a.0)},${word(a.1)}]") }',
    '        for a in attributes { all.push("[${std.json.encode(a.0)},${word(a.1)}]") }',
    '        if error is .Some(e) { all.push("[\\"error.type\\",${std.json.encode(e)}]") }',
    '        let kind = match op.kind { .Client => "client", .Producer => "producer", .Consumer => "consumer" }',
    '        std.sys.Stdio.eprintln("\\n@!$i {\\"name\\":${std.json.encode(op.name)},\\"method\\":${std.json.encode(op.method)},\\"system\\":${std.json.encode(op.system)},\\"kind\\":\\"$kind\\",\\"attributes\\":[${std.text.join(all, ",")}]}")',
    "    }",
    "}",
    "",
    ...samples.flatMap((s, i) => [
      `test ${str(`${i} ${s.operation}`)} {`,
      "    let vars = std.sys.EnvMap.empty()",
      ...Object.entries(env).map(
        ([k, v]) => `    vars = std.sys.EnvMap.set(move vars, ${str(k)}, ${str(v)})?`,
      ),
      "    provide { std.sys.Env.Fixed(move vars) } {",
      ...providing(pkg, name, client).config,
      `        ${grpc ? "provide { std.sys.Host, http.DnsLookup } { " : ""}provide { std.sys.SystemStdio, ${providing(pkg, name, client).layers}, distilled.Retry.Off, Spy(${i}), distilled.SigningKeys.Kept, distilled.Validation.Open, std.sys.Clock.Fixed, std.sys.Random.Fixed } {`,
      ...providing(pkg, name, client).routes,
      "            let headers = http.ClientHeaders.new()",
      ...Object.entries({
        "content-type": bodies[i].startsWith("<") ? "text/xml" : "application/json",
        ...ANSWER_HEADERS,
      }).map(([k, v]) => `            headers.set(${str(k)}, ${str(v)}) ?? ()`),
      `            http.ClientStubCtrl.set_default_reply(.Some(.Ok { status: 200, headers, body: std.bytes.of_str(${str(bodies[i])}) }))`,
      `            try { let _ = ${s.call.replace(/<T>/g, "<std.json.Value>")} } catch { _ => {} }`,
      "            let seen = http.ClientStubCtrl.requests()",
      `            if seen.len() > 0 { show(${i}, seen[seen.len() - 1]) }`,
      `        }${grpc ? " }" : ""}`,
      "    }",
      "}",
      "",
    ]),
  ].join("\n");

/**
 * What a debug log shows of each call: its input and output, and none of their secrets. A sampled
 * secret ends in `+s`, which nothing else does.
 */
const compareLogs = (
  sdk: BloodSdk,
  name: string,
  env: Record<string, string>,
  picked: readonly Sample[],
): boolean => {
  const samples = picked.filter((s) => !s.streams);
  const source = readFileSync(path.join(repo, "blood", sdk.name, "client.blood"), "utf8");
  const bodies = samples.map((s) =>
    s.output === undefined ? "{}" : enveloped(source, s.output).sent,
  );
  uncompiled.clear();
  const said = runTests(sdk.name, samples, (grpc, client) =>
    spanTestsOf(sdk.name, name, client, env, samples, bodies, grpc)
      .replace("fn verbose() -> bool { false }", "fn verbose() -> bool { true }")
      .replace(
        "        let all: Vec<str> = []",
        '        std.sys.Stdio.eprintln("\\n@?$i [${std.json.encode(op.input)},${std.json.encode(op.output)}]")\n        let all: Vec<str> = []',
      ),
  );
  for (const i of [...uncompiled].slice(0, 5))
    console.log(said.split("\n").find((l) => l.startsWith("refused") && l.includes(`.${i} `)));
  const lines: string[] = [];
  let [same, hid] = [0, 0];
  for (const [i, s] of samples.entries()) {
    const shown = new RegExp(`@\\?${i} (\\[.*\\])$`, "m").exec(said)?.[1];
    if (shown === undefined) {
      // Input that no request can carry never makes a call.
      if (/@[!@]/.test(said) || uncompiled.has(i)) same++;
      else lines.push(`  ${s.operation}: it shows nothing`);
      continue;
    }
    const [input, output] = JSON.parse(shown) as [string, string];
    if (/redacted/.test(input + output)) hid++;
    const leaks = [...(input + output).matchAll(/"[^"]*\+s"/g)].map((m) => m[0]);
    if (leaks.length) lines.push(`  ${s.operation}: it shows ${leaks.slice(0, 4).join(" ")}`);
    else if (Object.keys(s.input).length > 0 && (input === "" || input === "null"))
      lines.push(`  ${s.operation}: it shows no input`);
    else same++;
  }
  console.log(
    `${sdk.name}: ${same} of ${samples.length} calls shown without a secret, ${hid} with one hidden`,
  );
  if (lines.length) console.log(lines.join("\n"));
  return lines.length === 0;
};

/** What each SDK records of a call that succeeds, and what of it a request carries. */
const compareSpans = async (
  sdk: BloodSdk,
  name: string,
  env: Record<string, string>,
  picked: readonly Sample[],
): Promise<boolean> => {
  const samples = picked.filter((s) => !s.streams);
  const source = readFileSync(path.join(repo, "blood", sdk.name, "client.blood"), "utf8");
  const bodies = samples.map((s) =>
    s.output === undefined ? "{}" : enveloped(source, s.output).sent,
  );
  uncompiled.clear();
  const said = runTests(sdk.name, samples, (grpc, client) =>
    spanTestsOf(sdk.name, name, client, env, samples, bodies, grpc),
  );
  for (const i of [...uncompiled].slice(0, 5))
    console.log(said.split("\n").find((l) => l.startsWith("refused") && l.includes(`.${i} `)));
  const read = (mark: string): Map<number, any[]> => {
    const out = new Map<number, any[]>();
    for (const line of said.split("\n")) {
      const m = /@([@!+])(\d+) (.*)$/.exec(line);
      if (m?.[1] === mark)
        out.set(Number(m[2]), [...(out.get(Number(m[2])) ?? []), JSON.parse(m[3])]);
    }
    return out;
  };
  const [spans, links, requests] = [read("!"), read("+"), read("@")];
  const lines: string[] = [];
  let same = 0;
  for (const [i, s] of samples.entries()) {
    const theirs: Tracer.Span[] = [];
    const sent = await effectSends(
      sdk,
      env,
      s,
      { status: 200, body: bodies[i], headers: { ...ANSWER_HEADERS } },
      undefined,
      false,
      theirs,
    );
    const mine = spans.get(i)?.at(-1);
    // A sign-in on the way has a span too.
    const span = theirs.findLast((t) => t.name === mine?.name) ?? theirs.at(-1);
    const found: string[] = [];
    const say = (what: string, a: unknown, b: unknown) => {
      if (sorted(a) !== sorted(b))
        found.push(`    ${what}:`, `      blood  ${sorted(a)}`, `      effect ${sorted(b)}`);
    };
    // Input that no request can carry fails before Blood's call begins.
    const refused = mine === undefined && typeof sent === "string";
    if ((span === undefined && mine === undefined) || refused) {
      same++;
      continue;
    }
    if (mine === undefined || span === undefined) {
      lines.push(`  ${s.operation} (${s.module}): ${mine ? "effect" : "blood"} recorded nothing`);
      continue;
    }
    say("name", mine.name, span.name);
    say("kind", mine.kind, span.kind);
    const ours = Object.fromEntries([
      ["rpc.system.name", mine.system],
      ["rpc.method", mine.method],
      ...mine.attributes,
    ]);
    const its = Object.fromEntries(span.attributes);
    // An answer without what its type needs is one Blood can't make, and Effect hands over as it is.
    if (ours["error.type"] === "ParseError" && !("error.type" in its)) delete ours["error.type"];
    for (const key of new Set([...Object.keys(ours), ...Object.keys(its)]))
      say(key, ours[key], its[key]);
    say(
      "links",
      links.get(i) ?? [],
      span.links.map((l) => l.span.spanId),
    );
    const request = requests.get(i)?.at(-1);
    if (request && typeof sent !== "string" && !Array.isArray(sent)) {
      const header = (n: string) =>
        request.headers.find(([k]: [string]) => k.toLowerCase() === n)?.[1];
      for (const n of ["traceparent", "x-amzn-trace-id", "x-amz-client-context"])
        say(`header ${n}`, header(n), (sent as Sent).headers[n]);
      if (/traceparent|Root=/.test((sent as Sent).body)) {
        const plain = (body: string): string => {
          try {
            return sorted(JSON.parse(body));
          } catch {
            return [...new URLSearchParams(body)].map(String).sort().join("&");
          }
        };
        say("body", plain(request.body), plain((sent as Sent).body));
      }
    }
    if (found.length) lines.push(`  ${s.operation} (${s.module})`, ...found);
    else same++;
  }
  console.log(`${sdk.name}: ${same} of ${samples.length} spans the same`);
  if (lines.length) console.log(lines.join("\n"));
  return lines.length === 0;
};

const sorted = (v: unknown): string =>
  JSON.stringify(v, (_, x) =>
    x !== null && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b)))
      : x,
  );

/** Walks lists whose every page is the same, in both SDKs, and compares what each asks for. */
const comparePages = async (
  sdk: BloodSdk,
  name: string,
  env: Record<string, string>,
  all: readonly Sample[],
): Promise<boolean> => {
  const some = all.filter((s) => s.pages !== undefined && s.output !== undefined);
  const step = Math.max(1, Math.floor(some.length / LIMIT));
  const samples = some.filter((_, i) => i % step === 0).slice(0, LIMIT);
  if (samples.length === 0) {
    console.log(`${sdk.name}: no pages to walk`);
    return true;
  }
  const source = readFileSync(path.join(repo, "blood", sdk.name, "client.blood"), "utf8");
  const link = '<https://example.com/x?page=2&after=c2&cursor=c2&since=2>; rel="next"';
  // A list that says its first page is all there is, and one that says there is more.
  const replies = samples.map((s) =>
    // Azure's page links are URLs on the server that was asked.
    enveloped(source, s.output).sent.replaceAll(
      /"nextLink [^"]*"/g,
      '"https://management.azure.com/next?skip=2"',
    ),
  );
  uncompiled.clear();
  const said = runTests(sdk.name, samples, (_, client) => {
    return [
      `namespace ${name}.compare`,
      "",
      "priv struct Enough {}",
      ...samples.flatMap((s, i) => [
        `test ${str(`${i} ${s.operation}`)} {`,
        "    let vars = std.sys.EnvMap.empty()",
        ...Object.entries(env).map(
          ([k, v]) => `    vars = std.sys.EnvMap.set(move vars, ${str(k)}, ${str(v)})?`,
        ),
        "    provide { std.sys.Env.Fixed(move vars) } {",
        ...providing(sdk.name, name, client).config,
        `        provide { ${providing(sdk.name, name, client).layers}, distilled.Defaults, std.sys.Clock.Fixed, std.sys.Random.Fixed, std.sys.SystemStdio } {`,
        "            let headers = http.ClientHeaders.new()",
        `            headers.set("link", ${str(link)}) ?? ()`,
        `            http.ClientStubCtrl.set_default_reply(.Some(.Ok { status: 200, headers, body: std.bytes.of_str(${str(replies[i])}) }))`,
        "            let n: u64 = 0",
        `            try { ${s.pages}(${s.call.slice(s.call.indexOf("(") + 1, -2)}, { move _ => n += 1; if n >= ${PAGES} { fail Enough {} } })? } catch { _ => {} }`,
        "            let urls: Vec<str> = []",
        `            for r in http.ClientStubCtrl.requests() { urls.push("\${r.url} \${match r.body { .Json { data } | .Text { data } => data.clone(), _ => "" }}") }`,
        `            std.sys.Stdio.eprintln("\\n@@${i} \${std.json.encode(urls)}")`,
        "        }",
        "    }",
        "}",
        "",
      ]),
    ].join("\n");
  });
  for (const i of [...uncompiled].slice(0, 5))
    console.log(said.split("\n").find((l) => l.startsWith("refused") && l.includes(`.${i} `)));
  const mine = new Map(
    [...said.matchAll(/^.*?@@(\d+) (\[.*\])\s*$/gm)].map((m) => [
      Number(m[1]),
      JSON.parse(m[2]) as string[],
    ]),
  );
  const lines: string[] = [];
  let unwalked = 0;
  const plain = (url: string, body: string): string => {
    const at = new URL(url);
    let json = body;
    try {
      json = sorted(JSON.parse(body));
    } catch {}
    return `${at.pathname}?${[...at.searchParams].map(String).sort().join("&")} ${json}`;
  };
  for (const [i, s] of samples.entries()) {
    const theirs: Sent[] = [];
    const ended = await effectSends(
      sdk,
      env,
      s,
      { status: 200, body: replies[i], headers: { link } },
      theirs,
      true,
    );
    // The Effect SDK gives some lists no walk.
    if (ended === "it has no pages") {
      unwalked++;
      continue;
    }
    const a = (mine.get(i) ?? ["it did not run"]).map((u) => {
      const at = u.indexOf(" ");
      return at === -1 || !URL.canParse(u.slice(0, at))
        ? u
        : plain(u.slice(0, at), u.slice(at + 1));
    });
    const b = theirs.map((t) => plain(t.url, t.body));
    // Blood ends a walk that comes back to a page. The Effect SDK can ask for it again first.
    if (
      a.length < b.length &&
      a.every((x, n) => x === b[n]) &&
      b.slice(a.length).every((x) => a.includes(x))
    )
      continue;
    // The Effect SDK follows a number that never changes for as long as it is asked to.
    if (b.length === PAGES && a.length < PAGES && a.every((x, n) => x === b[n])) continue;
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    const from = a.findIndex((x, n) => x !== b[n]);
    lines.push(
      `  ${s.operation} (${s.module}): blood asked ${a.length} times, effect ${b.length}`,
      `      blood  ${a[from === -1 ? a.length : from]?.slice(0, 300)}`,
      `      effect ${b[from === -1 ? a.length : from]?.slice(0, 300)}`,
    );
  }
  console.log(
    `${sdk.name}: ${samples.length - unwalked - lines.length / 3} of ${samples.length - unwalked} walks the same`,
  );
  if (lines.length) console.log(lines.join("\n"));
  return lines.length === 0;
};

const compareBodies = async (
  sdk: BloodSdk,
  name: string,
  env: Record<string, string>,
  all: readonly Sample[],
): Promise<boolean> => {
  const some = all.filter((s) => s.output !== undefined && !/<T>/.test(s.call));
  const step = Math.max(1, Math.floor(some.length / LIMIT));
  const samples = some.filter((_, i) => i % step === 0).slice(0, LIMIT);
  if (samples.length === 0) {
    console.log(`${sdk.name}: no JSON bodies to read`);
    return true;
  }
  uncompiled.clear();
  const said = runTests(sdk.name, samples, (_, client) =>
    bodyTestsOf(sdk.name, name, client, env, samples),
  );
  for (const i of [...uncompiled].slice(0, 5))
    console.log(said.split("\n").find((l) => l.startsWith("refused") && l.includes(`.${i} `)));
  const got = new Map(
    [...said.matchAll(/^.*?@@(\d+) (.*)$/gm)].map((m) => [Number(m[1]), m[2]] as const),
  );
  const lines: string[] = [];
  const source = readFileSync(path.join(repo, "blood", sdk.name, "client.blood"), "utf8");
  for (const [i, { output: made, ...of }] of samples.entries()) {
    const asked = await effectSends(sdk, env, of as Sample);
    const route =
      typeof asked === "object" && "url" in asked ? routesOf(sdk.name)[asked.url] : undefined;
    // A call that has one answer whatever it is sent, like ACME's for its directory.
    const output = route
      ? route.body
        ? JSON.parse(route.body)
        : { replayNonce: route.headers?.["replay-nonce"] }
      : made;
    const s = { ...of, output: enveloped(source, output).body };
    let back: unknown;
    try {
      back = JSON.parse(got.get(i) ?? '"it did not run"');
    } catch {
      back = got.get(i);
    }
    if (back === "it failed") {
      // An operation that ended in an error, say: both have to take it for one.
      const ended = await effectSends(sdk, env, s, {
        status: 200,
        body: enveloped(source, output).sent,
      });
      if (Array.isArray(ended) && ended[0] !== "ok") continue;
    }
    // Members read from headers are not in the body.
    const kept =
      back !== null && typeof back === "object" && !Array.isArray(back)
        ? Object.fromEntries(Object.entries(back).filter(([k]) => k in Object(s.output as object)))
        : back;
    // An answer read with its headers holds the body in one of its members.
    const whole =
      Array.isArray(s.output) && back !== null && typeof back === "object"
        ? Object.values(back).some((v) => sorted(v) === sorted(s.output))
        : false;
    if (!whole && sorted(kept) !== sorted(s.output))
      lines.push(
        `  ${s.operation} (${s.module})`,
        `      sent ${sorted(s.output).slice(0, 600)}`,
        `      read ${(typeof kept === "string" ? kept : sorted(kept)).slice(0, 600)}`,
      );
    else {
      // The Effect SDK has to take the same body for a success.
      const ended = await effectSends(sdk, env, s, {
        status: 200,
        body: enveloped(source, output).sent,
      });
      if (Array.isArray(ended) && ended[0] !== "ok")
        lines.push(
          `  ${s.operation} (${s.module})`,
          `      sent ${enveloped(source, output).sent.slice(0, 300)}`,
          `      effect ${ended.join(": ").slice(0, 300)}`,
        );
    }
  }
  console.log(
    `${sdk.name}: ${samples.length - lines.length / 3} of ${samples.length} bodies read back the same`,
  );
  if (lines.length) console.log(lines.join("\n"));
  return lines.length === 0;
};

/** The calls of the package at hand that did not compile. */
const uncompiled = new Set<number>();

/** The variants of the package's `ApiError`. */
const apiErrors = (pkg: string): string[] => {
  const text = readFileSync(path.join(repo, "blood", pkg, "api.blood"), "utf8");
  const from = text.indexOf("pub enum ApiError {");
  return text
    .slice(from, text.indexOf("\n}\n", from))
    .split("\n")
    .flatMap((l) => /^    (\w+) \{/.exec(l)?.[1] ?? []);
};

const replyTestsOf = (
  pkg: string,
  name: string,
  client: string,
  env: Record<string, string>,
  samples: readonly Sample[],
  replies: readonly Reply[],
  grpc: boolean,
): string => {
  const variants = apiErrors(pkg);
  return [
    `namespace ${name}.compare`,
    "",
    "priv struct Canned { status: u16, headers: Vec<(str, str)>, body: str }",
    "priv fn canned() -> Vec<Canned> { [",
    ...replies.map(
      (r) =>
        `    Canned { status: ${r.status}, headers: [${Object.entries({
          "content-type": "application/json",
          ...r.headers,
        })
          .map(([k, v]) => `(${str(k)}, ${str(v)})`)
          .join(", ")}], body: ${str(r.body)} },`,
    ),
    "] }",
    "",
    "priv fn say(call: u64, reply: u64, name: str, message: str) needs { std.sys.Stdio } {",
    '    std.sys.Stdio.eprintln("\\n@@$call $reply [${std.json.encode(name)},${std.json.encode(message)}]")',
    "}",
    "",
    ...samples.flatMap((s, i) => [
      `test ${str(`${i} ${s.operation}`)} {`,
      "    let vars = std.sys.EnvMap.empty()",
      ...Object.entries(env).map(
        ([k, v]) => `    vars = std.sys.EnvMap.set(move vars, ${str(k)}, ${str(v)})?`,
      ),
      "    provide { std.sys.Env.Fixed(move vars) } {",
      ...providing(pkg, name, client).config,
      `        ${grpc ? "provide { std.sys.Host, http.DnsLookup } { " : ""}provide { ${providing(pkg, name, client).layers}, distilled.Retry.Off, distilled.Telemetry.Off, distilled.SigningKeys.Kept, distilled.Validation.Open, std.sys.Clock.Fixed, std.sys.Random.Fixed, std.sys.SystemStdio } {`,
      ...providing(pkg, name, client).routes,
      "            let all = canned()",
      "            for n in 0..all.len() {",
      "                let headers = http.ClientHeaders.new()",
      "                for h in all[n].headers { headers.set(h.0, h.1) ?? () }",
      "                http.ClientStubCtrl.set_default_reply(.Some(.Ok { status: all[n].status, headers, body: std.bytes.of_str(all[n].body) }))",
      "                try {",
      `                    let _ = ${s.call.replace(/<T>/g, "<std.json.Value>")}`,
      `                    say(${i}, n, "ok", "")`,
      "                } catch {",
      ...[...new Set(s.errors)].map(
        (e) =>
          `                    ${e} { message, .. } => say(${i}, n, ${str(e.split(".").at(-1)!)}, message)`,
      ),
      ...variants.map(
        (v) =>
          `                    ${name}.ApiError.${v} { message, .. } => say(${i}, n, ${str(v)}, message)`,
      ),
      ...(grpc
        ? []
        : [
            `                    http.ClientError.Request { kind, .. } => say(${i}, n, "Unsent", "\${kind}")`,
            `                    http.ClientError.Response { .. } => say(${i}, n, "ParseError", "")`,
          ]),
      ...(grpc || s.fails || s.call.includes("std.json.decode")
        ? [`                    _ => say(${i}, n, "other", "")`]
        : []),
      "                }",
      "            }",
      `        }${grpc ? " }" : ""}`,
      "    }",
      "}",
      "",
    ]),
  ].join("\n");
};

/** Runs a test file in a copy of the package's workspace, and returns what it printed. */
const runTests = (
  pkg: string,
  samples: readonly Sample[],
  testFile: (grpc: boolean, client: string) => string,
): string => {
  // The services called, and not the hundreds of others some SDKs have.
  const called = new Set([
    ...samples.map((s) => segment(path.basename(s.module, ".ts"))),
    // And the ones the package's hand-written files use: AWS's credentials call STS.
    ...readdirSync(path.join(repo, "blood", pkg))
      .filter((f) => f.endsWith(".blood") && !f.endsWith("_tests.blood"))
      .map((f) => readFileSync(path.join(repo, "blood", pkg, f), "utf8"))
      .filter((text) => !text.startsWith("// AUTO-GENERATED"))
      .flatMap((text) => [...text.matchAll(/\b([a-z]\w*)(?=\.\w)/g)].map((m) => m[1])),
  ]);
  const dir = mkdtempSync(path.join(tmpdir(), "compare-blood-"));
  try {
    const grpc = readFileSync(path.join(repo, "blood", pkg, "package.blood"), "utf8").includes(
      "distilled.grpc",
    );
    const members = ["core", ...(grpc ? ["grpc"] : []), pkg];
    for (const d of members) {
      const from = path.join(repo, "blood", d);
      cpSync(from, path.join(dir, d), {
        recursive: true,
        filter: (at) => {
          const [top, ...rest] = path.relative(from, at).split(path.sep);
          return (
            d !== pkg ||
            !top ||
            (top.endsWith(".blood") && !top.endsWith("_tests.blood")) ||
            top === "unstable" ||
            called.has(top) ||
            rest.length > 0
          );
        },
      });
    }
    const workspace = readFileSync(path.join(repo, "blood/workspace.blood"), "utf8").replace(
      /members: \[[^\]]*\]/,
      `members: ${JSON.stringify(members)}`,
    );
    writeFileSync(path.join(dir, "workspace.blood"), workspace);
    const client = readFileSync(path.join(dir, pkg, "client.blood"), "utf8");
    // A native gRPC call opens its own connection. Over gRPC-Web the same messages are sent with
    // the client that records them.
    if (grpc)
      writeFileSync(
        path.join(dir, pkg, "client.blood"),
        client.replace(
          /distilled\.grpc\.Options \{ (?=max_)/,
          "distilled.grpc.Options { wire: .Web, ",
        ),
      );
    if (!client.includes("_from_env") && !client.includes(".from_env"))
      throw new Error("its client is not built from the environment");
    // The tests print, which is a capability the SDK itself does not have.
    const manifest = path.join(dir, pkg, "package.blood");
    const text = readFileSync(manifest, "utf8");
    writeFileSync(
      manifest,
      /^    caps: \[/m.test(text)
        ? text.replace(/^    caps: \[/m, "    caps: [.Stdio, ")
        : text.replace(
            "    deps: [",
            "    caps: [.Stdio, .Clock, .Fs, .Net, .Process, .Random, .Scheduler, .Env]\n    deps: [",
          ),
    );
    writeFileSync(path.join(dir, pkg, "compare_tests.blood"), testFile(grpc, client));
    const run = (...args: string[]) =>
      spawnSync("blood", args, {
        cwd: dir,
        encoding: "utf8",
        maxBuffer: 1 << 28,
        timeout: 900_000,
      });
    const lock = run("pkg", "lock");
    if (lock.status !== 0) throw new Error(lock.stdout + lock.stderr);
    const { stdout, stderr } = run("test", pkg, "--show-output", "--all-errors", "-k", " ");
    const said = `${stdout}\n${stderr}`;
    for (const m of said.matchAll(/^refused \S+\.compare\.(\d+) /gm)) uncompiled.add(Number(m[1]));
    return said;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const bloodSends = (
  pkg: string,
  name: string,
  env: Record<string, string>,
  samples: readonly Sample[],
  all = false,
): Map<number, Sent> => {
  const said = runTests(pkg, samples, (grpc, client) =>
    testsOf(pkg, name, grpc, client, env, samples, all),
  );
  const out = new Map<number, Sent>();
  for (const m of said.matchAll(/^.*?@@(\d+) (\{.*\})\s*$/gm)) {
    const r = JSON.parse(m[2]);
    out.set(Number(m[1]), {
      method: r.method.toUpperCase(),
      url: r.url,
      headers: {
        ...(r.kind ? { "content-type": r.kind } : {}),
        ...Object.fromEntries(r.headers.map(([k, v]: [string, string]) => [k.toLowerCase(), v])),
      },
      body: r.body,
    });
  }
  if (!all && out.size < samples.length) {
    // Say why, for the calls that never reached the client.
    const why = said.split("\n").filter((l) => /rejected|failed|refused|error|assert/i.test(l));
    const kinds = new Map(why.map((l) => [l.replace(/^refused \S+ \w+: |\(.*/g, ""), l]));
    console.log([...kinds.values()].slice(0, 6).join("\n").slice(0, 3000));
  }
  return out;
};

const IGNORED = new Set(["user-agent", "content-length", "traceparent", "b3"]);
/** Differs between any two calls: a clock, a nonce, a signature over them. */
const VARIES = /idempotency|invocation-id|^s2-request-token$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** What a GraphQL request asks for: its root, and the type and value of each argument. */
const graphqlOf = (s: Sent): string | undefined => {
  if (!s.body.includes('"query"') || !s.body.includes('"operationName"')) return undefined;
  const { query, variables } = JSON.parse(s.body);
  const open = query.indexOf("{");
  const types = new Map<string, string>(
    [...query.slice(0, open).matchAll(/\$(\w+):\s*([^,)=\s]+)/g)].map((m) => [m[1], m[2]]),
  );
  // Each language names its variables, and says what it selects, in its own way.
  const root = /^\{\s*(?:\w+\s*:\s*)?(\w+)\s*(\([^)]*\))?/.exec(query.slice(open));
  const args = [...(root?.[2] ?? "").matchAll(/(\w+):\s*\$(\w+)/g)]
    .filter((m) => variables?.[m[2]] !== undefined)
    .map((m) => [m[1], types.get(m[2]), variables[m[2]]] as const)
    .sort(([a], [b]) => a.localeCompare(b));
  return sorted({ kind: /^\w+/.exec(query)?.[0], root: root?.[1], args });
};

const bodyOf = (s: Sent): string => {
  const graphql = graphqlOf(s);
  if (graphql !== undefined) return graphql;
  const type = s.headers["content-type"] ?? "";
  const boundary = /boundary=([^;]+)/.exec(type)?.[1];
  if (boundary) return s.body.replaceAll(boundary, "BOUNDARY");
  // SigV2 signs in the body, with the time.
  if (s.body.includes("SignatureVersion=2"))
    return s.body.replace(/(Signature|Timestamp)=[^&]*/g, "$1=");
  try {
    return JSON.stringify(JSON.parse(s.body), (key, v) =>
      // A token made up for the call, so that a retry is not a second one.
      /token/i.test(key) && UUID.test(v)
        ? "a UUID"
        : v !== null && typeof v === "object" && !Array.isArray(v)
          ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
          : v,
    );
  } catch {
    return /form-urlencoded/.test(type)
      ? [...new URLSearchParams(s.body)].map(String).sort().join("&")
      : s.body;
  }
};

const differences = (ours: Sent, theirs: Sent): string[] => {
  const out: string[] = [];
  const say = (what: string, a: unknown, b: unknown) => {
    if (a !== b) out.push(`${what}:\n      blood  ${String(a)}\n      effect ${String(b)}`);
  };
  say("method", ours.method, theirs.method);
  const urlOf = (u: string): string => {
    if (!URL.canParse(u)) return u;
    const url = new URL(u);
    return `${url.origin}${url.pathname}?${[...url.searchParams]
      .map(([k, v]) => `${k}=${v}`)
      .sort()
      .join("&")}`;
  };
  say("url", urlOf(ours.url), urlOf(theirs.url));
  const swapped =
    /grpc-web/.test(ours.headers["content-type"] ?? "") &&
    !/grpc-web/.test(theirs.headers["content-type"] ?? "");
  for (const name of new Set([...Object.keys(ours.headers), ...Object.keys(theirs.headers)])) {
    if (IGNORED.has(name)) continue;
    // Blood's native gRPC is recorded as gRPC-Web, see `runTests`.
    if (swapped && (name === "te" || name === "x-grpc-web")) continue;
    let [a, b] = [ours.headers[name], theirs.headers[name]];
    if (name === "content-type") {
      // A request without a body needs none.
      if (theirs.body === "" && ours.body === "") continue;
      [a, b] = [a, b].map((v) =>
        v
          ?.replace(/;.*/, "")
          .replace(/^application\/grpc-web(\+proto)?$/, "application/grpc")
          .trim(),
      );
    }
    if (VARIES.test(name) && a !== undefined && b !== undefined && ours.method === theirs.method) {
      if (name !== "authorization" || /Signature|TC3/.test(a)) continue;
    }
    say(`header ${name}`, a, b);
  }
  say("body", bodyOf(ours), bodyOf(theirs));
  // Read as JSON the two are the same number, but not to every server.
  if (/json|^$/.test(ours.headers["content-type"] ?? ""))
    say("whole numbers", /[:[,]-?\d+\.0[,}\]]/.exec(ours.body)?.[0], undefined);
  return out;
};

/** Whether two messages are one, up to the space around them. */
const sameWords = (a: string, b: string): boolean => a.trim() === b.trim();

/** The names both languages give an error. */
const nameOf = (name: string, status: number): string =>
  name.endsWith("ParseError")
    ? "ParseError"
    : name.startsWith("Unknown") || name === "SlackHttpError"
      ? status >= 500 && status !== 501 && status !== 505
        ? "InternalServerError"
        : "Unknown"
      : name.replace(/Shape$/, "");

const compareReplies = async (
  sdk: BloodSdk,
  name: string,
  env: Record<string, string>,
  picked: readonly Sample[],
): Promise<string[]> => {
  // One operation of each service, the one with most errors of its own.
  const chosen = new Map<string, Sample>();
  for (const s of picked) {
    if (s.streams) continue;
    const had = chosen.get(s.module);
    if (!had || s.errors.length > had.errors.length) chosen.set(s.module, s);
  }
  const samples = [...chosen.values()].slice(0, 6);
  // Each member its code reads a message or a code from, wherever a body can have it.
  const own = sdk.graphql
    ? []
    : errorWords(sdk.src).flatMap((w) => [
        json(400, { [w]: "zw" }),
        json(400, { [w]: ["zw"] }),
        json(400, { error: { [w]: "zw" } }),
        json(400, { errors: [{ [w]: "zw" }] }),
        json(400, { [w]: "zw", message: "zm" }),
      ]);
  const manifest = readFileSync(path.join(repo, "blood", sdk.name, "package.blood"), "utf8");
  const replies = manifest.includes("distilled.grpc")
    ? GRPC_REPLIES
    : [...REPLIES, ...own, ...(OWN_REPLIES[sdk.name] ?? [])];
  uncompiled.clear();
  const said = runTests(sdk.name, samples, (grpc, client) =>
    replyTestsOf(sdk.name, name, client, env, samples, replies, grpc),
  );
  const ours = new Map(
    [...said.matchAll(/^.*?@@(\d+) (\d+) (\[.*\])\s*$/gm)].map((m) => [
      `${m[1]} ${m[2]}`,
      JSON.parse(m[3]) as End,
    ]),
  );
  const lines: string[] = [];
  if (ours.size === 0) {
    const why = said.split("\n").find((l) => l.startsWith("refused") || l.includes("rejected"));
    console.log(`${sdk.name}: could not compare: ${(why ?? said).slice(0, 400)}`);
    return ["no call ended"];
  }
  for (const i of [...uncompiled].slice(0, 5))
    console.log(said.split("\n").find((l) => l.startsWith("refused") && l.includes(`.${i} `)));
  let same = 0;
  for (const [i, s] of samples.entries()) {
    for (const [n, reply] of replies.entries()) {
      const mine = ours.get(`${i} ${n}`);
      const theirs = (await effectSends(sdk, env, s, reply)) as End;
      const a = mine && [nameOf(mine[0], reply.status), mine[1]];
      const b = [nameOf(theirs[0], reply.status), theirs[1]];
      // The TypeScript class can keep its text in other fields.
      const parsed =
        theirs[1] === "" || a?.[0] === "ParseError" || b[0] === "ParseError" || a?.[0] === "ok";
      // Blood decodes a success into its type, where the Effect SDK can hand over another body.
      // It also reads an XML failure of a JSON service, which none sends.
      // An AWS failure that can't be read is unknown to one, and a parse error to the other.
      const more =
        sdk.name === "aws" &&
        mine !== undefined &&
        /^(Unknown|ParseError)$/.test(theirs[0]) &&
        /^(Unknown|ParseError)$/.test(mine[0]);
      // Neither sends an input that no request can carry.
      const refused = a?.[0] === "other" && b[0] === "InvalidInput";
      const typed = more || refused || (b[0] === "ok" && a?.[0] === "ParseError");
      if (typed || (a?.[0] === b[0] && (parsed || sameWords(a[1], b[1])))) same++;
      else
        lines.push(
          `  ${s.operation}: ${reply.status} ${reply.body.slice(0, 90)}`,
          `      blood  ${mine?.join(": ")}`,
          `      effect ${theirs.join(": ")}`,
        );
    }
  }
  console.log(`${sdk.name}: ${same} of ${samples.length * replies.length} responses read the same`);
  if (lines.length) console.log(lines.join("\n"));
  return lines;
};

/** What Blood's `std.sys.Random.Fixed` draws: SplitMix64 from 0, the high byte of a word first. */
const fixedRandom = (into: Uint8Array): Uint8Array => {
  const mask = (1n << 64n) - 1n;
  let state = 0n;
  for (let at = 0; at < into.length; at += 8) {
    state = (state + 0x9e3779b97f4a7c15n) & mask;
    let z = state;
    z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & mask;
    z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & mask;
    z ^= z >> 31n;
    for (let i = 0; i < 8 && at + i < into.length; i++)
      into[at + i] = Number((z >> BigInt(56 - i * 8)) & 0xffn);
  }
  return into;
};
crypto.default.randomBytes = ((n: number) =>
  Buffer.from(fixedRandom(new Uint8Array(n)))) as typeof crypto.randomBytes;
syncBuiltinESMExports();

// Both SDKs sign at the start of 1970 and draw the same bytes, so that signatures can be compared.
Date.now = () => 0;
const RealDate = Date;
globalThis.Date = class extends RealDate {
  constructor(...at: any[]) {
    super(...((at.length ? at : [0]) as [number]));
  }
} as DateConstructor;
globalThis.crypto.getRandomValues = (<T extends ArrayBufferView>(into: T): T => {
  fixedRandom(new Uint8Array(into.buffer, into.byteOffset, into.byteLength));
  return into;
}) as typeof globalThis.crypto.getRandomValues;

let bad = 0;
for (const arg of process.argv.slice(2).filter((a) => !a.startsWith("--"))) {
  const [pkg, ...services] = arg.split("/");
  // With `--samples=dir` a package is generated once, for every mode that is run on it.
  const kept = process.argv.find((a) => a.startsWith("--samples="))?.slice("--samples=".length);
  const dir = kept ?? mkdtempSync(path.join(tmpdir(), "blood-samples-"));
  mkdirSync(dir, { recursive: true });
  try {
    const sdk = bloodSdks(repo).find((s) => s.name === pkg);
    if (sdk === undefined) throw new Error("no SDK has that name");
    if (!existsSync(path.join(dir, `${pkg}.json`))) {
      const run = spawnSync(
        process.execPath,
        [
          "--conditions=bun",
          "--max-old-space-size=12000",
          path.join(repo, "scripts/generate-blood.ts"),
          pkg,
        ],
        {
          encoding: "utf8",
          maxBuffer: 1 << 28,
          // oxlint-disable-next-line node/no-process-env -- the child runs in this environment
          env: {
            ...process.env,
            BLOOD_SAMPLES: dir,
            BLOOD_SAMPLES_LEAST: process.argv.includes("--least") ? "1" : "",
          },
        },
      );
      if (run.status !== 0) throw new Error(run.stderr.slice(0, 2000));
    }
    const made: {
      name: string;
      env: Record<string, string>;
      ways: Record<string, string>[];
      settings: Record<string, string>[];
      samples: Sample[];
    } = JSON.parse(readFileSync(path.join(dir, `${pkg}.json`), "utf8"));
    const env = ENV[pkg] ?? made.env;
    if (sdk.graphql) {
      // A root that returns an object takes the type to select.
      const source = readFileSync(path.join(repo, "blood", pkg, "operations.blood"), "utf8");
      const generic = new Set([...source.matchAll(/^pub fn (\S+)<T: /gm)].map((m) => m[1]));
      // A mutation is never retried, so what one reply becomes shows in it.
      const once = new Set(
        [...source.matchAll(/^priv const \w+: Vec<distilled\.Spec> = [^]*?^pub fn ([\w#]+)/gm)]
          .filter((m) => m[0].includes('.Str("mutation")'))
          .map((m) => m[1]),
      );
      if (process.argv.includes("--responses"))
        made.samples = made.samples.filter((s) => once.has(/\.([\w#]+)\(/.exec(s.call)![1]));
      for (const s of made.samples)
        s.call = s.call.replace(/^\w+\.((?:r#)?\w+)\(/, (called, fn: string) =>
          generic.has(fn) ? `${called.slice(0, -1)}<std.json.Value>(` : called,
        );
    }
    // ACME's calls are sent to a URL the CA gave out.
    if (pkg === "acme")
      made.samples = JSON.parse(
        JSON.stringify(made.samples).replaceAll("url a/b&c", "https://ca.example.com/a/b?c=%2F"),
      );
    const only = process.argv
      .find((a) => a.startsWith("--only="))
      ?.slice(7)
      .split(",");
    if (only) made.samples = made.samples.filter((s) => only.includes(s.operation));
    if (services.length)
      made.samples = made.samples.filter((s) => services.includes(path.basename(s.module, ".ts")));
    const picked: Sample[] = [];
    const seen = new Set<string>();
    // One of each module first: modules can differ in where they are sent.
    const modules = new Set<string>();
    const [firsts, rest] = [[] as Sample[], [] as Sample[]];
    for (const s of made.samples) {
      if (modules.size < LIMIT / 2 && !modules.has(s.module)) {
        modules.add(s.module);
        firsts.push(s);
      } else rest.push(s);
    }
    for (const s of [...firsts, ...rest]) {
      if (picked.length >= LIMIT) break;
      if (seen.has(s.signature) && !firsts.includes(s)) continue;
      seen.add(s.signature);
      picked.push(s);
    }
    // Then a spread of the others.
    const left = made.samples.filter((s) => !picked.includes(s));
    const step = Math.max(1, Math.floor(left.length / Math.max(1, LIMIT - picked.length)));
    for (let i = 0; i < left.length && picked.length < LIMIT; i += step) picked.push(left[i]);
    uncompiled.clear();
    if (process.argv.includes("--sign-ins")) {
      // One call with each of the client's other sign-ins, and every request it takes.
      const call = made.samples.filter((s) => !s.streams).slice(0, 1);
      for (const env of made.ways) {
        const theirs: Sent[] = [];
        const ended = await effectSends(sdk, env, call[0], undefined, theirs);
        const mine = [...bloodSends(pkg, made.name, env, call, true).values()];
        const found =
          mine.length === theirs.length && mine.length > 0
            ? mine.flatMap((m, i) =>
                // That a token request asks for JSON changes nothing.
                differences(m, theirs[i]).filter(
                  (d) => i === mine.length - 1 || !d.startsWith("header accept"),
                ),
              )
            : [
                `blood sent ${mine.length} requests, effect ${theirs.length}`,
                JSON.stringify(ended).slice(0, 300),
              ];
        if (found.length) bad++;
        console.log(
          `${arg} by ${Object.keys(env).join(", ")}: ${found.length ? "differs" : "the same"}`,
        );
        for (const f of found) console.log(`    ${f}`);
      }
      continue;
    }
    if (process.argv.includes("--settings")) {
      // Calls of a few services with each variable that can be left out.
      const calls = [...new Map(made.samples.map((s) => [s.module, s])).values()]
        .filter((s) => !s.streams)
        .slice(0, 6);
      const cases = made.settings.flatMap((env) => calls.map((s) => ({ ...s, env })));
      if (cases.length === 0) {
        console.log(`${arg}: no settings`);
        continue;
      }
      const mine = bloodSends(pkg, made.name, env, cases);
      const lines: string[] = [];
      let same = 0;
      for (const [i, s] of cases.entries()) {
        const theirs = await effectSends(sdk, s.env, s);
        const ours = mine.get(i);
        const found =
          typeof theirs === "string" || Array.isArray(theirs)
            ? ours
              ? [`effect ${JSON.stringify(theirs).slice(0, 200)}`]
              : []
            : ours
              ? differences(ours, theirs as Sent)
              : ["blood sent nothing"];
        if (found.length === 0) same++;
        else {
          const set = Object.entries(s.env).filter(([k, v]) => made.env[k] !== v);
          lines.push(
            `  ${s.operation} (${s.module}) with ${set.map((e) => e.join("=")).join(" ")}`,
          );
          for (const f of found) lines.push(`    ${f}`);
        }
      }
      if (lines.length) bad++;
      console.log(`${arg}: ${same} of ${cases.length} the same with other settings`);
      if (lines.length) console.log(lines.join("\n"));
      continue;
    }
    if (process.argv.includes("--logs")) {
      if (!compareLogs(sdk, made.name, env, picked)) bad++;
      continue;
    }
    if (process.argv.includes("--spans")) {
      if (!(await compareSpans(sdk, made.name, env, picked))) bad++;
      continue;
    }
    if (process.argv.includes("--pages")) {
      if (!(await comparePages(sdk, made.name, env, made.samples))) bad++;
      continue;
    }
    if (BODIES) {
      if (!(await compareBodies(sdk, made.name, env, made.samples))) bad++;
      continue;
    }
    if (RESPONSES) {
      const lines = await compareReplies(sdk, made.name, env, picked);
      if (lines.length) bad++;
      continue;
    }
    const ours = bloodSends(pkg, made.name, env, picked);
    if (ours.size === 0) throw new Error("no Blood call was sent");
    let same = 0;
    const lines: string[] = [];
    for (const [i, s] of picked.entries()) {
      const theirs = (await effectSends(sdk, env, s)) as Sent | string;
      const mine = ours.get(i);
      const found =
        // Neither sends an input that no request can carry.
        mine === undefined &&
        !uncompiled.has(i) &&
        typeof theirs === "string" &&
        /"InvalidInput"|"EndpointError"/.test(theirs)
          ? []
          : typeof theirs === "string"
            ? [`effect ${theirs}`]
            : mine === undefined
              ? ["blood sent nothing"]
              : differences(mine, theirs);
      if (found.length === 0) same++;
      else lines.push(`  ${s.operation} (${s.module})`, ...found.map((f) => `    ${f}`));
    }
    if (lines.length) bad++;
    console.log(`${arg}: ${same} of ${picked.length} the same`);
    if (lines.length) console.log(lines.join("\n"));
  } catch (e) {
    bad++;
    console.log(`${arg}: could not compare: ${e instanceof Error ? e.message : String(e)}`);
  } finally {
    if (kept === undefined) rmSync(dir, { recursive: true, force: true });
  }
}
process.exit(bad ? 1 : 0);
