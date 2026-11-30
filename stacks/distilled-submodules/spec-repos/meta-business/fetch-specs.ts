#!/usr/bin/env node
/**
 * Mirrors the Graph API description of Meta's Business SDKs into ../specs/.
 *
 * Meta publishes no OpenAPI document for the Graph API. Its own Business
 * SDKs (Node.js, Python, PHP, Java, Ruby) are generated from the node specs
 * in https://github.com/facebook/facebook-business-sdk-codegen: one JSON
 * file per Graph API node (`api_specs/specs/Campaign.json`) with its fields
 * and its edges (method, endpoint, params, return type), the enum values in
 * `api_specs/specs/enum_types.json`, and Meta's corrections to both in
 * `api_specs/SDKCodegen.json`. Meta regenerates them from the API
 * ("Auto-generated API spec changes" commits).
 *
 * The files come from a blobless, depth-1, sparse clone: git downloads the
 * head commit's trees and then only the blobs under `api_specs/specs/` and
 * `api_specs/SDKCodegen.json`. The SDK templates and the rest of the
 * repository are never transferred. Git over HTTPS has no unauthenticated
 * rate limit, unlike api.github.com.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/api_specs/specs/<Node>.json   every node spec, verbatim
 *   ../specs/api_specs/specs/enum_types.json
 *   ../specs/api_specs/SDKCodegen.json
 *   ../specs/_manifest.json                upstream commit and node count
 */

import { spawn } from "child_process";
import { once } from "events";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "fs";
import { writeFile } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";

const REPO = "facebook/facebook-business-sdk-codegen";
const SPECS_DIR = "../specs";

const git = async (cwd: string, ...args: string[]): Promise<string> => {
  const proc = spawn("git", args, { cwd, stdio: ["ignore", "pipe", "inherit"] });
  const chunks: Buffer[] = [];
  proc.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
  const [code] = await once(proc, "close");
  if (code !== 0) throw new Error(`git ${args.join(" ")} failed with exit code ${code}`);
  return Buffer.concat(chunks).toString("utf8");
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** A node spec has a `fields` list, an `apis` list, or both. */
const isNodeSpec = (v: unknown): boolean =>
  isRecord(v) && (Array.isArray(v.fields) || Array.isArray(v.apis));

async function main() {
  const workdir = mkdtempSync(join(tmpdir(), "spec-mirror-meta-business-"));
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
      "/api_specs/specs/",
      "/api_specs/SDKCodegen.json",
    );
    await git(repo, "checkout");
    const sha = (await git(repo, "rev-parse", "HEAD")).trim();
    console.log(`${REPO} @ ${sha}`);

    // Refuse a checkout that is not the node specs: a missing enum file, a
    // gutted directory, or a file that is not a node spec.
    const source = join(repo, "api_specs", "specs");
    const files = readdirSync(source).filter((f) => f.endsWith(".json"));
    const nodes = files.filter((f) => f !== "enum_types.json");
    if (!files.includes("enum_types.json"))
      throw new Error("api_specs/specs/enum_types.json is missing");
    if (nodes.length < 500) throw new Error(`only ${nodes.length} node specs in api_specs/specs/`);
    for (const file of nodes) {
      if (!isNodeSpec(JSON.parse(readFileSync(join(source, file), "utf8")))) {
        throw new Error(`api_specs/specs/${file} is not a node spec`);
      }
    }
    const enums: unknown = JSON.parse(readFileSync(join(source, "enum_types.json"), "utf8"));
    if (!Array.isArray(enums) || enums.length === 0)
      throw new Error("enum_types.json is not a list of enums");
    const overrides: unknown = JSON.parse(
      readFileSync(join(repo, "api_specs", "SDKCodegen.json"), "utf8"),
    );
    if (!isRecord(overrides) || !isRecord(overrides.spec_overriding)) {
      throw new Error("api_specs/SDKCodegen.json has no spec_overriding");
    }

    // Replace the whole directory, so a node Meta removes leaves the mirror.
    const target = join(SPECS_DIR, "api_specs");
    rmSync(target, { recursive: true, force: true });
    mkdirSync(join(target, "specs"), { recursive: true });
    for (const file of files) cpSync(join(source, file), join(target, "specs", file));
    cpSync(join(repo, "api_specs", "SDKCodegen.json"), join(target, "SDKCodegen.json"));

    await writeFile(
      join(SPECS_DIR, "_manifest.json"),
      JSON.stringify({ repository: REPO, commit: sha, nodes: nodes.length }, null, 2) + "\n",
    );
    console.log(`Done! ${nodes.length} node specs.`);
  } finally {
    rmSync(workdir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
