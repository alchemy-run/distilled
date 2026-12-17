#!/usr/bin/env node
import { spawnSync } from "child_process";
import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

const IMAGE = "ghcr.io/usefulsoftwareco/executor-selfhost:beta";
const CONTAINER_PORT = "4400";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/openapi.json`;
const READY_TIMEOUT_MS = 120_000;

const docker = (args: readonly string[]): string => {
  const result = spawnSync("docker", args, { encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`docker ${args.join(" ")} exited ${result.status}: ${result.stderr}`);
  }
  return result.stdout.trim();
};

const fetchSpec = async (baseUrl: string): Promise<Record<string, unknown>> => {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  let lastError: unknown;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/openapi.json`, {
        headers: { accept: "application/json" },
      });
      if (response.ok) return (await response.json()) as Record<string, unknown>;
      lastError = new Error(`${response.status} ${response.statusText}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`${baseUrl}/openapi.json never answered: ${String(lastError)}`);
};

async function main() {
  console.log(`Starting ${IMAGE}...`);
  const container = docker([
    "run",
    "--detach",
    "--rm",
    "--init",
    "--pull",
    "always",
    "--publish",
    `127.0.0.1::${CONTAINER_PORT}`,
    IMAGE,
  ]);
  try {
    const hostPort = docker(["port", container, CONTAINER_PORT]).split("\n")[0]!.split(":").pop();
    const baseUrl = `http://127.0.0.1:${hostPort}`;
    const spec = await fetchSpec(baseUrl);
    if (typeof spec.openapi !== "string" || spec.paths === undefined) {
      throw new Error(`${baseUrl}/openapi.json is not an OpenAPI document`);
    }
    mkdirSync(SPECS_DIR, { recursive: true });
    await writeFile(OUTPUT_PATH, JSON.stringify(spec, null, 2) + "\n");
    console.log(
      `Done! OpenAPI ${spec.openapi} — ${Object.keys(spec.paths as object).length} paths`,
    );
  } finally {
    docker(["rm", "--force", container]);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
