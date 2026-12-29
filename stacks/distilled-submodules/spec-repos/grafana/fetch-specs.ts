#!/usr/bin/env node
/**
 * Mirrors one Grafana release's HTTP API description into ../specs/: whatever
 * `grafana/grafana:latest` serves.
 *
 * This starts the official image and reads from it:
 *   - `/public/openapi3.json`, the legacy `/api` document. The image serves
 *     the file its release tag holds, byte for byte.
 *   - `/openapi/v3/apis/<group>/<version>`, one document per `/apis` group
 *     version (folders, dashboards, alerting, ...), stable, alpha and beta
 *     alike. They are not in the legacy document, and grafana/grafana
 *     commits no complete set: its `pkg/tests/apis/openapi_snapshots/` have
 *     no dashboard.grafana.app/v1.
 * The vendor docs are then downloaded from raw.githubusercontent.com at the
 * same release's tag, so every file comes from one release. grafana/grafana is
 * never cloned.
 *
 * The image follows `latest` on purpose. `/api/health` names the release, and
 * each `/apis` document's `info.version` records it.
 *
 * Needs Docker.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/openapi3.json
 *   ../specs/apis/<group>-<version>.json
 *   ../specs/docs/*.md
 */

import { spawnSync } from "child_process";
import { randomUUID } from "crypto";
import { mkdirSync, rmSync } from "fs";
import { writeFile } from "fs/promises";

/** Upstream repository, as `<owner>/<repo>`; the docs come from its release tag. */
const REPO = "grafana/grafana";

/** The official image. `latest` is the newest stable release. */
const IMAGE = "grafana/grafana:latest";
const CONTAINER_PORT = "3000";
const READY_TIMEOUT_MS = 120_000;
/** One request; a socket that accepts but never answers fails here. */
const FETCH_TIMEOUT_MS = 30_000;
/**
 * A release as `/api/health` reports it: `X.Y.Z`, or a security release
 * `X.Y.Z+security-NN`. Its git tag is the same string with a `v`. Anything
 * else (a nightly, a pre-release) fails.
 */
const RELEASE_VERSION = /^\d+\.\d+\.\d+(\+security-\d+)?$/;
/** `docker run --pull=always` may download the whole image. */
const DOCKER_RUN_TIMEOUT_MS = 600_000;
/** Every other `docker` call. */
const DOCKER_TIMEOUT_MS = 30_000;

/**
 * A group version as `/openapi/v3` lists it: GA (`v1`), alpha (`v0alpha1`) or
 * beta (`v1beta1`). The mirror keeps every one; what to generate is the
 * generator's choice.
 */
const GROUP_VERSION = /^apis\/([a-z0-9.-]+)\/(v\d+(?:(?:alpha|beta)\d+)?)$/;

const SPECS_DIR = "../specs";
const APIS_DIR = `${SPECS_DIR}/apis`;
const DOCS_DIR = `${SPECS_DIR}/docs`;

/**
 * Vendor HTTP API markdown pages under
 * `docs/sources/developer-resources/api-reference/http-api/`.
 * Snapshotted at fetch time so convert/generate never crawl live docs.
 */
const DOC_FILES: ReadonlyArray<{ path: string; output: string }> = [
  {
    path: "docs/sources/developer-resources/api-reference/http-api/_index.md",
    output: "_index.md",
  },
  {
    path: "docs/sources/developer-resources/api-reference/http-api/authentication.md",
    output: "authentication.md",
  },
  {
    path: "docs/sources/developer-resources/api-reference/http-api/apis.md",
    output: "apis.md",
  },
  {
    path: "docs/sources/developer-resources/api-reference/http-api/apis-migration.md",
    output: "apis-migration.md",
  },
  {
    path: "docs/sources/developer-resources/api-reference/http-api/dashboard.md",
    output: "dashboard.md",
  },
  {
    path: "docs/sources/developer-resources/api-reference/http-api/folder.md",
    output: "folder.md",
  },
  {
    path: "docs/sources/developer-resources/api-reference/http-api/playlist.md",
    output: "playlist.md",
  },
  {
    path: "docs/sources/developer-resources/api-reference/http-api/resource-history.md",
    output: "resource-history.md",
  },
  {
    path: "docs/sources/developer-resources/api-reference/http-api/secrets_management.md",
    output: "secrets_management.md",
  },
];

/**
 * The raw URL for a path in {@link REPO} at `ref`. Each segment is encoded
 * individually so paths containing characters like `(` survive the round
 * trip while the separators do not.
 */
const rawUrl = (ref: string, path: string) =>
  `https://raw.githubusercontent.com/${REPO}/${ref}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;

const headers = {
  accept: "application/json, text/plain;q=0.9, */*;q=0.8",
  "user-agent": "distilled.cloud-grafana-spec-mirror",
};

async function fetchResponse(
  url: string,
  extraHeaders: Record<string, string> = {},
): Promise<Response> {
  console.log(`Fetching ${url}...`);
  const response = await fetch(url, {
    headers: { ...headers, ...extraHeaders },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response;
}

/**
 * Fetch one OpenAPI document. Fail here rather than three steps later in the
 * generator: a login page or a gutted response is still valid JSON, but it is
 * not an OpenAPI document.
 */
async function fetchSpec(
  url: string,
  extraHeaders: Record<string, string> = {},
): Promise<Record<string, unknown>> {
  const spec = (await (await fetchResponse(url, extraHeaders)).json()) as Record<string, unknown>;
  if (typeof spec.openapi !== "string" || spec.paths === undefined) {
    throw new Error(`${url} returned JSON without \`openapi\`/\`paths\` — not an OpenAPI document`);
  }
  return spec;
}

/**
 * Runs `docker`. A secret goes in `env` and is passed by name only
 * (`--env=NAME`), so it is never in argv and the error below can't print it.
 */
const docker = (
  timeout: number,
  args: readonly string[],
  env: Record<string, string> = {},
): string => {
  const result = spawnSync("docker", args, {
    encoding: "utf8",
    timeout,
    env: { ...process.env, ...env },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`docker ${args.join(" ")} exited ${result.status}: ${result.stderr}`);
  }
  return result.stdout.trim();
};

/** `url`'s JSON once Grafana answers it, retrying while Grafana starts. */
async function whenReady<T>(url: string, extraHeaders: Record<string, string> = {}): Promise<T> {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  let lastError: unknown;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, {
        headers: { ...headers, ...extraHeaders },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (response.ok) return (await response.json()) as T;
      lastError = new Error(`${response.status} ${response.statusText}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`${url} never answered: ${String(lastError)}`);
}

interface Release {
  /** The release, as `X.Y.Z` or `X.Y.Z+security-NN`. */
  readonly version: string;
  /** `/public/openapi3.json`. */
  readonly spec: Record<string, unknown>;
  /** Each `/apis` group version's document, by output file name. */
  readonly apis: Map<string, Record<string, unknown>>;
}

/** Everything the image serves that the mirror keeps. */
async function fetchFromImage(): Promise<Release> {
  console.log(`Starting ${IMAGE}...`);
  // The OpenAPI routes need a signed-in user. The password lives as long as
  // the container, and the port is local only. Docker copies it from its own
  // environment, so it stays out of the command line.
  const password = randomUUID();
  const container = docker(
    DOCKER_RUN_TIMEOUT_MS,
    [
      "run",
      "--detach",
      "--rm",
      "--init",
      "--pull=always",
      "--env=GF_SECURITY_ADMIN_PASSWORD",
      `--publish=127.0.0.1::${CONTAINER_PORT}`,
      IMAGE,
    ],
    { GF_SECURITY_ADMIN_PASSWORD: password },
  );
  // `finally` doesn't run when the process is killed, so Ctrl-C during a local
  // fetch would leave Grafana running.
  const removeOnSignal = () => {
    spawnSync("docker", ["rm", "--force", container], {
      stdio: "ignore",
      timeout: DOCKER_TIMEOUT_MS,
    });
    process.exit(130);
  };
  process.once("SIGINT", removeOnSignal);
  process.once("SIGTERM", removeOnSignal);
  try {
    const hostPort = docker(DOCKER_TIMEOUT_MS, ["port", container, CONTAINER_PORT])
      .split("\n")[0]!
      .split(":")
      .pop();
    if (!hostPort) throw new Error(`docker port ${container} ${CONTAINER_PORT} printed no port`);
    const baseUrl = `http://127.0.0.1:${hostPort}`;
    const admin = {
      authorization: `Basic ${Buffer.from(`admin:${password}`).toString("base64")}`,
    };

    const { version } = await whenReady<{ readonly version?: unknown }>(`${baseUrl}/api/health`);
    if (typeof version !== "string" || !RELEASE_VERSION.test(version)) {
      throw new Error(`${IMAGE} reports version ${JSON.stringify(version)}, not a release`);
    }
    console.log(`${IMAGE} is Grafana ${version}`);

    const spec = await fetchSpec(`${baseUrl}/public/openapi3.json`);

    const index = await whenReady<{ readonly paths?: Record<string, unknown> }>(
      `${baseUrl}/openapi/v3`,
      admin,
    );
    const served = Object.keys(index.paths ?? {}).sort();
    const apis = new Map<string, Record<string, unknown>>();
    for (const path of served) {
      const match = GROUP_VERSION.exec(path);
      if (match === null) continue;
      apis.set(
        `${match[1]}-${match[2]}.json`,
        await fetchSpec(`${baseUrl}/openapi/v3/${path}`, admin),
      );
    }
    if (apis.size === 0) throw new Error(`${IMAGE} lists no /apis group version`);

    return { version, spec, apis };
  } catch (error) {
    // The container's own output says why Grafana did not start.
    spawnSync("docker", ["logs", "--tail", "50", container], {
      stdio: "inherit",
      timeout: DOCKER_TIMEOUT_MS,
    });
    throw error;
  } finally {
    process.off("SIGINT", removeOnSignal);
    process.off("SIGTERM", removeOnSignal);
    // Not `docker()`: a failed removal must not hide the error that got here.
    spawnSync("docker", ["rm", "--force", container], {
      stdio: "ignore",
      timeout: DOCKER_TIMEOUT_MS,
    });
  }
}

async function fetchDoc(ref: string, path: string): Promise<string> {
  const url = rawUrl(ref, path);
  const text = await (await fetchResponse(url)).text();
  if (text.trim().length === 0 || text.startsWith("404:")) {
    throw new Error(`${url} returned an empty or 404 body`);
  }
  return text.endsWith("\n") ? text : `${text}\n`;
}

async function main() {
  // Everything is fetched and checked before anything is written.
  const { version, spec, apis } = await fetchFromImage();
  const docs = new Map<string, string>();
  for (const file of DOC_FILES) docs.set(file.output, await fetchDoc(`v${version}`, file.path));

  // Replaced as a whole, so a group version Grafana stops serving goes away.
  rmSync(APIS_DIR, { recursive: true, force: true });
  mkdirSync(APIS_DIR, { recursive: true });
  mkdirSync(DOCS_DIR, { recursive: true });

  const outputPath = `${SPECS_DIR}/openapi3.json`;
  console.log(`Writing ${outputPath}...`);
  await writeFile(outputPath, JSON.stringify(spec, null, 2) + "\n");

  for (const [name, api] of apis) {
    const apiPath = `${APIS_DIR}/${name}`;
    console.log(`Writing ${apiPath}...`);
    await writeFile(apiPath, JSON.stringify(api, null, 2) + "\n");
  }

  for (const [name, text] of docs) {
    const docPath = `${DOCS_DIR}/${name}`;
    console.log(`Writing ${docPath}...`);
    await writeFile(docPath, text);
  }

  console.log(
    `Done! Grafana ${version}: OpenAPI ${spec.openapi} — ${Object.keys(spec.paths as object).length} paths, ${apis.size} /apis group versions, ${DOC_FILES.length} docs`,
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
