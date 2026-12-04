#!/usr/bin/env node
/**
 * Fetches the Shotstack bundled OpenAPI 3.0 spec to ../specs/.
 *
 * Shotstack maintains its OpenAPI description in github.com/shotstack/oas-api-definition
 * and publishes the bundled document (Edit, Serve, and Ingest APIs together) at
 * https://shotstack.io/docs/api/api.bundled.json — the same file its API
 * reference and official SDKs are built from.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The spec is saved to:
 *   ../specs/openapi.json
 */

import { existsSync, mkdirSync } from "node:fs";
import { writeFile } from "node:fs/promises";

const OPENAPI_SPEC_URL = "https://shotstack.io/docs/api/api.bundled.json";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/openapi.json`;
const EXPECTED_TAGS = ["Edit", "Serve", "Ingest"] as const;

if (!existsSync(SPECS_DIR)) {
  mkdirSync(SPECS_DIR, { recursive: true });
}

async function main() {
  console.log(`Fetching OpenAPI spec from ${OPENAPI_SPEC_URL}...`);

  const response = await fetch(OPENAPI_SPEC_URL, {
    headers: {
      accept: "application/json",
      "user-agent": "distilled.cloud-shotstack-spec-mirror",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch OpenAPI spec: ${response.status} ${response.statusText}`);
  }

  const spec = (await response.json()) as Record<string, unknown>;

  if (
    typeof spec.openapi !== "string" ||
    spec.paths === null ||
    typeof spec.paths !== "object" ||
    Object.keys(spec.paths).length === 0
  ) {
    throw new Error(
      `${OPENAPI_SPEC_URL} returned JSON without \`openapi\`/\`paths\` — not a Shotstack OpenAPI document`,
    );
  }

  const tagNames = new Set(
    Array.isArray(spec.tags)
      ? spec.tags
          .map((t) =>
            t !== null && typeof t === "object" ? (t as { name?: unknown }).name : undefined,
          )
          .filter((name): name is string => typeof name === "string")
      : [],
  );
  const missingTags = EXPECTED_TAGS.filter((tag) => !tagNames.has(tag));
  if (missingTags.length > 0) {
    throw new Error(
      `${OPENAPI_SPEC_URL} is missing expected API tag(s): ${missingTags.join(", ")}`,
    );
  }

  console.log(`Writing spec to ${OUTPUT_PATH}...`);
  await writeFile(OUTPUT_PATH, JSON.stringify(spec, null, 2) + "\n");

  console.log(
    `Done! OpenAPI ${spec.openapi} — ${Object.keys(spec.paths).length} paths (${EXPECTED_TAGS.join(", ")})`,
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
