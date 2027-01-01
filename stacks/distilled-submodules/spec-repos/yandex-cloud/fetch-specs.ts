#!/usr/bin/env node
/**
 * Mirrors Yandex Cloud's public API definitions into ../specs/.
 *
 * Yandex Cloud publishes its API as proto3 files in yandex-cloud/cloudapi.
 * Every RPC there carries a `google.api.http` rule, which is the REST route
 * the same service serves. The repository is downloaded as one tarball and
 * reduced to the files the generator reads:
 *
 *   ../specs/yandex/**\/*.proto              the API (`yandex.cloud.*`)
 *   ../specs/third_party/googleapis/google/{rpc,type}/*.proto
 *                                            the Google types it imports
 *
 * The protos do not say which host serves a service. Two official sources do,
 * and they are saved as ../specs/endpoints.json:
 *
 *   byPrefix  proto package or service → endpoint ID, from the official Go
 *             SDK's generated table (yandex-cloud/go-sdk, branch v2,
 *             services/endpoints/dynamic_endpoints.go)
 *   hosts     endpoint ID → host, from the public endpoint list
 *             (GET https://api.cloud.yandex.net/endpoints)
 */

import { spawnSync } from "child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "net";
import { tmpdir } from "os";
import { dirname, join, relative } from "path";

const PROTO_TARBALL = "https://codeload.github.com/yandex-cloud/cloudapi/tar.gz/refs/heads/master";
const GO_ENDPOINTS =
  "https://raw.githubusercontent.com/yandex-cloud/go-sdk/v2/services/endpoints/dynamic_endpoints.go";
const ENDPOINT_LIST = "https://api.cloud.yandex.net/endpoints";

const KEEP = [/^yandex\/.+\.proto$/, /^third_party\/googleapis\/google\/(rpc|type)\/[^/]+\.proto$/];

const SPECS_DIR = "../specs";

const MAX_ATTEMPTS = 5;
const FETCH_TIMEOUT_MS = 60_000;

// Node's default of 250 ms is too short for a connection from a US runner to api.cloud.yandex.net.
setDefaultAutoSelectFamilyAttemptTimeout(10_000);

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });

const isProto3 = (text: string): boolean => /syntax\s*=\s*"proto3"\s*;/.test(text);
const hasService = (text: string): boolean => /\bservice\s+\w+\s*\{/.test(text);

class HttpError extends Error {
  readonly status: number;
  constructor(status: number, statusText: string) {
    super(`HTTP ${status} ${statusText}`);
    this.status = status;
  }
}

const isTransient = (e: unknown): boolean =>
  !(e instanceof HttpError) || e.status === 408 || e.status === 429 || e.status >= 500;

const fetchBody = async (url: string): Promise<Buffer> => {
  console.log(`Fetching ${url}...`);
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
      if (!response.ok) throw new HttpError(response.status, response.statusText);
      return Buffer.from(await response.arrayBuffer());
    } catch (e) {
      if (attempt >= MAX_ATTEMPTS || !isTransient(e)) {
        throw new Error(`Failed to fetch ${url}: ${(e as Error).message}`, { cause: e });
      }
      console.log(`  attempt ${attempt} failed (${(e as Error).message}), retrying...`);
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
};

const fetchProtos = async (): Promise<Map<string, string>> => {
  const tarball = await fetchBody(PROTO_TARBALL);
  const extractDir = mkdtempSync(join(tmpdir(), "yandex-cloudapi-"));
  try {
    const tar = spawnSync("tar", ["-xzf", "-", "-C", extractDir, "--strip-components=1"], {
      input: tarball,
      stdio: ["pipe", "inherit", "inherit"],
    });
    if (tar.error) throw tar.error;
    if (tar.status !== 0) throw new Error(`tar exited with ${tar.status}`);
    const files = walk(extractDir)
      .map((file) => relative(extractDir, file))
      .filter((file) => KEEP.some((re) => re.test(file)))
      .sort();
    const contents = new Map<string, string>();
    let services = 0;
    for (const file of files) {
      const text = readFileSync(join(extractDir, file), "utf-8");
      if (!isProto3(text)) throw new Error(`${file} is not proto3`);
      if (hasService(text)) services++;
      contents.set(file, text.endsWith("\n") ? text : `${text}\n`);
    }
    // cloudapi has about 400 service files; far fewer means a gutted download.
    if (services < 200) {
      throw new Error(`only ${services} proto files declare a service — refusing to write`);
    }
    return contents;
  } finally {
    rmSync(extractDir, { recursive: true, force: true });
  }
};

const fetchEndpoints = async () => {
  const go = (await fetchBody(GO_ENDPOINTS)).toString("utf-8");
  const byPrefix: Record<string, string> = {};
  for (const m of go.matchAll(/FullName\("([^"]+)"\)\s*:\s*"([^"]+)"/g)) byPrefix[m[1]!] = m[2]!;
  if (!byPrefix["yandex.cloud.compute.v1"]) {
    throw new Error(`${GO_ENDPOINTS} has no yandex.cloud.compute.v1 entry — refusing to write`);
  }
  const list = JSON.parse((await fetchBody(ENDPOINT_LIST)).toString("utf-8")) as {
    endpoints?: Array<{ id?: unknown; address?: unknown }>;
  };
  const hosts: Record<string, string> = {};
  for (const endpoint of list.endpoints ?? []) {
    if (typeof endpoint.id === "string" && typeof endpoint.address === "string") {
      hosts[endpoint.id] = endpoint.address.replace(/:443$/, "");
    }
  }
  if (hosts["compute"] === undefined) {
    throw new Error(`${ENDPOINT_LIST} has no compute endpoint — refusing to write`);
  }
  const sorted = (record: Record<string, string>) =>
    Object.fromEntries(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  return { byPrefix: sorted(byPrefix), hosts: sorted(hosts) };
};

async function main() {
  const protos = await fetchProtos();
  const endpoints = await fetchEndpoints();

  rmSync(join(SPECS_DIR, "yandex"), { recursive: true, force: true });
  rmSync(join(SPECS_DIR, "third_party"), { recursive: true, force: true });
  for (const [file, text] of protos) {
    const out = join(SPECS_DIR, file);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, text);
  }
  writeFileSync(join(SPECS_DIR, "endpoints.json"), `${JSON.stringify(endpoints, null, 2)}\n`);
  console.log(
    `Wrote ${protos.size} proto files and ${Object.keys(endpoints.byPrefix).length} endpoint prefixes. Done!`,
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
