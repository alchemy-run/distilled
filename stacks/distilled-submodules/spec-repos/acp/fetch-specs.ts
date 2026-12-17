#!/usr/bin/env node
/**
 * Mirrors the Agent Client Protocol (ACP) JSON Schemas into ../specs/.
 *
 * ACP publishes the schema of each protocol version as release assets of
 * agentclientprotocol/agent-client-protocol, on releases tagged
 * `schema-v<version>`. `schema/v<N>/Cargo.toml` on the default branch is the
 * version marker release-plz tags those releases from, so its `version` names
 * the current release of protocol version N.
 *
 * Each protocol version's stable `schema.json` and `meta.json` are downloaded,
 * and its `schema.unstable.json` and `meta.unstable.json` from the same
 * release: the unstable schema adds the methods and members ACP has not yet
 * stabilised.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/v1/schema.json
 *   ../specs/v1/meta.json
 *   ../specs/v1/schema.unstable.json
 *   ../specs/v1/meta.unstable.json
 *   ../specs/v2/schema.json
 *   ../specs/v2/meta.json
 *   ../specs/v2/schema.unstable.json
 *   ../specs/v2/meta.unstable.json
 *   ../specs/provenance.json   the release of each protocol version and every file's SHA-256
 */

import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";

/** Upstream repository, as `<owner>/<repo>`. */
const REPO = "agentclientprotocol/agent-client-protocol";
/** Branch whose version markers name the releases to mirror. */
const REF = "main";

const JSON_SCHEMA_DIALECT = "https://json-schema.org/draft/2020-12/schema";

interface ProtocolVersion {
  /** `version` in `meta.json`, and the `v<N>` of `schema/v<N>/` and ../specs/v<N>/. */
  version: number;
  /** Root keys of `schema.json` that must hold a non-empty object, beyond `$defs`. */
  schemaObjects: string[];
}

const PROTOCOL_VERSIONS: ProtocolVersion[] = [
  { version: 1, schemaObjects: [] },
  { version: 2, schemaObjects: ["x-methods"] },
];

const SPECS_DIR = "../specs";

type Check = [description: string, passes: (document: Record<string, unknown>) => boolean];

const isNonEmptyObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.keys(value).length > 0;

const nonEmptyObject = (key: string): Check => [
  `${key} is a non-empty object`,
  (doc) => isNonEmptyObject(doc[key]),
];

const schemaChecks = (protocol: ProtocolVersion): Check[] => [
  [`$schema is ${JSON_SCHEMA_DIALECT}`, (doc) => doc.$schema === JSON_SCHEMA_DIALECT],
  ...["$defs", ...protocol.schemaObjects].map(nonEmptyObject),
];

const metaChecks = (protocol: ProtocolVersion): Check[] => [
  [`version is ${protocol.version}`, (doc) => doc.version === protocol.version],
  nonEmptyObject("agentMethods"),
  nonEmptyObject("clientMethods"),
];

const fetchOk = async (url: string) => {
  console.log(`Fetching ${url}...`);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response;
};

/** The release version `schema/v<N>/Cargo.toml` declares, checked to belong to protocol version N. */
async function markedVersion(protocol: ProtocolVersion): Promise<string> {
  const path = `schema/v${protocol.version}/Cargo.toml`;
  const toml = await (
    await fetchOk(`https://raw.githubusercontent.com/${REPO}/${REF}/${path}`)
  ).text();
  const version = /^\[package\][^[]*?^version\s*=\s*"([^"]+)"/m.exec(toml)?.[1];
  if (version === undefined) throw new Error(`${path}: no [package] version`);
  if (!version.startsWith(`${protocol.version}.`)) {
    throw new Error(`${path}: version ${version} is not a v${protocol.version} release`);
  }
  return version;
}

async function main() {
  const releases = [];
  const outputs: { path: string; json: string }[] = [];

  for (const protocol of PROTOCOL_VERSIONS) {
    const tag = `schema-v${await markedVersion(protocol)}`;
    const files = [];

    const assets: [asset: string, checks: Check[]][] = [
      ["schema.json", schemaChecks(protocol)],
      ["meta.json", metaChecks(protocol)],
      ["schema.unstable.json", schemaChecks(protocol)],
      ["meta.unstable.json", metaChecks(protocol)],
    ];
    for (const [asset, checks] of assets) {
      const url = `https://github.com/${REPO}/releases/download/${tag}/${asset}`;
      const bytes = new Uint8Array(await (await fetchOk(url)).arrayBuffer());
      const document: unknown = JSON.parse(new TextDecoder().decode(bytes));
      if (!isNonEmptyObject(document)) throw new Error(`${tag}/${asset}: not a JSON object`);
      for (const [description, passes] of checks) {
        if (!passes(document)) throw new Error(`${tag}/${asset}: expected ${description}`);
      }

      const path = `v${protocol.version}/${asset}`;
      outputs.push({ path, json: JSON.stringify(document, null, 2) + "\n" });
      files.push({ asset, path, sha256: createHash("sha256").update(bytes).digest("hex") });
    }

    releases.push({ version: protocol.version, tag, files });
  }

  for (const { path, json } of outputs) {
    const outputPath = `${SPECS_DIR}/${path}`;
    await mkdir(outputPath.slice(0, outputPath.lastIndexOf("/")), { recursive: true });
    console.log(`Writing ${outputPath}...`);
    await writeFile(outputPath, json);
  }

  const provenance = { repository: REPO, releases };
  console.log(`Writing ${SPECS_DIR}/provenance.json...`);
  await writeFile(`${SPECS_DIR}/provenance.json`, JSON.stringify(provenance, null, 2) + "\n");

  console.log(`Done! ${releases.map((release) => release.tag).join(", ")}`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
