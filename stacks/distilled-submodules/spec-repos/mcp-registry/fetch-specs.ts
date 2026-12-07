#!/usr/bin/env node
/**
 * Fetches the Official MCP Registry OpenAPI spec to ../specs/.
 *
 * The Official MCP Registry publishes its OpenAPI 3.1.0 specification in YAML
 * at https://registry.modelcontextprotocol.io/openapi.yaml. This script
 * fetches it, parses YAML to JSON, validates the OpenAPI envelope, and writes
 * a deterministically formatted JSON snapshot.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The spec is saved to:
 *   ../specs/openapi.json
 */

const OPENAPI_SPEC_URL = "https://registry.modelcontextprotocol.io/openapi.yaml";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/openapi.json`;

import { existsSync, mkdirSync } from "fs";
import { writeFile } from "fs/promises";
import YAML from "yaml";

// Ensure the specs directory exists
if (!existsSync(SPECS_DIR)) {
  mkdirSync(SPECS_DIR, { recursive: true });
}

function parseSpec(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return YAML.parse(body);
  }
}

async function main() {
  console.log(`Fetching OpenAPI spec from ${OPENAPI_SPEC_URL}...`);

  const response = await fetch(OPENAPI_SPEC_URL, {
    headers: {
      accept: "application/yaml, application/json;q=0.9, text/plain;q=0.8",
      "user-agent": "distilled.cloud-mcp-registry-spec-mirror",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch OpenAPI spec: ${response.status} ${response.statusText}`);
  }

  const parsed = parseSpec(await response.text());
  const spec =
    parsed !== null && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;

  if (spec === null || typeof spec.openapi !== "string" || spec.paths === undefined) {
    throw new Error(
      `${OPENAPI_SPEC_URL} returned a document without \`openapi\`/\`paths\` -- not an OpenAPI document`,
    );
  }

  console.log(`Writing spec to ${OUTPUT_PATH}...`);
  await writeFile(OUTPUT_PATH, JSON.stringify(spec, null, 2) + "\n");

  console.log(`Done! OpenAPI ${spec.openapi} -- ${Object.keys(spec.paths as object).length} paths`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
