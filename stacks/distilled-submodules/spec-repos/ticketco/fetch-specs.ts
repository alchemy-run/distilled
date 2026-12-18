#!/usr/bin/env node
/**
 * Mirrors TicketCo's OpenAPI documents into ../specs/.
 *
 * TicketCo publishes its API reference as one Swagger UI page,
 * https://ticketco.events/docs/api/index.html, that switches between one
 * OpenAPI 3.0 document per component ("Events V1", "Reservations",
 * "Tickets V2", …). There is no index file: the list of documents is the
 * `urls` array of the Swagger UI config the page inlines as
 * `JSON.parse('{"urls":[{"url":"/docs/api/<component>/<version>/swagger.json","name":"…"}, …]}')`.
 * (The page's `swagger-initializer.js` is Swagger UI's untouched default and
 * points at the Petstore demo.) This script reads that array and downloads
 * every document it lists, so a component added to the page is picked up on
 * the next daily refetch.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/<component>_<version>.json
 *   ../specs/_manifest.json
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

const ORIGIN = "https://ticketco.events";
const INDEX = `${ORIGIN}/docs/api/index.html`;

const SPECS_DIR = "../specs";
const USER_AGENT = "distilled.cloud-ticketco-spec-mirror";

/**
 * Fewer documents than this means the page changed shape, not that TicketCo
 * retired most of its components (29 on 2026-12-18).
 */
const MIN_DOCUMENTS = 20;

/** `/docs/api/<component>/<version>/swagger.json` */
const DOCUMENT_PATH = /^\/docs\/api\/([a-z0-9_]+)\/(v\d+)\/swagger\.json$/;

interface Entry {
  readonly name: string;
  readonly url: string;
  readonly component: string;
  readonly version: string;
}

async function fetchOk(url: string, accept: string): Promise<Response> {
  const response = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response;
}

async function listDocuments(): Promise<Entry[]> {
  console.log(`Reading ${INDEX} …`);
  const html = await (await fetchOk(INDEX, "text/html")).text();
  const inlined = /JSON\.parse\('(\{"urls":[\s\S]*?\})'\)/.exec(html)?.[1];
  if (inlined === undefined) {
    throw new Error(`${INDEX} has no inlined Swagger UI config — the page changed shape`);
  }
  const config = JSON.parse(inlined.replace(/\\'/g, "'")) as { urls?: unknown };
  if (!Array.isArray(config.urls)) {
    throw new Error(`${INDEX}: the Swagger UI config has no \`urls\` array`);
  }

  const entries = new Map<string, Entry>();
  for (const item of config.urls as Array<{ url?: unknown; name?: unknown }>) {
    if (typeof item.url !== "string" || typeof item.name !== "string") {
      throw new Error(`${INDEX}: a \`urls\` entry is not { url, name }: ${JSON.stringify(item)}`);
    }
    const m = DOCUMENT_PATH.exec(item.url);
    if (m === null) {
      throw new Error(`${INDEX}: unexpected document path ${item.url}`);
    }
    const [, component, version] = m as unknown as [string, string, string];
    const slug = `${component}_${version}`;
    if (entries.has(slug)) throw new Error(`${INDEX}: ${item.url} is listed twice`);
    entries.set(slug, { name: item.name, url: `${ORIGIN}${item.url}`, component, version });
  }

  if (entries.size < MIN_DOCUMENTS) {
    throw new Error(
      `${INDEX} lists ${entries.size} document(s) (expected ≥ ${MIN_DOCUMENTS}) — the page changed shape`,
    );
  }
  return [...entries.values()].sort((a, b) =>
    `${a.component}_${a.version}`.localeCompare(`${b.component}_${b.version}`),
  );
}

async function main() {
  mkdirSync(SPECS_DIR, { recursive: true });
  const manifest: Array<{
    name: string;
    component: string;
    version: string;
    url: string;
    output: string;
    title: string;
    openapi: string;
    paths: number;
  }> = [];

  for (const entry of await listDocuments()) {
    console.log(`Fetching ${entry.url} …`);
    const spec = (await (await fetchOk(entry.url, "application/json")).json()) as Record<
      string,
      unknown
    > | null;
    if (
      spec === null ||
      typeof spec !== "object" ||
      typeof spec.openapi !== "string" ||
      spec.paths === null ||
      typeof spec.paths !== "object" ||
      Object.keys(spec.paths).length === 0
    ) {
      throw new Error(`${entry.url} is not a nonempty OpenAPI document`);
    }
    const output = `${entry.component}_${entry.version}.json`;
    const paths = Object.keys(spec.paths).length;
    console.log(`Writing ${SPECS_DIR}/${output} (${entry.name}, ${paths} paths) …`);
    await writeFile(`${SPECS_DIR}/${output}`, JSON.stringify(spec, null, 2) + "\n");
    manifest.push({
      name: entry.name,
      component: entry.component,
      version: entry.version,
      url: entry.url,
      output,
      title: String((spec.info as { title?: unknown } | undefined)?.title ?? ""),
      openapi: spec.openapi,
      paths,
    });
  }

  await writeFile(`${SPECS_DIR}/_manifest.json`, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`Done! ${manifest.length} TicketCo OpenAPI document(s) → ${SPECS_DIR}`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
