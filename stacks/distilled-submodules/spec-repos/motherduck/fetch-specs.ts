#!/usr/bin/env node
/**
 * Fetches MotherDuck's API descriptions to ../specs/.
 *
 * - The REST API: ONE OpenAPI 3.0 document, the same file MotherDuck's
 *   documentation site renders. There is no git repo and no versioned URL, so
 *   the mirror simply snapshots it.
 * - The remote MCP server: each tool's name, description and schemas from
 *   its `tools/list`. The server answers 401 without a token, so this needs
 *   `MOTHERDUCK_TOKEN`: in the mirror's workflow it is the repository's
 *   Actions secret, written by stacks/distilled-monorepo.
 * - The MCP tool reference: MotherDuck's documentation of each tool, as the
 *   one Markdown file the docs publish for it. `tools/list` declares no
 *   result schemas; each tool's page does, under "Output schema".
 *
 * Usage:
 *   MOTHERDUCK_TOKEN=<token> node fetch-specs.ts
 *
 * The specs are saved to:
 *   ../specs/openapi.json
 *   ../specs/mcp-tools.json
 *   ../specs/mcp-docs.md
 */

const OPENAPI_SPEC_URL = "https://api.motherduck.com/docs/specs";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/openapi.json`;
const MCP_URL = "https://api.motherduck.com/mcp";
const MCP_TOOLS_PATH = `${SPECS_DIR}/mcp-tools.json`;
const MCP_DOCS_URL = "https://motherduck.com/docs/sql-reference/mcp/llms-full.txt";
const MCP_DOCS_PATH = `${SPECS_DIR}/mcp-docs.md`;

import { existsSync, mkdirSync } from "fs";
import { writeFile } from "fs/promises";

// Ensure the specs directory exists
if (!existsSync(SPECS_DIR)) {
  mkdirSync(SPECS_DIR, { recursive: true });
}

async function main() {
  console.log(`Fetching OpenAPI spec from ${OPENAPI_SPEC_URL}...`);

  const response = await fetch(OPENAPI_SPEC_URL, {
    headers: {
      accept: "application/json",
      "user-agent": "distilled.cloud-motherduck-spec-mirror",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch OpenAPI spec: ${response.status} ${response.statusText}`);
  }

  const spec = (await response.json()) as Record<string, unknown>;

  // Fail here rather than three steps later in the generator: a login page or
  // a gutted response is still valid JSON, but it is not an OpenAPI document.
  if (typeof spec.openapi !== "string" || spec.paths === undefined) {
    throw new Error(
      `${OPENAPI_SPEC_URL} returned JSON without \`openapi\`/\`paths\` — not an OpenAPI document`,
    );
  }

  console.log(`Writing spec to ${OUTPUT_PATH}...`);
  // 2-space indent + trailing newline, matching the package's own downloader,
  // so a whitespace-only change upstream produces no diff.
  await writeFile(OUTPUT_PATH, JSON.stringify(spec, null, 2) + "\n");

  console.log(`Done! OpenAPI ${spec.openapi} — ${Object.keys(spec.paths as object).length} paths`);
}

/** The JSON-RPC message of a reply sent as JSON or as one SSE `data:` event. */
function parseJsonRpc(text: string): Record<string, unknown> {
  const data = text
    .split(/\r?\n/)
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice("data:".length).trim())
    .join("");
  return JSON.parse(data === "" ? text : data) as Record<string, unknown>;
}

interface McpTool {
  name: string;
  description?: string;
  inputSchema?: unknown;
  outputSchema?: unknown;
}

async function listTools(token: string): Promise<McpTool[]> {
  const tools: McpTool[] = [];
  let cursor: string | undefined;
  do {
    const response = await fetch(MCP_URL, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "user-agent": "distilled.cloud-motherduck-spec-mirror",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/list",
        ...(cursor === undefined ? {} : { params: { cursor } }),
      }),
    });
    if (!response.ok) {
      throw new Error(`tools/list failed: ${response.status} ${response.statusText}`);
    }
    const message = parseJsonRpc(await response.text());
    const result = message.result as { tools?: McpTool[]; nextCursor?: string } | undefined;
    if (!Array.isArray(result?.tools)) {
      throw new Error(`tools/list returned no tools: ${JSON.stringify(message.error ?? message)}`);
    }
    // Only what the generator reads. The rest (`_meta` UI resource URIs that
    // carry a build id, `annotations`, `execution`) would commit a diff on
    // every MotherDuck release without changing the SDK.
    for (const { name, description, inputSchema, outputSchema } of result.tools) {
      if (typeof name !== "string" || inputSchema === undefined) {
        throw new Error(`tools/list returned a tool without a name or an inputSchema`);
      }
      tools.push({ name, description, inputSchema, outputSchema });
    }
    cursor = result.nextCursor;
  } while (cursor !== undefined);
  return tools;
}

/**
 * In the mirror's workflow the token is the repository's Actions secret, and
 * a missing one is a broken mirror: fail. Anywhere else, skip without it.
 */
async function fetchMcpTools() {
  const token = process.env.MOTHERDUCK_TOKEN;
  if (token === undefined || token === "") {
    if (process.env.GITHUB_ACTIONS === "true") {
      throw new Error("MOTHERDUCK_TOKEN is not set: the mirror cannot read the MCP server's tools");
    }
    console.log(
      `Skipping the MCP tools: MOTHERDUCK_TOKEN is not set. ${MCP_TOOLS_PATH} is left as it is.`,
    );
    return;
  }

  console.log(`Fetching tools/list from ${MCP_URL}...`);
  const tools = await listTools(token);
  if (tools.length === 0) throw new Error("tools/list returned an empty list");
  // Sorted by name, so the server's ordering never shows up as a diff.
  tools.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  await writeFile(MCP_TOOLS_PATH, JSON.stringify({ tools }, null, 2) + "\n");
  console.log(`Done! ${tools.length} MCP tools`);
}

async function fetchMcpDocs() {
  console.log(`Fetching the MCP tool reference from ${MCP_DOCS_URL}...`);
  const response = await fetch(MCP_DOCS_URL, {
    headers: { "user-agent": "distilled.cloud-motherduck-spec-mirror" },
  });
  if (!response.ok) {
    throw new Error(
      `Failed to fetch the MCP tool reference: ${response.status} ${response.statusText}`,
    );
  }
  const text = await response.text();
  const pages = text.split("\nSource: ").length - 1;
  if (pages === 0 || !text.includes("## Output schema")) {
    throw new Error(
      `${MCP_DOCS_URL} is not the MCP tool reference: no page with an "Output schema"`,
    );
  }
  // The file is stamped with the day it was built; without that line an
  // unchanged reference produces no diff.
  await writeFile(MCP_DOCS_PATH, text.replace(/^Generated: \d{4}-\d{2}-\d{2}\n\n?/m, ""));
  console.log(`Done! ${pages} pages`);
}

main()
  .then(fetchMcpDocs)
  .then(fetchMcpTools)
  .catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
  });
