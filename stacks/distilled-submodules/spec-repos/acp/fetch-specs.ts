#!/usr/bin/env node
/**
 * Mirrors the Agent Client Protocol (ACP) schema into ../specs/.
 *
 * ACP publishes one JSON Schema per protocol version in
 * agentclientprotocol/agent-client-protocol, released under `schema-v1.*`
 * tags. The mirror takes the latest non-prerelease `schema-v1.*` release, so
 * unreleased changes on `main` and the v2 prereleases stay out. Only the 2
 * files the distilled acp generator reads are downloaded, straight from
 * raw.githubusercontent.com; the upstream repository is never cloned.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/schema.json   schema/v1/schema.json: every message and type
 *   ../specs/meta.json     schema/v1/meta.json: the method names
 *   ../specs/release.json  the release tag the two came from
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

const REPO = "agentclientprotocol/agent-client-protocol";
const TAG_PREFIX = "schema-v1.";
const SPECS_DIR = "../specs";

mkdirSync(SPECS_DIR, { recursive: true });

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

async function fetchJson(url: string): Promise<any> {
  const response = await fetch(url, {
    headers: {
      "user-agent": "distilled.cloud-acp-spec-mirror",
      // Shared runners exhaust the unauthenticated API limit; the workflow sets GITHUB_TOKEN.
      ...(GITHUB_TOKEN && url.startsWith("https://api.github.com/")
        ? { authorization: `Bearer ${GITHUB_TOKEN}` }
        : {}),
    },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return await response.json();
}

async function latestTag(): Promise<string> {
  const url = `https://api.github.com/repos/${REPO}/releases?per_page=100`;
  const releases = (await fetchJson(url)) as Array<{
    tag_name: string;
    prerelease: boolean;
    draft: boolean;
  }>;
  const release = releases.find(
    (r) => r.tag_name.startsWith(TAG_PREFIX) && !r.prerelease && !r.draft,
  );
  if (release === undefined) throw new Error(`${url} lists no ${TAG_PREFIX}* release`);
  return release.tag_name;
}

async function main() {
  const tag = await latestTag();
  const raw = (path: string) => `https://raw.githubusercontent.com/${REPO}/${tag}/${path}`;

  console.log(`Fetching ${tag}...`);
  const schema = await fetchJson(raw("schema/v1/schema.json"));
  const meta = await fetchJson(raw("schema/v1/meta.json"));

  // A gutted response is still JSON; every message def carries `x-method`.
  const methods = Object.values(schema.$defs ?? {}).filter((def: any) => def?.["x-method"]);
  if (methods.length === 0) throw new Error(`${tag}: schema.json has no x-method defs`);
  if (typeof meta.agentMethods !== "object" || typeof meta.clientMethods !== "object") {
    throw new Error(`${tag}: meta.json has no agentMethods/clientMethods`);
  }

  await writeFile(`${SPECS_DIR}/schema.json`, JSON.stringify(schema, null, 2) + "\n");
  await writeFile(`${SPECS_DIR}/meta.json`, JSON.stringify(meta, null, 2) + "\n");
  await writeFile(`${SPECS_DIR}/release.json`, JSON.stringify({ tag }, null, 2) + "\n");
  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
