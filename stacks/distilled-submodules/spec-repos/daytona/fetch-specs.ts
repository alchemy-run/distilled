#!/usr/bin/env node
/**
 * Fetches Daytona's published API descriptions to ../specs/: the v0 API's
 * three documents, and the v2 contract under ../specs/v2/.
 *
 * v0. Daytona documents three APIs, each as a JSON file on the docs site
 * (the same documents the API reference renders):
 *
 *   • Platform  — OpenAPI 3.0  (sandboxes, orgs, snapshots, volumes, …)
 *   • Toolbox   — Swagger 2.0  (in-sandbox fs/git/process/computer-use)
 *   • Analytics — Swagger 2.0  (telemetry + usage)
 *
 * v2. Daytona publishes the v2 contract in `daytona/clients` under
 * `contract/` (each OpenAPI document names that repository in its
 * `x-provenance`). The official TypeScript, Python and Go SDKs are
 * generated from these files:
 *
 *   • api-openapi.json              OpenAPI 3.1 — the v2 API (sandboxes,
 *                                   images, snapshots, volumes, orgs, …),
 *                                   with `x-daytona-error-codes`
 *   • toolbox-openapi.json          OpenAPI 3.1 — the in-sandbox toolbox
 *                                   (processes, files, git, computer use, …)
 *   • proxy-errors.json             error codes the sandbox proxy answers
 *   • router-errors.json            error codes the regional router answers
 *   • sandbox-events-protocol.json  the sandbox state events WebSocket
 *                                   protocol (ticket, frames, close codes)
 *
 * The repository is large; only these five files are downloaded, from
 * raw.githubusercontent.com — never a clone.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/openapi.json
 *   ../specs/toolbox-openapi.json
 *   ../specs/analytics-openapi.json
 *   ../specs/v2/<file>
 *
 * Every document is fetched and checked first; only then is anything
 * written, and ../specs/v2/ is emptied before it is written, so a failed
 * fetch leaves the mirror as it was, and a v2 file Daytona no longer
 * publishes does not linger.
 */

import { mkdirSync, rmSync } from "fs";
import { writeFile } from "fs/promises";
import { resolve } from "path";

const SPECS_DIR = resolve(import.meta.dirname, "../specs");
const V2_DIR = resolve(SPECS_DIR, "v2");
const V2_BASE_URL = "https://raw.githubusercontent.com/daytona/clients/main/contract";

type Doc = Record<string, unknown>;

interface SpecFile {
  /** Absolute URL to fetch. */
  readonly url: string;
  /** Absolute path to write. */
  readonly output: string;
  /** What the file must look like; a login page or a gutted body is still JSON. */
  readonly check: (doc: Doc) => boolean;
  /** One line describing what was fetched. */
  readonly summary: (doc: Doc) => string;
}

const isObject = (value: unknown): value is Doc =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Toolbox and Analytics (v0) publish Swagger 2.0 (`swagger`); the rest OAS 3.
const isOpenApi = (doc: Doc): boolean =>
  (typeof doc.openapi === "string" || typeof doc.swagger === "string") && isObject(doc.paths);

const openApiSummary = (doc: Doc): string =>
  `OpenAPI ${String(doc.openapi ?? doc.swagger)}: ${Object.keys(doc.paths as Doc).length} paths`;

const isErrorCatalog = (doc: Doc): boolean =>
  typeof doc.source === "string" && Array.isArray(doc.codes);

const errorCatalogSummary = (doc: Doc): string =>
  `${String(doc.source)}: ${(doc.codes as unknown[]).length} codes`;

const v0 = (name: string): SpecFile => ({
  url: `https://www.daytona.io/docs/${name}`,
  output: resolve(SPECS_DIR, name),
  check: isOpenApi,
  summary: openApiSummary,
});

const v2 = (name: string, check: SpecFile["check"], summary: SpecFile["summary"]): SpecFile => ({
  url: `${V2_BASE_URL}/${name}`,
  output: resolve(V2_DIR, name),
  check,
  summary,
});

const FILES: readonly SpecFile[] = [
  v0("openapi.json"),
  v0("toolbox-openapi.json"),
  v0("analytics-openapi.json"),
  v2("api-openapi.json", isOpenApi, openApiSummary),
  v2("toolbox-openapi.json", isOpenApi, openApiSummary),
  v2("proxy-errors.json", isErrorCatalog, errorCatalogSummary),
  v2("router-errors.json", isErrorCatalog, errorCatalogSummary),
  v2(
    "sandbox-events-protocol.json",
    (doc) =>
      typeof doc.version === "number" &&
      typeof doc.subprotocol === "string" &&
      isObject(doc.ticket) &&
      Array.isArray(doc.client_frames) &&
      Array.isArray(doc.server_frames) &&
      Array.isArray(doc.error_codes) &&
      isObject(doc.close_codes),
    (doc) =>
      `${String(doc.subprotocol)} v${String(doc.version)}: ${(doc.client_frames as unknown[]).length} client frames, ${(doc.server_frames as unknown[]).length} server frames`,
  ),
];

async function main() {
  const fetched: Array<{ readonly file: SpecFile; readonly doc: Doc }> = [];
  for (const file of FILES) {
    console.log(`Fetching ${file.url}...`);

    const response = await fetch(file.url, {
      headers: {
        accept: "application/json",
        "user-agent": "distilled.cloud-daytona-spec-mirror",
      },
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch ${file.url}: ${response.status} ${response.statusText}`);
    }

    const doc = (await response.json()) as unknown;
    // Fail here rather than three steps later in the generator.
    if (!isObject(doc) || !file.check(doc)) {
      throw new Error(`${file.url} is not the expected Daytona API document`);
    }
    fetched.push({ file, doc });
  }

  // Every document checked: replace v2/, so no stale v2 file stays.
  mkdirSync(SPECS_DIR, { recursive: true });
  rmSync(V2_DIR, { recursive: true, force: true });
  mkdirSync(V2_DIR, { recursive: true });
  for (const { file, doc } of fetched) {
    console.log(`Writing ${file.output}...`);
    // 2-space indent + trailing newline so a whitespace-only change upstream
    // produces no diff.
    await writeFile(file.output, JSON.stringify(doc, null, 2) + "\n");
    console.log(`  ${file.summary(doc)}`);
  }

  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
