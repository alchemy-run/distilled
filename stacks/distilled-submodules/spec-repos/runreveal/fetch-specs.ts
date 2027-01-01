#!/usr/bin/env node
/**
 * Fetches the RunReveal API OpenAPI spec to ../specs/.
 *
 * RunReveal serves its OpenAPI 3.0 document only to signed-in callers
 * (`GET https://api.runreveal.com/openapi`), and its official CLI embeds the
 * same document as plain JSON. This script downloads the CLI release with the
 * highest version from RunReveal's own Homebrew tap
 * (https://github.com/runreveal/homebrew-runreveal/releases), checks the
 * archive against the release's checksums.txt, and reads the document out of
 * the binary. It never runs the binary: the mirror's job holds the key that
 * files issues in alchemy-run/distilled. GitHub's `releases/latest` can be a
 * patch of an older line: v2026.9.7 came out after v2026.12.3.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * The spec is saved to:
 *   ../specs/openapi.json
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const REPOSITORY = "https://github.com/runreveal/homebrew-runreveal";
/** The CLI fills this into the document's `{{RUNTIME_BASE_URL}}` when it writes it. */
const BASE_URL = "https://api.runreveal.com";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/openapi.json`;

const ARCHIVE = "runreveal-linux-amd64.tar.gz";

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

function embeddedOpenApi(binary: string): string {
  const starts = [...binary.matchAll(/\{\s*"openapi":\s*"3\./g)].map((match) => match.index);
  if (starts.length !== 1) {
    throw new Error(`Expected one OpenAPI document in the CLI binary, found ${starts.length}`);
  }
  const start = starts[0]!;
  const token = /"[^"\\]*(?:\\.[^"\\]*)*"|[{}]/g;
  token.lastIndex = start;
  let depth = 0;
  for (let match = token.exec(binary); match !== null; match = token.exec(binary)) {
    if (match[0] === "{") depth++;
    else if (match[0] === "}" && --depth === 0) return binary.slice(start, token.lastIndex);
  }
  throw new Error("The OpenAPI document in the CLI binary has no end");
}

async function main() {
  const tag = highestVersionTag();
  console.log(`Downloading ${ARCHIVE} from ${REPOSITORY} ${tag}...`);
  const [tarball, checksums] = await Promise.all([
    download(tag, ARCHIVE),
    download(tag, "checksums.txt"),
  ]);
  const expected = checksums
    .toString("utf8")
    .split("\n")
    .map((line) => line.trim().split(/\s+/))
    .find(([, file]) => file === ARCHIVE)?.[0];
  const actual = createHash("sha256").update(tarball).digest("hex");
  if (expected === undefined || expected !== actual) {
    throw new Error(
      `${ARCHIVE} does not match checksums.txt (${expected ?? "missing"} != ${actual})`,
    );
  }

  const binary = execFileSync("tar", ["-xzOf", "-", "runreveal"], {
    input: tarball,
    maxBuffer: 1024 ** 3,
  });
  const document = Buffer.from(embeddedOpenApi(binary.toString("latin1")), "latin1")
    .toString("utf8")
    .replaceAll("{{RUNTIME_BASE_URL}}", BASE_URL);
  const placeholder = /\{\{[A-Z0-9_]+\}\}/.exec(document)?.[0];
  if (placeholder !== undefined) {
    throw new Error(`The OpenAPI document has a placeholder with no known value: ${placeholder}`);
  }
  const spec = JSON.parse(document) as Record<string, unknown>;
  if (
    typeof spec.openapi !== "string" ||
    spec.paths === null ||
    typeof spec.paths !== "object" ||
    Object.keys(spec.paths).length === 0
  ) {
    throw new Error("The CLI binary embeds no nonempty OpenAPI document");
  }

  if (!existsSync(SPECS_DIR)) mkdirSync(SPECS_DIR, { recursive: true });
  console.log(`Writing spec to ${OUTPUT_PATH}...`);
  writeFileSync(OUTPUT_PATH, JSON.stringify(spec, null, 2) + "\n");
  console.log(`Done! OpenAPI ${spec.openapi} -- ${Object.keys(spec.paths).length} paths`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
