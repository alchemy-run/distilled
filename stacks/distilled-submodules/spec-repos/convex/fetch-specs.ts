#!/usr/bin/env node
/**
 * Mirrors the Convex API specs and its client's sync protocol types into ../specs/.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/management-openapi.json
 *   ../specs/deployment-openapi.json
 *   ../specs/public-deployment-openapi.json
 *   ../specs/cli-management-openapi.json
 *   ../specs/function-logs-openapi.json
 *   ../specs/dashboard-management-openapi.json
 *   ../specs/dashboard-deployment-openapi.json
 *   ../specs/sync-protocol.ts
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

/** Upstream repository, as `<owner>/<repo>`. */
const REPO = "convex/convex-backend";
/** Branch (or tag/commit) to mirror. */
const REF = "main";
/** Directory within {@link REPO} holding the specs. */
const DIR = "npm-packages";

type SpecFile = {
  name: string;
  directory: string;
} & ({ minOperations: number } | { minSchemas: number });

const FILES: SpecFile[] = [
  { directory: "@convex-dev/platform", name: "management-openapi.json", minOperations: 40 },
  { directory: "@convex-dev/platform", name: "deployment-openapi.json", minOperations: 20 },
  { directory: "@convex-dev/platform", name: "public-deployment-openapi.json", minOperations: 5 },
  { directory: "convex", name: "cli-management-openapi.json", minOperations: 15 },
  // Convex publishes the log schemas with an empty paths object.
  { directory: "convex", name: "function-logs-openapi.json", minSchemas: 8 },
  { directory: "dashboard", name: "dashboard-management-openapi.json", minOperations: 110 },
  { directory: "dashboard", name: "dashboard-deployment-openapi.json", minOperations: 5 },
];

/** Every message of the sync WebSocket, as the official client types them. Saved verbatim. */
const SYNC_PROTOCOL = "convex/src/browser/sync/protocol.ts";

const SPECS_DIR = "../specs";
const METHODS = ["get", "post", "put", "patch", "delete"];

mkdirSync(SPECS_DIR, { recursive: true });

const rawUrl = (name: string) =>
  `https://raw.githubusercontent.com/${REPO}/${REF}/${DIR}/${name}`
    .split("/")
    .map((segment, index) => (index < 3 ? segment : encodeURIComponent(segment)))
    .join("/");

const countOperations = (spec: any): number =>
  Object.values<any>(spec.paths).reduce(
    (total, item) => total + METHODS.filter((method) => item[method] !== undefined).length,
    0,
  );

async function main() {
  for (const file of FILES) {
    const url = rawUrl(file.directory + "/" + file.name);
    console.log(`Fetching ${url}...`);

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }

    const spec = (await response.json()) as any;
    if (typeof spec.openapi !== "string" || spec.paths === undefined) {
      throw new Error(`${url} is not an OpenAPI document`);
    }
    const [count, minimum, unit] =
      "minSchemas" in file
        ? [Object.keys(spec.components?.schemas ?? {}).length, file.minSchemas, "schemas"]
        : [countOperations(spec), file.minOperations, "operations"];
    if (count < minimum) {
      throw new Error(`${url} has ${count} ${unit}, expected ${minimum}+`);
    }

    const outputPath = `${SPECS_DIR}/${file.name}`;
    console.log(`Writing ${outputPath} (${count} ${unit})...`);
    await writeFile(outputPath, JSON.stringify(spec, null, 2) + "\n");
  }

  const url = rawUrl(SYNC_PROTOCOL);
  console.log(`Fetching ${url}...`);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  const source = await response.text();
  for (const union of ["ClientMessage", "WireServerMessage"]) {
    if (!source.includes(`export type ${union} =`)) throw new Error(`${url} has no ${union}`);
  }
  await writeFile(`${SPECS_DIR}/sync-protocol.ts`, source);

  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
