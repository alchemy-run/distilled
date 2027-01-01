#!/usr/bin/env node
/**
 * Mirrors the Agent Client Protocol (ACP) schemas into ../specs/: v1, and
 * v2 under ../specs/v2/.
 *
 * ACP publishes one JSON Schema per protocol version in
 * agentclientprotocol/agent-client-protocol, released under `schema-v1.*`
 * and `schema-v2.*` tags. The mirror takes the latest release of each, so
 * unreleased changes on `main` stay out. For v1 that is never a prerelease;
 * v2 has only prereleases so far. Only the 2 files of each version the
 * distilled acp generator reads are downloaded, straight from
 * raw.githubusercontent.com; the upstream repository is never cloned.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/schema.json   schema/v1/schema.json: every message and type
 *   ../specs/meta.json     schema/v1/meta.json: the method names
 *   ../specs/release.json  the release tag the two came from
 *   ../specs/v2/           the same three files, from schema/v2/
 *
 * Both versions are fetched and checked first; only then is anything written,
 * so a failed fetch leaves the mirror as it was.
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

const REPO = "agentclientprotocol/agent-client-protocol";
const VERSIONS = [
  { version: "v1", dir: "../specs", prerelease: false },
  { version: "v2", dir: "../specs/v2", prerelease: true },
];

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

interface Release {
  readonly tag_name: string;
  readonly prerelease: boolean;
  readonly draft: boolean;
}

async function fetchVersion(releases: Release[], version: string, prerelease: boolean) {
  const prefix = `schema-${version}.`;
  const release = releases.find(
    (r) => r.tag_name.startsWith(prefix) && (prerelease || !r.prerelease) && !r.draft,
  );
  if (release === undefined) throw new Error(`${REPO} lists no ${prefix}* release`);
  const tag = release.tag_name;
  const raw = (file: string) =>
    `https://raw.githubusercontent.com/${REPO}/${tag}/schema/${version}/${file}`;

  console.log(`Fetching ${tag}...`);
  const schema = await fetchJson(raw("schema.json"));
  const meta = await fetchJson(raw("meta.json"));

  // A gutted response is still JSON; every message def carries `x-method`.
  const methods = Object.values(schema.$defs ?? {}).filter((def: any) => def?.["x-method"]);
  if (methods.length === 0) throw new Error(`${tag}: schema.json has no x-method defs`);
  if (typeof meta.agentMethods !== "object" || typeof meta.clientMethods !== "object") {
    throw new Error(`${tag}: meta.json has no agentMethods/clientMethods`);
  }
  return { "schema.json": schema, "meta.json": meta, "release.json": { tag } };
}

async function main() {
  const releases: Release[] = await fetchJson(
    `https://api.github.com/repos/${REPO}/releases?per_page=100`,
  );
  const fetched = [];
  for (const { version, dir, prerelease } of VERSIONS) {
    fetched.push({ dir, files: await fetchVersion(releases, version, prerelease) });
  }

  for (const { dir, files } of fetched) {
    mkdirSync(dir, { recursive: true });
    for (const [name, content] of Object.entries(files)) {
      await writeFile(`${dir}/${name}`, JSON.stringify(content, null, 2) + "\n");
    }
  }
  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
