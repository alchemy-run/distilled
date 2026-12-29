#!/usr/bin/env node
/**
 * Mirrors the TikTok API for Business OpenAPI files into ../specs/.
 *
 * TikTok publishes its Business API description in its official SDK
 * repository, https://github.com/tiktok/tiktok-business-api-sdk: one
 * OpenAPI 3.0 YAML file per endpoint under `yml_files/`
 * (`yml_files/report_integrated_get.yml`). Its Python, Java and JavaScript
 * SDKs are generated from that description.
 *
 * The files come from a blobless, depth-1, sparse clone: git downloads the
 * head commit's trees and then only the blobs under `yml_files/`. The SDKs
 * and the rest of the repository are never transferred. Git over HTTPS has
 * no unauthenticated rate limit, unlike api.github.com.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/yml_files/<endpoint>.yml   every endpoint file, verbatim
 *   ../specs/_manifest.json             upstream commit and file count
 */

import { spawn } from "child_process";
import { once } from "events";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "fs";
import { writeFile } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";

const REPO = "tiktok/tiktok-business-api-sdk";
const SPECS_DIR = "../specs";

const git = async (cwd: string, ...args: string[]): Promise<string> => {
  const proc = spawn("git", args, { cwd, stdio: ["ignore", "pipe", "inherit"] });
  const chunks: Buffer[] = [];
  proc.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
  const [code] = await once(proc, "close");
  if (code !== 0) throw new Error(`git ${args.join(" ")} failed with exit code ${code}`);
  return Buffer.concat(chunks).toString("utf8");
};

/** An endpoint file is an OpenAPI 3 document with a `paths` map. */
const isEndpointFile = (text: string): boolean =>
  /^openapi: ['"]?3\./m.test(text) && /^paths:\s*$/m.test(text);

async function main() {
  const workdir = mkdtempSync(join(tmpdir(), "spec-mirror-tiktok-business-"));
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
    await git(repo, "sparse-checkout", "set", "--no-cone", "/yml_files/");
    await git(repo, "checkout");
    const sha = (await git(repo, "rev-parse", "HEAD")).trim();
    console.log(`${REPO} @ ${sha}`);

    // Refuse a checkout that is not the endpoint files: a gutted directory,
    // or a file that is not an OpenAPI document.
    const source = join(repo, "yml_files");
    const files = readdirSync(source)
      .filter((f) => f.endsWith(".yml"))
      .sort();
    if (files.length < 150) throw new Error(`only ${files.length} files in yml_files/`);
    for (const file of files) {
      if (!isEndpointFile(readFileSync(join(source, file), "utf8"))) {
        throw new Error(`yml_files/${file} is not an OpenAPI 3 document`);
      }
    }

    // Replace the whole directory, so an endpoint TikTok removes leaves the
    // mirror.
    const target = join(SPECS_DIR, "yml_files");
    rmSync(target, { recursive: true, force: true });
    mkdirSync(target, { recursive: true });
    for (const file of files) cpSync(join(source, file), join(target, file));

    await writeFile(
      join(SPECS_DIR, "_manifest.json"),
      JSON.stringify({ repository: REPO, commit: sha, files: files.length }, null, 2) + "\n",
    );
    console.log(`Done! ${files.length} endpoint files.`);
  } finally {
    rmSync(workdir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
