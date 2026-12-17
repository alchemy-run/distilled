#!/usr/bin/env node
/**
 * Fetches Atlassian's Jira Cloud OpenAPI specs to ../specs/.
 *
 * Atlassian publishes one OpenAPI 3 document per Jira Cloud REST API: the
 * file its developer site is generated from and offers for download. There
 * is no git repo and no versioned URL, so the mirror simply snapshots them.
 * The distilled Jira SDK reads two:
 *
 * - the Jira Cloud platform REST API v3 (`/rest/api/3/...`,
 *   https://developer.atlassian.com/cloud/jira/platform/rest/v3/);
 * - the Jira Software Cloud REST API (`/rest/agile/1.0/...` boards, sprints,
 *   backlogs and epics, plus the development-information routes,
 *   https://developer.atlassian.com/cloud/jira/software/rest/).
 *
 * Both are served from the same site and take the same credentials.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The specs are saved to:
 *   ../specs/openapi.json   (platform)
 *   ../specs/software.json  (Jira Software)
 */

const SPECS = [
  {
    url: "https://dac-static.atlassian.com/cloud/jira/platform/swagger-v3.v3.json",
    output: "openapi.json",
  },
  {
    url: "https://developer.atlassian.com/cloud/jira/software/swagger.v3.json",
    output: "software.json",
  },
];
const SPECS_DIR = "../specs";

import { existsSync, mkdirSync } from "fs";
import { writeFile } from "fs/promises";

// Ensure the specs directory exists
if (!existsSync(SPECS_DIR)) {
  mkdirSync(SPECS_DIR, { recursive: true });
}

async function fetchSpec(url: string, output: string) {
  console.log(`Fetching OpenAPI spec from ${url}...`);

  const response = await fetch(url, {
    headers: {
      accept: "application/json",
      "user-agent": "distilled.cloud-jira-spec-mirror",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }

  const spec = (await response.json()) as Record<string, unknown>;

  // Fail here rather than three steps later in the generator: a login page or
  // a gutted response is still valid JSON, but it is not an OpenAPI document.
  if (typeof spec.openapi !== "string" || spec.paths === undefined) {
    throw new Error(`${url} returned JSON without \`openapi\`/\`paths\` — not an OpenAPI document`);
  }

  const outputPath = `${SPECS_DIR}/${output}`;
  console.log(`Writing spec to ${outputPath}...`);
  // 2-space indent + trailing newline, so a whitespace-only change upstream
  // produces no diff.
  await writeFile(outputPath, JSON.stringify(spec, null, 2) + "\n");

  console.log(
    `Done! ${output}: OpenAPI ${spec.openapi} — ${Object.keys(spec.paths as object).length} paths`,
  );
}

async function main() {
  for (const { url, output } of SPECS) await fetchSpec(url, output);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
