import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";
import type { ScaffoldFiles } from "./Scaffold.ts";

/**
 * The spec mirrors: one `distilled-mirror/spec-mirror-<mirrorId>` repository
 * per `packages/*` directory that consumes an API spec.
 *
 * Each mirror holds the spec files the package's generator reads and the
 * machinery to refresh them daily — and nothing else. That is the whole point:
 * several upstreams (github/rest-api-description at ~6.7 GB checked out,
 * kubernetes/kubernetes at ~1.5 GB, Azure/azure-rest-api-specs at tens of GB)
 * are submoduled today for a handful of files, and `specs:sync` at the repo
 * root materialises every one of them in full. A mirror replaces the submodule
 * with the subset, so cloning this monorepo stops being a multi-gigabyte
 * operation.
 *
 * The per-repository fetch script lives in `spec-repos/<package>/` (or the
 * entry's `source`). Each one is
 * written against ITS upstream — a raw file download, a sparse partial clone, a
 * REST endpoint, a GraphQL introspection — because the upstreams have nothing
 * in common. The shared scaffolding (workflow, tsconfig, gitignore) is in
 * `scaffold/`.
 */
export interface SpecRepo {
  /** Directory under `packages/` this mirror feeds. */
  readonly package: string;
  /**
   * Stable mirror identity when the package directory is renamed, or when the
   * package reads several mirrors. Defaults to package.
   */
  readonly mirror?: string;
  /**
   * Directory under `spec-repos/` that holds the fetch script, for a package
   * that reads several mirrors. Defaults to package.
   */
  readonly source?: string;
  /**
   * Why this mirror has no fetch machinery yet. A blocked mirror still gets
   * its repository — so its settings and state stay converged — but no
   * scaffold is committed, because there is nothing it could usefully fetch.
   */
  readonly blocked?: string;
}

/** Stable identity for repository and scaffold logical IDs. */
export const mirrorId = (specRepo: SpecRepo) => specRepo.mirror ?? specRepo.package;

/** Directory under `spec-repos/` that holds a mirror's fetch script. */
export const sourceDir = (specRepo: SpecRepo) => specRepo.source ?? specRepo.package;

/** Repository name for a mirror. */
export const repositoryName = (specRepo: SpecRepo) => `spec-mirror-${mirrorId(specRepo)}`;

export const SPEC_REPOS: readonly SpecRepo[] = [
  { package: "acme" },
  { package: "acp" },
  { package: "adyen" },
  // Agent37 publishes no machine-readable description; the mirror saves the
  // Markdown twins of the agent37.com/docs/agents-api pages.
  { package: "agent37" },
  { package: "anthropic" },
  { package: "apache-superset" },
  { package: "app-store-connect" },
  { package: "archil" },
  { package: "argocd" },
  { package: "attio" },
  { package: "auth0" },
  { package: "aws" },
  { package: "axiom" },
  { package: "azure" },
  { package: "bitbucket" },
  // Lexicon files from bluesky-social/atproto and bluesky-social/bsky.
  { package: "bluesky" },
  { package: "boat-dev" },
  { package: "boxd" },
  { package: "braintrust" },
  { package: "browserbase" },
  { package: "bunny" },
  // celld publishes no API description: its models are hand-written in
  // spec-repos/celld/models/ and shipped by the mirror.
  { package: "celld" },
  { package: "chronosphere" },
  { package: "circleci" },
  { package: "clawhub" },
  { package: "clerk" },
  { package: "clickhouse-cloud" },
  { package: "cloudflare" },
  { package: "clowder" },
  { package: "codex" },
  { package: "coinbase" },
  { package: "coinflow" },
  { package: "confluence" },
  { package: "convex" },
  { package: "coolify" },
  { package: "cubicle" },
  { package: "customerio" },
  { package: "datadog" },
  { package: "daytona" },
  { package: "dev-to" },
  { package: "digitalocean" },
  { package: "discord" },
  { package: "docker" },
  { package: "dokploy" },
  { package: "doppler" },
  { package: "dropbox" },
  { package: "e2b" },
  { package: "elasticsearch" },
  { package: "entire" },
  { package: "exa" },
  { package: "executor" },
  { package: "expo", mirror: "expo-eas" },
  { package: "fly-io" },
  { package: "forgejo" },
  { package: "github" },
  // GitLab's OpenAPI 3 description, from the gitlab-org/gitlab repository.
  { package: "gitlab" },
  { package: "google", mirror: "gcp" },
  { package: "grafana" },
  // grafana.com, the account API, is a separate description.
  { package: "grafana", mirror: "grafana-cloud", source: "grafana-cloud" },
  { package: "growthbook" },
  { package: "gusto" },
  { package: "hashnode" },
  { package: "hetzner" },
  { package: "hostinger" },
  { package: "huggingface" },
  { package: "hydradb" },
  { package: "iceberg" },
  { package: "infisical" },
  { package: "inngest" },
  { package: "instabox" },
  { package: "intercom" },
  { package: "jira" },
  { package: "kalshi" },
  { package: "keenable" },
  { package: "kubernetes" },
  { package: "launchdarkly" },
  { package: "limrun" },
  { package: "line" },
  { package: "linear" },
  // Markdown of the learn.microsoft.com/linkedin pages.
  { package: "linkedin" },
  { package: "mailchimp" },
  // Mastodon publishes no machine-readable description; the mirror saves the
  // Markdown source of the docs.joinmastodon.org method and entity pages.
  { package: "mastodon" },
  { package: "mcp-registry" },
  { package: "meilisearch" },
  { package: "mercury" },
  // Meta publishes each product's description on its own, so meta reads three.
  { package: "meta", mirror: "meta-business", source: "meta-business" },
  // Markdown twins of the developers.facebook.com/documentation/threads pages.
  { package: "meta", mirror: "meta-threads", source: "meta-threads" },
  { package: "meta", mirror: "whatsapp", source: "whatsapp" },
  { package: "metabase" },
  { package: "microsoft", mirror: "microsoft-graph" },
  // OpenAPI-generated v13 REST client from BingAds/BingAds-Python-SDK.
  { package: "microsoft-ads" },
  { package: "mongodb-atlas" },
  { package: "modal" },
  { package: "modrinth" },
  { package: "mollie" },
  // Multica publishes an OpenAPI document only for its Plugin API; the
  // mirror saves the official TypeScript client of its main REST API.
  { package: "multica" },
  { package: "motherduck" },
  { package: "mux" },
  { package: "n8n" },
  { package: "namespacelabs" },
  { package: "neon" },
  { package: "netbird" },
  { package: "notion" },
  { package: "npm" },
  { package: "okta" },
  { package: "onepassword" },
  { package: "openai" },
  { package: "opencode" },
  { package: "openrouter" },
  { package: "opensearch" },
  { package: "ovh" },
  { package: "paypal" },
  { package: "pinterest" },
  { package: "plaid" },
  { package: "planetscale" },
  { package: "polar" },
  { package: "polymarket" },
  { package: "porkbun" },
  { package: "posthog" },
  { package: "prisma", mirror: "prisma-postgres" },
  // Only the structure of Proxmox's schema; the fetch script drops its documentation text.
  { package: "proxmox" },
  // Questrade publishes no API description: the mirror transcribes its
  // documentation pages.
  { package: "questrade" },
  // Markdown twins of the docs.radar.com/api reference pages.
  { package: "radar" },
  { package: "railway" },
  { package: "reddit", mirror: "reddit-ads" },
  { package: "redis-cloud" },
  { package: "remote" },
  { package: "render" },
  { package: "resend" },
  { package: "revenuecat" },
  // A running Rex server describes its API; the mirror starts the stable one.
  { package: "rex" },
  { package: "rivet" },
  // RunReveal serves its OpenAPI document only to signed-in callers; the
  // mirror reads the copy embedded in its official CLI.
  { package: "runreveal" },
  { package: "s2" },
  { package: "scaleway" },
  { package: "sentry" },
  { package: "seqera" },
  { package: "shopify" },
  { package: "shotstack" },
  // Slack publishes no OpenAPI document; the mirror snapshots the JSON twins
  // of the docs.slack.dev reference pages.
  { package: "slack" },
  // Snap publishes an OpenAPI document only for the Conversions API (in its
  // Java business SDK); the Marketing and Public Profile APIs have none.
  { package: "snapchat" },
  { package: "spacetimedb" },
  { package: "sproutboat" },
  { package: "stackit" },
  { package: "squarespace" },
  { package: "starburst-galaxy" },
  { package: "steel" },
  { package: "stripe" },
  { package: "supabase" },
  { package: "surrealdb" },
  { package: "surrealdb-cloud" },
  { package: "tailscale" },
  { package: "technitium" },
  // Telegram publishes no machine-readable description; the mirror saves the
  // Markdown twins of the core.telegram.org/bots/api reference pages.
  { package: "telegram" },
  { package: "temporal" },
  { package: "tencentcloud" },
  // One OpenAPI document per component, listed by the Swagger UI page
  // ticketco.events/docs/api/index.html.
  { package: "ticketco" },
  // Structured HTML pages from developers.tiktok.com for TikTok Open API v2.
  { package: "tiktok" },
  { package: "tiktok-business" },
  { package: "tinybird" },
  { package: "trigger-dev" },
  { package: "turbopuffer" },
  { package: "turso" },
  { package: "twitch" },
  { package: "typesense" },
  { package: "unifi" },
  { package: "unkey" },
  { package: "vanta" },
  { package: "vercel" },
  { package: "verified" },
  // Markdown twins of the docs.verified.inc/reference/api pages (Verified Inc).
  { package: "verified-inc" },
  // Viber publishes no API description: the mirror transcribes the REST Bot
  // API and Channels Post API reference pages.
  { package: "viber" },
  // WeChat publishes no machine-readable description; the mirror saves the
  // Markdown twins of the Official Account API reference pages, in Chinese
  // and in English.
  { package: "wechat", mirror: "wechat-official-account" },
  { package: "whop" },
  { package: "workos" },
  // X API v2 OpenAPI plus Markdown twins of the docs.x.com/x-ads-api pages.
  { package: "x" },
  { package: "xata" },
  { package: "yandex-cloud" },
  { package: "zendesk" },
  { package: "zerossl" },
];

/** A scaffold file: where it is read from, and where it lands in the mirror. */
type ScaffoldEntry = readonly [source: string, target: string];

/**
 * Where each file in `scaffold/` lands in the mirror. `.meta/` holds the
 * machinery so that a consumer submoduling the repository sees `specs/` and
 * little else.
 *
 * Exported alongside {@link PER_REPO} so `scripts/specs.ts` can materialise a
 * local working copy with the identical layout: a `specs:local` tree that
 * differed from the deployed mirror would be testing something else.
 */
export const SHARED: readonly ScaffoldEntry[] = [
  ["gitignore", ".gitignore"],
  ["tsconfig.json", ".meta/tsconfig.json"],
  ["report-issues.ts", ".meta/report-issues.ts"],
  ["update-specs.yml", ".github/workflows/update-specs.yml"],
];

/** Where each file in `spec-repos/<package>/` lands in the mirror. */
export const PER_REPO: readonly ScaffoldEntry[] = [
  ["fetch-specs.ts", ".meta/fetch-specs.ts"],
  ["package.json", ".meta/package.json"],
  ["readme.md", "readme.md"],
];

/**
 * Hand-written models a mirror ships verbatim, for an API with no published
 * description: every file in `spec-repos/<package>/models/` lands in the
 * mirror's `.meta/models/`, and the mirror's fetch script copies them into
 * `specs/`. Editing a model is then an ordinary PR here, and the package
 * still reads it through its submodule like every other spec.
 */
export const MODELS: ScaffoldEntry = ["models", ".meta/models"];

/**
 * Read the file set for every mirror off disk, keyed by repository name.
 *
 * Reading at deploy time rather than importing keeps the fetch scripts as
 * ordinary files: they target Node and each mirror's own dependencies, so
 * they are deliberately outside this stack's TypeScript program.
 */
export const loadScaffolds = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;

  const read = (...segments: string[]) =>
    fs.readFileString(path.join(import.meta.dirname, ...segments));

  const shared: Record<string, string> = {};
  for (const [source, target] of SHARED) {
    shared[target] = yield* read("scaffold", source);
  }

  const scaffolds: Record<string, ScaffoldFiles> = {};
  for (const specRepo of SPEC_REPOS) {
    if (specRepo.blocked !== undefined) continue;
    const files: Record<string, string> = { ...shared };
    for (const [source, target] of PER_REPO) {
      files[target] = yield* read("spec-repos", sourceDir(specRepo), source);
    }
    const models = path.join(import.meta.dirname, "spec-repos", sourceDir(specRepo), MODELS[0]);
    if (yield* fs.exists(models)) {
      for (const name of (yield* fs.readDirectory(models)).sort()) {
        files[`${MODELS[1]}/${name}`] = yield* read(
          "spec-repos",
          sourceDir(specRepo),
          MODELS[0],
          name,
        );
      }
    }
    scaffolds[repositoryName(specRepo)] = files;
  }
  return scaffolds;
}).pipe(Effect.orDie);
