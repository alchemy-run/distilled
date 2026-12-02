#!/usr/bin/env node
/**
 * Fetches Daytona's v2 API contract to ../specs/.
 *
 * Daytona publishes the v2 contract in `daytona/clients` under `contract/`
 * (each OpenAPI document names that repository in its `x-provenance`). The
 * official TypeScript, Python and Go SDKs are generated from these files:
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
 * Specs are saved to ../specs/<file>. All five are fetched and checked
 * first; only then is ../specs/ emptied and written, so a failed fetch
 * leaves the mirror as it was, and a file Daytona no longer publishes (such
 * as a v0 document) does not linger.
 */

import { mkdirSync, rmSync } from "fs";
import { writeFile } from "fs/promises";
import { resolve } from "path";

const BASE_URL = "https://raw.githubusercontent.com/daytona/clients/main/contract";
const SPECS_DIR = resolve(import.meta.dirname, "../specs");

type Doc = Record<string, unknown>;

interface ContractFile {
  /** File name under `contract/`, also the name written under ../specs/. */
  readonly name: string;
  /** What the file must look like; a login page or a gutted body is still JSON. */
  readonly check: (doc: Doc) => boolean;
  /** One line describing what was fetched. */
  readonly summary: (doc: Doc) => string;
}

const isObject = (value: unknown): value is Doc =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isOpenApi = (doc: Doc): boolean => typeof doc.openapi === "string" && isObject(doc.paths);

const openApiSummary = (doc: Doc): string =>
  `OpenAPI ${String(doc.openapi)}: ${Object.keys(doc.paths as Doc).length} paths`;

const isErrorCatalog = (doc: Doc): boolean =>
  typeof doc.source === "string" && Array.isArray(doc.codes);

const errorCatalogSummary = (doc: Doc): string =>
  `${String(doc.source)}: ${(doc.codes as unknown[]).length} codes`;

const FILES: readonly ContractFile[] = [
  { name: "api-openapi.json", check: isOpenApi, summary: openApiSummary },
  { name: "toolbox-openapi.json", check: isOpenApi, summary: openApiSummary },
  { name: "proxy-errors.json", check: isErrorCatalog, summary: errorCatalogSummary },
  { name: "router-errors.json", check: isErrorCatalog, summary: errorCatalogSummary },
  {
    name: "sandbox-events-protocol.json",
    check: (doc) =>
      typeof doc.version === "number" &&
      typeof doc.subprotocol === "string" &&
      isObject(doc.ticket) &&
      Array.isArray(doc.client_frames) &&
      Array.isArray(doc.server_frames) &&
      Array.isArray(doc.error_codes) &&
      isObject(doc.close_codes),
    summary: (doc) =>
      `${String(doc.subprotocol)} v${String(doc.version)}: ${(doc.client_frames as unknown[]).length} client frames, ${(doc.server_frames as unknown[]).length} server frames`,
  },
];

async function main() {
  const fetched: Array<{ readonly file: ContractFile; readonly doc: Doc }> = [];
  for (const file of FILES) {
    const url = `${BASE_URL}/${file.name}`;
    console.log(`Fetching ${url}...`);

    const response = await fetch(url, {
      headers: {
        accept: "application/json",
        "user-agent": "distilled.cloud-daytona-v2-spec-mirror",
      },
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }

    const doc = (await response.json()) as unknown;
    // Fail here rather than three steps later in the generator.
    if (!isObject(doc) || !file.check(doc)) {
      throw new Error(`${url} is not the expected Daytona contract document`);
    }
    fetched.push({ file, doc });
  }

  // Every document checked: replace the directory, so no stale file stays.
  rmSync(SPECS_DIR, { recursive: true, force: true });
  mkdirSync(SPECS_DIR, { recursive: true });
  for (const { file, doc } of fetched) {
    const outputPath = `${SPECS_DIR}/${file.name}`;
    console.log(`Writing ${outputPath}...`);
    // 2-space indent + trailing newline so a whitespace-only change upstream
    // produces no diff.
    await writeFile(outputPath, JSON.stringify(doc, null, 2) + "\n");
    console.log(`  ${file.name}: ${file.summary(doc)}`);
  }

  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
