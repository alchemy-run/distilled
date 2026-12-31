#!/usr/bin/env node
/**
 * Mirrors the Codex app-server protocol schema into ../specs/.
 *
 * openai/codex generates JSON Schemas of the app-server's JSON-RPC protocol
 * into `codex-rs/app-server-protocol/schema/json/`. The mirror takes the
 * bundle that holds every message and type, at the latest stable release
 * (prerelease alphas stay out). Only that 1 file is downloaded, straight from
 * raw.githubusercontent.com; the upstream repository is never cloned.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/codex_app_server_protocol.schemas.json
 *   ../specs/release.json   the release tag it came from
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

const REPO = "openai/codex";
const FILE = "codex_app_server_protocol.schemas.json";
const SPECS_DIR = "../specs";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

mkdirSync(SPECS_DIR, { recursive: true });

async function fetchJson(url: string): Promise<any> {
  const response = await fetch(url, {
    headers: {
      "user-agent": "distilled.cloud-codex-spec-mirror",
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

async function main() {
  const { tag_name: tag } = await fetchJson(`https://api.github.com/repos/${REPO}/releases/latest`);
  if (typeof tag !== "string") throw new Error(`${REPO} has no latest release`);
  const url = `https://raw.githubusercontent.com/${REPO}/${tag}/codex-rs/app-server-protocol/schema/json/${FILE}`;

  console.log(`Fetching ${url}...`);
  const schema = await fetchJson(url);

  // A gutted response is still JSON; the bundle lists every message in these unions.
  for (const union of ["ClientRequest", "ServerRequest", "ServerNotification"]) {
    if (!Array.isArray(schema.definitions?.[union]?.oneOf)) {
      throw new Error(`${tag}: ${FILE} has no ${union} union`);
    }
  }

  await writeFile(`${SPECS_DIR}/${FILE}`, JSON.stringify(schema, null, 2) + "\n");
  await writeFile(`${SPECS_DIR}/release.json`, JSON.stringify({ tag }, null, 2) + "\n");
  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
