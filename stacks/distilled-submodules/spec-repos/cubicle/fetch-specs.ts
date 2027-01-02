#!/usr/bin/env node
/** Snapshot Cubicle's published OpenAPI description into the spec mirror. */

import { mkdir, writeFile } from "node:fs/promises";

const url = "https://cubicle.sh/docs/openapi.json";
const response = await fetch(url, {
  headers: { accept: "application/json", "user-agent": "distilled.cloud-cubicle-spec-mirror" },
});
if (!response.ok) throw new Error(`Cubicle OpenAPI fetch failed: ${response.status}`);

const spec = JSON.parse(await response.text());
if (
  typeof spec?.openapi !== "string" ||
  spec.paths?.["/v1/boxes"] === undefined ||
  spec.components?.securitySchemes?.apiKey?.scheme !== "bearer"
) {
  throw new Error("Cubicle returned an invalid OpenAPI description or changed its API-key scheme");
}
await mkdir("../specs", { recursive: true });
await writeFile("../specs/openapi.json", JSON.stringify(spec, null, 2) + "\n");
console.log(`Cubicle OpenAPI ${spec.openapi}, ${Object.keys(spec.paths).length} paths`);
