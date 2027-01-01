#!/usr/bin/env node
/** Snapshot Instabox's published OpenAPI description into the spec mirror. */

import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";

const url = "https://api.instabox.sh/v1/openapi.json";
const response = await fetch(url, {
  headers: { accept: "application/json", "user-agent": "distilled.cloud-instabox-spec-mirror" },
});
if (!response.ok) throw new Error(`Instabox OpenAPI fetch failed: ${response.status}`);

const text = await response.text();
const spec = JSON.parse(text);
if (
  typeof spec?.openapi !== "string" ||
  !spec.paths ||
  typeof spec.paths !== "object" ||
  Object.keys(spec.paths).length === 0 ||
  spec.components?.securitySchemes?.apiKey?.type !== "apiKey" ||
  spec.components.securitySchemes.apiKey.in !== "header" ||
  String(spec.components.securitySchemes.apiKey.name).toLowerCase() !== "x-api-key"
) {
  throw new Error("Instabox returned an invalid OpenAPI description or changed its API-key scheme");
}
await mkdir("../specs", { recursive: true });
await writeFile("../specs/openapi.json", JSON.stringify(spec, null, 2) + "\n");
console.log(
  `Instabox OpenAPI ${spec.openapi}, ${Object.keys(spec.paths).length} paths; upstream SHA256 ${createHash("sha256").update(text).digest("hex")}`,
);
