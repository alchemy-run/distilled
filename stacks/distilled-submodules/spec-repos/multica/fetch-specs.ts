#!/usr/bin/env node
/**
 * Mirrors Multica's official TypeScript API client into ../specs/.
 *
 * Multica (https://github.com/multica-ai/multica) publishes an OpenAPI
 * document only for its Plugin API. Its main REST API (`/api/*`, `/auth/*`
 * on https://api.multica.ai) is described by the typed client its own web,
 * desktop and mobile apps use: `ApiClient` in `packages/core/api/client.ts`,
 * with the request and response types it imports. The
 * `@distilled.cloud/multica` generator reads that client
 * (`packages/multica/scripts/client-to-openapi.ts`).
 *
 * This script downloads `client.ts` and every file it imports, directly or
 * through other files, inside `packages/core/` of one commit of `main`. Files
 * are saved verbatim under their repository path:
 *
 *   ../specs/packages/core/api/client.ts
 *   ../specs/packages/core/types/agent.ts
 *   ...
 *   ../specs/_manifest.json   every saved file, sorted
 *
 * Usage:
 *   node fetch-specs.ts
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, posix, resolve } from "node:path";

const REPO = "multica-ai/multica";
const BRANCH = "main";
const ENTRY = "packages/core/api/client.ts";
/** Imports are followed only inside this directory of the repository. */
const ROOT = "packages/core/";
const SPECS_DIR = resolve(import.meta.dirname, "..", "specs");

/** A client with fewer methods than this is a broken download. */
const MIN_CLIENT_METHODS = 200;

const get = async (url: string, headers: Record<string, string> = {}): Promise<Response> => {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, { headers });
    if (response.ok || response.status === 404) return response;
    if (attempt >= 3) throw new Error(`${url}: ${response.status} ${response.statusText}`);
    await new Promise((done) => setTimeout(done, 1000 * attempt));
  }
};

/** One commit for every file, so the saved files agree with each other. */
const resolveCommit = async (): Promise<string> => {
  const token = process.env.GITHUB_TOKEN;
  const response = await get(`https://api.github.com/repos/${REPO}/commits/${BRANCH}`, {
    accept: "application/vnd.github.sha",
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  });
  const sha = (await response.text()).trim();
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error(`${REPO}@${BRANCH}: not a commit SHA: ${sha}`);
  return sha;
};

/** The file's text, or `undefined` when the commit has no such file. */
const download = async (commit: string, path: string): Promise<string | undefined> => {
  const response = await get(`https://raw.githubusercontent.com/${REPO}/${commit}/${path}`);
  return response.status === 404 ? undefined : response.text();
};

/** Relative module specifiers of every `import` / `export ... from`. */
const importsOf = (source: string): string[] =>
  [...source.matchAll(/\b(?:import|export)\b[^;"'`]*?\bfrom\s*["'](\.{1,2}\/[^"']+)["']/g)].map(
    (match) => match[1]!,
  );

const candidates = (from: string, specifier: string): string[] => {
  const base = posix.normalize(posix.join(posix.dirname(from), specifier)).replace(/\.js$/, "");
  return [`${base}.ts`, `${base}/index.ts`, `${base}.tsx`];
};

const main = async () => {
  const commit = await resolveCommit();
  console.log(`${REPO}@${commit}`);

  const files = new Map<string, string>();
  const missing = new Set<string>();
  /** The first candidate path that exists, downloading it on first sight. */
  const resolveFile = async (paths: string[]): Promise<string | undefined> => {
    for (const path of paths) {
      if (files.has(path)) return path;
      if (missing.has(path)) continue;
      const source = await download(commit, path);
      if (source === undefined) {
        missing.add(path);
        continue;
      }
      files.set(path, source);
      return path;
    }
    return undefined;
  };

  const queue = [ENTRY];
  const visited = new Set<string>();
  if ((await resolveFile([ENTRY])) === undefined)
    throw new Error(`${ENTRY}: not found at ${commit}`);
  while (queue.length > 0) {
    const path = queue.shift()!;
    if (visited.has(path)) continue;
    visited.add(path);
    for (const specifier of importsOf(files.get(path)!)) {
      const paths = candidates(path, specifier);
      if (!paths[0]!.startsWith(ROOT)) continue;
      const found = await resolveFile(paths);
      if (found === undefined) throw new Error(`${path}: cannot resolve "${specifier}"`);
      queue.push(found);
    }
  }

  const client = files.get(ENTRY)!;
  const methods = client.match(/^\s{2}async \w+\(/gm)?.length ?? 0;
  if (!/export class ApiClient\b/.test(client) || methods < MIN_CLIENT_METHODS) {
    throw new Error(
      `${ENTRY}: expected class ApiClient with ${MIN_CLIENT_METHODS}+ methods, found ${methods}`,
    );
  }

  await rm(SPECS_DIR, { recursive: true, force: true });
  for (const [path, source] of files) {
    const out = join(SPECS_DIR, path);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, source);
  }
  const listed = [...files.keys()].sort();
  await writeFile(
    join(SPECS_DIR, "_manifest.json"),
    JSON.stringify(
      { repository: `https://github.com/${REPO}`, entry: ENTRY, files: listed },
      null,
      2,
    ) + "\n",
  );
  console.log(`Done: ${listed.length} files`);
};

await main();
