#!/usr/bin/env node
/**
 * Mirrors the control API description of a Rex stable release into ../specs/.
 * Rex publishes no schema file: a running server describes itself.
 *
 * This downloads the archive of the release that `REX` names, checks it against
 * the SHA-256 written here, starts the server in a temporary home directory,
 * and reads from it:
 *   - `GET /api/help`, every method with its JSON Schemas
 *   - `GET /llms.txt`, the API reference, the only description of the events
 *     on the control connection
 *   - `block_creator.list`, the events of each block type
 *
 * The mirror's job holds the key that files issues in alchemy-run/distilled,
 * so it runs only an archive whose hash is reviewed here. When Rex's stable
 * channel moves to another release, the fetch fails until `REX` names it: copy
 * `version`, `commit` and the two `sha256` values from `RELEASE_URL`.
 *
 * Needs Linux on x64 or arm64, and `tar`.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/help.json
 *   ../specs/llms.txt
 *   ../specs/block-creators.json
 *   ../specs/provenance.json
 */

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

const RELEASE_URL = "https://blob.superlogical.com/api/releases/rex/stable";
const REX = {
  version: "1.0.1",
  commit: "fd6318a2a8b1aeb29f554dc25d55aaaa8febbdb0",
  sha256: {
    "rex-linux-amd64.tar.gz": "5edbd023e837b88cc376b547ac0c8408091930ba61cb941e5b429da1e22a19ac",
    "rex-linux-arm64.tar.gz": "8668f9a895c444e18c6df83094e290cdb920c5ae7cbc92eb4d3e12fc10d05cea",
  },
} as const;
const SPECS_DIR = "../specs";
const TIMEOUT_MS = 120_000;

type Json = Record<string, any>;

const download = async (url: string): Promise<Response> => {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`${url} answered ${response.status} ${response.statusText}`);
  return response;
};

const run = (command: string, args: readonly string[], env?: NodeJS.ProcessEnv): string => {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    timeout: TIMEOUT_MS,
    maxBuffer: 64 * 1024 * 1024,
    ...(env === undefined ? {} : { env }),
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} exited ${result.status}: ${result.stderr}`);
  }
  return result.stdout;
};

const getOverSocket = (socketPath: string, path: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    request({ socketPath, path, signal }, (response) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("error", reject);
      response.on("end", () =>
        response.statusCode === 200
          ? resolve(Buffer.concat(chunks).toString("utf8"))
          : reject(new Error(`GET ${path} answered ${response.statusCode}`)),
      );
    })
      .on("error", reject)
      .end();
  });

const write = (file: string, text: string) => writeFileSync(join(SPECS_DIR, file), text);
const writeJson = (file: string, value: unknown) =>
  write(file, `${JSON.stringify(value, null, 2)}\n`);

async function main() {
  const filename = `rex-linux-${process.arch === "arm64" ? "arm64" : "amd64"}.tar.gz` as const;
  const release = (await (await download(RELEASE_URL)).json()) as Json;
  if (release.version !== REX.version || release.commit !== REX.commit) {
    throw new Error(
      `Rex stable is ${release.version} (${release.commit}), this script pins ${REX.version} (${REX.commit}): update REX in fetch-specs.ts`,
    );
  }

  const url = `https://blob.superlogical.com/download/rex/stable/${REX.commit}/${filename}`;
  const archive = Buffer.from(await (await download(url)).arrayBuffer());
  const sha256 = createHash("sha256").update(archive).digest("hex");
  if (sha256 !== REX.sha256[filename]) {
    throw new Error(`${url} has SHA-256 ${sha256}, expected ${REX.sha256[filename]}`);
  }

  const home = mkdtempSync(join(tmpdir(), "rex-"));
  const rex = join(home, "rex");
  const runtime = join(home, "run");
  const env = { PATH: process.env.PATH, HOME: home, XDG_RUNTIME_DIR: runtime };
  try {
    mkdirSync(runtime, { mode: 0o700 });
    writeFileSync(join(home, filename), archive);
    run("tar", ["xzf", join(home, filename), "-C", home, "rex"]);
    run(rex, ["server", "start"], env);
    try {
      const socketPath = join(runtime, "rex", "server.sock");
      const help = JSON.parse(await getOverSocket(socketPath, "/api/help")) as Json;
      const llms = await getOverSocket(socketPath, "/llms.txt");
      const creators = JSON.parse(run(rex, ["api", "call", "block_creator.list"], env)) as Json;
      const version = JSON.parse(run(rex, ["api", "call", "server.version"], env)) as Json;

      if (!Array.isArray(help.methods) || help.methods.length === 0) {
        throw new Error("/api/help lists no methods");
      }
      if (!llms.includes(`describes API revision ${version.api_revision}.`)) {
        throw new Error(`/llms.txt does not describe API revision ${version.api_revision}`);
      }
      if (!Array.isArray(creators.creators) || creators.creators.length === 0) {
        throw new Error("block_creator.list lists no creators");
      }

      mkdirSync(SPECS_DIR, { recursive: true });
      writeJson("help.json", help);
      write("llms.txt", llms);
      // host_id names the machine this ran on.
      writeJson("block-creators.json", {
        ...creators,
        creators: creators.creators.map(({ host_id: _, ...creator }: Json) => creator),
      });
      const { rex_version, commit, built_at, api_revision } = version;
      writeJson("provenance.json", { rex_version, commit, built_at, api_revision });
      console.log(
        `Done! Rex ${rex_version}, API revision ${api_revision}, ${help.methods.length} methods`,
      );
    } finally {
      run(rex, ["server", "stop"], env);
    }
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
