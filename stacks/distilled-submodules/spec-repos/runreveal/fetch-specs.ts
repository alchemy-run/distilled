#!/usr/bin/env node
/**
 * Fetches the RunReveal API OpenAPI spec to ../specs/.
 *
 * RunReveal serves its OpenAPI 3.0 document only to signed-in callers
 * (`GET https://api.runreveal.com/openapi`), and its official CLI embeds the
 * same document: `runreveal openapi` writes it with no token and no network.
 * This script downloads the CLI release with the highest version from
 * RunReveal's own Homebrew tap
 * (https://github.com/runreveal/homebrew-runreveal/releases), checks the
 * archive against the release's checksums.txt, and runs that command. GitHub's
 * `releases/latest` can be a patch of an older line: v2026.9.7 came out after
 * v2026.12.3.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The spec is saved to:
 *   ../specs/openapi.json
 */

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const REPOSITORY = "https://github.com/runreveal/homebrew-runreveal";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/openapi.json`;

const ARCHIVES: Record<string, string> = {
  "linux-x64": "runreveal-linux-amd64.tar.gz",
  "linux-arm64": "runreveal-linux-arm64.tar.gz",
  "darwin-x64": "runreveal-darwin-amd64.tar.gz",
  "darwin-arm64": "runreveal-darwin-arm64.tar.gz",
};

function highestVersionTag(): string {
  const refs = execFileSync("git", ["ls-remote", "--tags", "--refs", `${REPOSITORY}.git`], {
    encoding: "utf8",
    timeout: 60_000,
  });
  const tag = [...refs.matchAll(/refs\/tags\/(v\d+\.\d+\.\d+)$/gm)]
    .map(([, name]) => name!)
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .at(-1);
  if (tag === undefined) throw new Error(`No version tag in ${REPOSITORY}`);
  return tag;
}

async function download(tag: string, name: string): Promise<Buffer> {
  const response = await fetch(`${REPOSITORY}/releases/download/${tag}/${name}`, {
    headers: { "user-agent": "distilled.cloud-runreveal-spec-mirror" },
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) {
    throw new Error(`Failed to download ${name}: ${response.status} ${response.statusText}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function main() {
  const archive = ARCHIVES[`${process.platform}-${process.arch}`];
  if (archive === undefined) {
    throw new Error(`No RunReveal CLI build for ${process.platform}-${process.arch}`);
  }

  const tag = highestVersionTag();
  console.log(`Downloading ${archive} from ${REPOSITORY} ${tag}...`);
  const [tarball, checksums] = await Promise.all([
    download(tag, archive),
    download(tag, "checksums.txt"),
  ]);
  const expected = checksums
    .toString("utf8")
    .split("\n")
    .map((line) => line.trim().split(/\s+/))
    .find(([, file]) => file === archive)?.[0];
  const actual = createHash("sha256").update(tarball).digest("hex");
  if (expected === undefined || expected !== actual) {
    throw new Error(
      `${archive} does not match checksums.txt (${expected ?? "missing"} != ${actual})`,
    );
  }

  const work = mkdtempSync(join(tmpdir(), "runreveal-cli-"));
  try {
    writeFileSync(join(work, archive), tarball);
    execFileSync("tar", ["-xzf", archive, "runreveal"], { cwd: work });
    const cli = join(work, "runreveal");
    const out = join(work, "openapi.json");
    // An empty HOME and no D-Bus keep the CLI from reading a saved login: its
    // keyring lookup over D-Bus can block forever on a desktop session.
    const env = { PATH: process.env.PATH ?? "", HOME: work, DBUS_SESSION_BUS_ADDRESS: "disabled:" };
    const version = spawnSync(cli, ["--version"], { env, encoding: "utf8", timeout: 60_000 });
    console.log(
      `Running \`runreveal openapi\` (${`${version.stdout}${version.stderr}`.trim()})...`,
    );
    execFileSync(cli, ["openapi", "--output", out], {
      env,
      stdio: ["ignore", "inherit", "inherit"],
      timeout: 120_000,
    });

    const spec = JSON.parse(readFileSync(out, "utf8")) as Record<string, unknown>;
    if (
      typeof spec.openapi !== "string" ||
      spec.paths === null ||
      typeof spec.paths !== "object" ||
      Object.keys(spec.paths).length === 0
    ) {
      throw new Error("`runreveal openapi` wrote a file that is not a nonempty OpenAPI document");
    }

    if (!existsSync(SPECS_DIR)) mkdirSync(SPECS_DIR, { recursive: true });
    console.log(`Writing spec to ${OUTPUT_PATH}...`);
    writeFileSync(OUTPUT_PATH, JSON.stringify(spec, null, 2) + "\n");
    console.log(`Done! OpenAPI ${spec.openapi} -- ${Object.keys(spec.paths).length} paths`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
