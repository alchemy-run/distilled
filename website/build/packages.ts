/**
 * The published `@distilled.cloud/*` catalogue, read from
 * `packages/*\/package.json` at build time.
 */

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

export interface Pkg {
  /** npm name, e.g. `@distilled.cloud/aws`. */
  readonly name: string;
  /** `packages/<dir>`. */
  readonly dir: string;
  /** Name without the scope. */
  readonly short: string;
  readonly version: string;
}

export const readPackages = async (packagesDir: string): Promise<Pkg[]> => {
  const entries = await readdir(packagesDir, { withFileTypes: true });
  const packages: Pkg[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const pkgPath = join(packagesDir, entry.name, "package.json");
    let pkg: {
      name?: unknown;
      version?: unknown;
      private?: unknown;
      distilled?: { renamedTo?: unknown };
    };
    try {
      pkg = JSON.parse(await readFile(pkgPath, "utf8"));
    } catch {
      continue;
    }
    if (pkg.private === true || pkg.distilled?.renamedTo !== undefined) continue;
    if (typeof pkg.name !== "string" || !pkg.name.startsWith("@distilled.cloud/")) {
      continue;
    }
    packages.push({
      name: pkg.name,
      dir: entry.name,
      short: pkg.name.replace("@distilled.cloud/", ""),
      version: typeof pkg.version === "string" ? pkg.version : "",
    });
  }
  packages.sort((a, b) => a.name.localeCompare(b.name));
  return packages;
};

/**
 * Catalogue grouping, keyed by `packages/<dir>`. Anything not listed lands in
 * "More", so a new package never breaks the build; add it here when it ships.
 */
export const GROUPS: ReadonlyArray<readonly [string, ReadonlyArray<string>]> = [
  [
    "Clouds",
    [
      "aws",
      "azure",
      "google",
      "cloudflare",
      "bunny",
      "digitalocean",
      "hetzner",
      "ovh",
      "hostinger",
      "stackit",
      "scaleway",
      "tencentcloud",
      "yandex-cloud",
    ],
  ],
  [
    "Platforms",
    [
      "vercel",
      "railway",
      "render",
      "fly-io",
      "modal",
      "namespacelabs",
      "daytona",
      "e2b",
      "instabox",
      "agent37",
      "steel",
      "browserbase",
      "limrun",
      "boat-dev",
      "boxd",
      "cubicle",
      "sproutboat",
      "coolify",
      "dokploy",
      "clowder",
      "expo",
      "app-store-connect",
      "kubernetes",
      "docker",
      "argocd",
      "celld",
      "rivet",
      "remote",
      "tailscale",
      "netbird",
      "unifi",
      "technitium",
      "proxmox",
      "mux",
      "shotstack",
    ],
  ],
  [
    "Data",
    [
      "neon",
      "supabase",
      "planetscale",
      "prisma",
      "s2",
      "s3",
      "dropbox",
      "iceberg",
      "starburst-galaxy",
      "turso",
      "motherduck",
      "clickhouse-cloud",
      "tinybird",
      "convex",
      "xata",
      "mongodb-atlas",
      "redis-cloud",
      "elasticsearch",
      "opensearch",
      "meilisearch",
      "typesense",
      "turbopuffer",
      "hydradb",
      "surrealdb",
      "surrealdb-cloud",
      "spacetimedb",
      "archil",
    ],
  ],
  ["Identity", ["auth0", "better-auth", "clerk", "workos", "okta", "microsoft", "verified-inc"]],
  ["Secrets & certificates", ["onepassword", "doppler", "infisical", "unkey", "acme", "zerossl"]],
  [
    "Payments",
    [
      "stripe",
      "adyen",
      "paypal",
      "plaid",
      "coinbase",
      "coinflow",
      "polymarket",
      "kalshi",
      "questrade",
      "mercury",
      "polar",
      "whop",
      "gusto",
      "revenuecat",
      "mollie",
    ],
  ],
  [
    "Observability",
    [
      "datadog",
      "sentry",
      "axiom",
      "grafana",
      "chronosphere",
      "posthog",
      "launchdarkly",
      "growthbook",
      "vanta",
      "runreveal",
      "braintrust",
    ],
  ],
  [
    "Messaging & support",
    [
      "slack",
      "discord",
      "telegram",
      "viber",
      "bluesky",
      "dev-to",
      "hashnode",
      "mastodon",
      "twitch",
      "x",
      "meta",
      "linkedin",
      "tiktok",
      "pinterest",
      "snapchat",
      "line",
      "resend",
      "wechat",
      "intercom",
      "zendesk",
      "customerio",
      "mailchimp",
    ],
  ],
  [
    "Developer tools",
    [
      "github",
      "gitlab",
      "bitbucket",
      "jira",
      "confluence",
      "forgejo",
      "circleci",
      "entire",
      "npm",
      "clawhub",
      "mcp-registry",
      "linear",
      "multica",
      "temporal",
      "inngest",
      "trigger-dev",
      "n8n",
      "seqera",
      "huggingface",
      "anthropic",
      "openai",
      "openrouter",
      "typesafe-ai",
      "exa",
      "keenable",
      "nanocode",
      "opencode",
      "acp",
      "codex",
      "rex",
      "executor",
      "radar",
    ],
  ],
  [
    "Business & analytics",
    [
      "notion",
      "attio",
      "squarespace",
      "shopify",
      "porkbun",
      "metabase",
      "apache-superset",
      "tiktok-business",
      "microsoft-ads",
      "reddit",
      "verified",
      "ticketco",
    ],
  ],
];

/** Extra words the catalogue filter matches on, keyed by `packages/<dir>`. */
export const SEARCH_HINTS: Record<string, string> = {
  rex: "superlogical terminal multiplexer sessions tabs panes agents websocket events",
  codex: "openai codex app-server coding agent json-rpc threads turns approvals",
  acp: "agent client protocol json-rpc coding agents editors claude codex gemini zed",
  ticketco: "ticketing events tickets reservations bookings box office season passes",
  runreveal: "security siem logs detections investigations alerts clickhouse",
  mux: "video streaming live hls playback analytics",
  seqera: "nextflow tower pipelines workflows bioinformatics hpc batch",
  n8n: "workflow automation executions credentials data tables low-code",
  telegram: "bot api messaging chat groups channels forum topics",
  viber: "bot api messaging chat channels posts broadcast webhook callbacks",
  bluesky: "at protocol atproto xrpc lexicon social posts feeds chat",
  "dev-to": "dev.to dev forem community articles blog publishing comments organizations",
  hashnode: "blog publishing articles drafts graphql developer community",
  mastodon: "fediverse activitypub social statuses toots timelines notifications",
  twitch: "helix live streaming chat eventsub clips moderation",
  x: "twitter tweets posts social media direct messages ads marketing api campaigns line items funding instruments analytics creatives cards audiences catalogs lead generation conversions oauth1 x money x pay payments checkout refunds payouts",
  pinterest: "pins boards social media ads analytics catalogs",
  snapchat:
    "snap ads marketing api campaigns ad squads creatives audiences public profile stories spotlight conversions capi pixel",
  verified: "e-signature esign envelopes signing aml kyc compliance bankid",
  "verified-inc":
    "verified.inc identity verification kyc 1-click signup verify phone otp sms health insurance eligibility",
  line: "messaging api bot chat official account rich menu liff audiences insight",
  wechat: "weixin mp official accounts platform drafts publishing media comments messages china",
  meta: "facebook instagram threads whatsapp ads marketing graph api campaigns pages messenger insights audiences messaging posts",
  linkedin:
    "social posts pages organizations community management marketing ads campaigns analytics rest.li",
  tiktok:
    "tiktok open api v2 content posting video photo upload display api user info oauth login kit data portability research commercial content",
  "tiktok-business":
    "tiktok marketing api ads campaigns reporting business center audiences pixels catalogs",
  reddit:
    "reddit advertising marketing api campaigns ad groups ads reporting audiences pixels catalogs conversions",
  "app-store-connect":
    "apple ios macos apps testflight builds xcode cloud in-app purchases subscriptions reviews provisioning game center sales reports",
  neon: "postgres serverless",
  braintrust: "ai observability evals traces prompts datasets experiments llm proxy",
  circleci: "ci cd continuous integration pipelines workflows jobs builds orbs runners",
  clawhub: "openclaw skills plugins templates registry catalog packages",
  "mcp-registry": "model context protocol mcp servers registry catalog directory discovery",
  supabase: "postgres auth storage",
  planetscale: "mysql postgres",
  prisma: "postgres",
  s2: "streams durable log",
  s3: "aws object storage buckets r2 tigris minio s3-compatible",
  iceberg: "apache rest catalog lakehouse tables basin polaris",
  "starburst-galaxy": "trino sql query engine data lake",
  motherduck: "duckdb warehouse analytics dives flights",
  turso: "sqlite libsql",
  "clickhouse-cloud": "olap analytics clickpipes clickstack postgres",
  tinybird: "clickhouse olap analytics real-time events api endpoints",
  hydradb: "ai agent memory context retrieval rag knowledge graph",
  convex: "reactive backend database functions",
  xata: "postgres",
  "redis-cloud": "redis cache",
  "surrealdb-cloud": "surreal earth clusters instances surrealql database",
  "mongodb-atlas": "mongo document",
  opensearch: "search elasticsearch aws amazon serverless aoss knn vector",
  archil: "disks storage s3 filesystem",
  dropbox:
    "file storage sync files folders upload download sharing shared links paper team business",
  aws: "s3 lambda dynamodb sqs iam ec2 smithy",
  stackit: "schwarz german cloud iaas",
  scaleway: "french cloud iaas instances kubernetes serverless scw",
  google: "gcp cloud compute storage discovery workspace gmail drive calendar youtube ads",
  azure: "microsoft arm",
  tencentcloud: "tencent qcloud cvm vpc tke lighthouse dnspod",
  cloudflare: "workers r2 kv d1",
  bunny:
    "bunny.net bunnycdn cdn pull zones edge storage dns stream video edge scripting magic containers database shield waf",
  github: "git repos actions",
  gitlab: "git repos merge requests pipelines ci cd runners issues",
  bitbucket: "git repos pull requests pipelines atlassian",
  jira: "issues projects jql agile atlassian",
  confluence: "wiki pages spaces docs atlassian",
  forgejo: "git gitea",
  executor: "mcp agents apps tools self-hosted",
  npm: "registry packages publish javascript node trusted publishing",
  linear: "issues project management",
  shopify: "ecommerce store admin graphql webhooks metafields metaobjects",
  multica: "ai coding agents issues task board squads skills runtimes self-hosted",
  auth0: "auth oidc",
  clerk: "auth users platform applications",
  attio: "crm records companies people deals lists pipelines notes tasks",
  workos: "auth sso",
  okta: "auth sso",
  microsoft: "graph entra azure ad active directory microsoft 365 office",
  "microsoft-ads": "bing ads advertising campaigns keywords reporting bulk ppc marketing",
  "better-auth": "auth sessions self-hosted",
  onepassword: "secrets 1password connect events audit users partnership",
  doppler: "secrets env",
  infisical: "secrets env",
  unkey: "api keys",
  acme: "certificates tls lets encrypt",
  zerossl: "certificates tls eab",
  stripe: "payments billing",
  adyen: "payments",
  paypal: "payments",
  mollie: "payments checkout refunds ideal",
  plaid: "banking",
  coinbase: "crypto",
  coinflow: "payments payouts checkout stablecoin crypto",
  polymarket: "prediction markets crypto order book clob trading",
  kalshi: "prediction markets event contracts perpetuals perps trading cftc",
  questrade: "brokerage trading stocks options market data canada",
  radar:
    "location geofencing geocoding maps routing tracking trips beacons fraud geo-compliance geolocation token",
  mercury: "banking",
  polar: "payments open source",
  whop: "payments",
  gusto: "payroll",
  revenuecat: "in-app purchases subscriptions entitlements",
  datadog: "metrics logs",
  sentry: "errors tracing",
  axiom: "logs otel",
  grafana: "dashboards grafana.com stacks access policies tokens gcom",
  posthog: "analytics flags",
  launchdarkly: "feature flags",
  growthbook: "feature flags",
  resend: "email",
  customerio: "email messaging",
  intercom: "support chat",
  zendesk: "support tickets",
  temporal: "workflows",
  inngest: "workflows queues",
  "trigger-dev": "jobs workflows",
  huggingface: "ai models",
  nanocode: "coding agent runner sessions turns events subagents",
  anthropic: "claude ai llm messages managed agents sessions environments",
  openai: "gpt chatgpt ai llm responses chat completions embeddings images whisper realtime agents",
  openrouter: "ai llm models gateway router chat completions providers",
  "typesafe-ai": "ai llm inference",
  exa: "ai web search crawl contents answer websets agents",
  keenable: "ai web search fetch monitors time machine agents x402",
  "fly-io": "machines",
  modal: "ai gpu",
  namespacelabs: "namespace nsc compute devbox ci runners",
  daytona: "sandboxes dev environments agents code execution computer use",
  e2b: "sandboxes agents code interpreter firecracker",
  instabox: "sandboxes virtual machines microvm remote development agents",
  agent37: "sandboxes agents instances hermes claude code harness",
  steel: "headless browsers agents scraping captcha",
  browserbase: "headless browsers agents scraping stagehand playwright",
  limrun: "ios android simulator emulator xcode gradle macos devices mobile testing",
  "boat-dev": "sandboxes agents ascii",
  boxd: "sandboxes agents microvms linux machines",
  cubicle: "sandboxes agents virtual machines vms linux boxes",
  sproutboat: "deploy apps workers builds secrets domains d1 r2",
  celld: "workers runtime nodes",
  rivet: "actors durable objects",
  dokploy: "paas self-hosted deploy docker compose traefik",
  clowder: "paas self-hosted deploy docker compose uncloud kubernetes buckets s3",
  kubernetes: "k8s",
  proxmox: "pve virtualization vms lxc qemu kvm containers self-hosted",
  expo: "eas react native builds push notifications",
  notion: "docs wiki pages databases blocks",
  entire: "git forge agents sessions trails checkpoints",
  porkbun: "domains dns",
  hetzner: "servers",
  ovh: "servers",
  hostinger: "hosting",
  metabase: "bi dashboards",
  "apache-superset": "bi dashboards",
  modrinth: "minecraft mods",
  tailscale: "vpn wireguard tailnet zero trust",
  "yandex-cloud": "yandex cloud compute vpc kubernetes postgresql serverless",
  netbird: "vpn wireguard zero trust mesh",
  unifi:
    "ubiquiti unifi network protect innerspace mobility site manager wifi cameras switches access points firewall vlan hotspot",
  technitium: "dns server zones records self-hosted",
  shotstack: "video editing render media ingest serve cdn ai generation",
  core: "runtime shared",
};

export interface PackageGroup {
  readonly title: string;
  readonly packages: ReadonlyArray<Pkg>;
}

export const groupPackages = (packages: ReadonlyArray<Pkg>): PackageGroup[] => {
  const byDir = new Map(packages.map((pkg) => [pkg.dir, pkg]));
  const placed = new Set<string>();
  const groups: PackageGroup[] = [];
  for (const [title, dirs] of GROUPS) {
    const members: Pkg[] = [];
    for (const dir of dirs) {
      const pkg = byDir.get(dir);
      if (!pkg || placed.has(dir)) continue;
      members.push(pkg);
      placed.add(dir);
    }
    members.sort((a, b) => a.name.localeCompare(b.name));
    if (members.length > 0) groups.push({ title, packages: members });
  }
  const rest = packages.filter((pkg) => !placed.has(pkg.dir));
  if (rest.length > 0) groups.push({ title: "More", packages: rest });
  return groups;
};
