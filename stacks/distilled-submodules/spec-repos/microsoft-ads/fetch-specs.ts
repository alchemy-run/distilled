#!/usr/bin/env node
/**
 * Mirrors the OpenAPI-generated REST client files from Microsoft Advertising's
 * official Python SDK into ../specs/.
 *
 * Microsoft Advertising (Bing Ads) v13 does not publish raw OpenAPI JSON/YAML
 * documents publicly, but its official SDK repository
 * https://github.com/BingAds/BingAds-Python-SDK checks in the verbatim
 * OpenAPI Generator output for all six v13 REST services under
 * `openapi_client/`:
 *   - `openapi_client/api/*_service_api.py` — HTTP method, route, auth headers,
 *     and request/response models for every operation
 *   - `openapi_client/models/<service>/*.py` — Pydantic v2 models, enums,
 *     JSON wire aliases, and polymorphic `Type` discriminator tables
 *
 * The files come from a blobless, depth-1, sparse clone: git downloads the
 * head commit's trees and then only the blobs under `openapi_client/api/` and
 * `openapi_client/models/`. Legacy SOAP proxies and the rest of the repository
 * are never transferred.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/openapi_client/api/<service>_service_api.py
 *   ../specs/openapi_client/models/<service>/<model>.py
 *   ../specs/_manifest.json
 */

import { spawn } from "child_process";
import { once } from "events";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "fs";
import { writeFile } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";

const REPO = "BingAds/BingAds-Python-SDK";
const SPECS_DIR = "../specs";

const EXPECTED_APIS = [
  "ad_insight_service_api.py",
  "bulk_service_api.py",
  "campaign_management_service_api.py",
  "customer_billing_service_api.py",
  "customer_management_service_api.py",
  "reporting_service_api.py",
] as const;

const EXPECTED_MODEL_DIRS = [
  "adinsight",
  "billing",
  "bulk",
  "campaign",
  "customer",
  "reporting",
] as const;

const git = async (cwd: string, ...args: string[]): Promise<string> => {
  const proc = spawn("git", args, { cwd, stdio: ["ignore", "pipe", "inherit"] });
  const chunks: Buffer[] = [];
  proc.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
  const [code] = await once(proc, "close");
  if (code !== 0) throw new Error(`git ${args.join(" ")} failed with exit code ${code}`);
  return Buffer.concat(chunks).toString("utf8");
};

const isGeneratedOpenApiFile = (text: string): boolean =>
  text.includes("OpenAPI Generator") || text.includes("BaseModel") || text.includes("Enum):");

async function main() {
  const workdir = mkdtempSync(join(tmpdir(), "spec-mirror-microsoft-ads-"));
  try {
    console.log(`Cloning ${REPO} (blobless, sparse, depth 1)...`);
    await git(
      workdir,
      "clone",
      "--filter=blob:none",
      "--no-checkout",
      "--depth=1",
      "--sparse",
      `https://github.com/${REPO}.git`,
      "repo",
    );
    const repo = join(workdir, "repo");
    await git(
      repo,
      "sparse-checkout",
      "set",
      "--no-cone",
      "/openapi_client/api/",
      "/openapi_client/models/",
    );
    await git(repo, "checkout");
    const sha = (await git(repo, "rev-parse", "HEAD")).trim();
    console.log(`${REPO} @ ${sha}`);

    const apiSrc = join(repo, "openapi_client", "api");
    const apiFiles = readdirSync(apiSrc)
      .filter((f) => f.endsWith("_service_api.py"))
      .sort();
    for (const expected of EXPECTED_APIS) {
      if (!apiFiles.includes(expected)) {
        throw new Error(`missing expected API file openapi_client/api/${expected}`);
      }
    }
    for (const file of apiFiles) {
      const text = readFileSync(join(apiSrc, file), "utf8");
      if (!text.includes("param_serialize(") || !text.includes("resource_path=")) {
        throw new Error(`openapi_client/api/${file} does not look like an OpenAPI-generated API`);
      }
    }

    const modelsSrc = join(repo, "openapi_client", "models");
    const modelCounts: Record<string, number> = {};
    let totalModels = 0;
    for (const dir of EXPECTED_MODEL_DIRS) {
      const dirPath = join(modelsSrc, dir);
      const files = readdirSync(dirPath)
        .filter((f) => f.endsWith(".py") && f !== "__init__.py")
        .sort();
      if (files.length < 20) {
        throw new Error(`only ${files.length} model files in openapi_client/models/${dir}/`);
      }
      for (const file of files) {
        const text = readFileSync(join(dirPath, file), "utf8");
        if (!isGeneratedOpenApiFile(text)) {
          throw new Error(
            `openapi_client/models/${dir}/${file} does not look like a generated model`,
          );
        }
      }
      modelCounts[dir] = files.length;
      totalModels += files.length;
    }

    const targetRoot = join(SPECS_DIR, "openapi_client");
    rmSync(targetRoot, { recursive: true, force: true });

    const apiTarget = join(targetRoot, "api");
    mkdirSync(apiTarget, { recursive: true });
    for (const file of apiFiles) {
      cpSync(join(apiSrc, file), join(apiTarget, file));
    }

    for (const dir of EXPECTED_MODEL_DIRS) {
      const srcDir = join(modelsSrc, dir);
      const dstDir = join(targetRoot, "models", dir);
      mkdirSync(dstDir, { recursive: true });
      const files = readdirSync(srcDir)
        .filter((f) => f.endsWith(".py") && f !== "__init__.py")
        .sort();
      for (const file of files) {
        cpSync(join(srcDir, file), join(dstDir, file));
      }
    }

    await writeFile(
      join(SPECS_DIR, "_manifest.json"),
      JSON.stringify(
        {
          repository: REPO,
          commit: sha,
          apis: apiFiles.length,
          models: totalModels,
          modelCounts,
        },
        null,
        2,
      ) + "\n",
    );
    console.log(`Done! ${apiFiles.length} service APIs, ${totalModels} models.`);
  } finally {
    rmSync(workdir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
