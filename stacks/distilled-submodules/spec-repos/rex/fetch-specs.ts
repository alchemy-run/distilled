#!/usr/bin/env node
/**
 * Mirrors the control API description of Rex's latest stable release into
 * ../specs/. Rex publishes no schema file: a running server describes itself.
 *
 * This downloads the release archive, checks its SHA-256, starts the server in
 * a temporary home directory, and reads from it:
 *   - `GET /api/help`, every method with its JSON Schemas
 *   - `GET /llms.txt`, the API reference, the only description of the events
 *     on the control connection
 *   - `block_creator.list`, the events of each block type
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
    request({ socketPath, path, timeout: TIMEOUT_MS }, (response) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("error", reject);
      response.on("end", () =>
        response.statusCode === 200
          ? resolve(Buffer.concat(chunks).toString("utf8"))
          : reject(new Error(`GET ${path} answered ${response.statusCode}`)),
      );
    })
      .on("timeout", function () {
        this.destroy(new Error(`GET ${path} timed out`));
      })
      .on("error", reject)
      .end();
  });

const write = (file: string, text: string) => writeFileSync(join(SPECS_DIR, file), text);
const writeJson = (file: string, value: unknown) =>
  write(file, `${JSON.stringify(value, null, 2)}\n`);

async function main() {
  const filename = `rex-linux-${process.arch === "arm64" ? "arm64" : "amd64"}.tar.gz`;
  const release = (await (await download(RELEASE_URL)).json()) as Json;
  const artifact = release.artifacts?.find((item: Json) => item.filename === filename);
  if (artifact === undefined) throw new Error(`${RELEASE_URL} lists no ${filename}`);

  const archive = Buffer.from(await (await download(artifact.downloadUrl)).arrayBuffer());
  const sha256 = createHash("sha256").update(archive).digest("hex");
  if (sha256 !== artifact.sha256) {
    throw new Error(`${filename} has SHA-256 ${sha256}, the release lists ${artifact.sha256}`);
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
