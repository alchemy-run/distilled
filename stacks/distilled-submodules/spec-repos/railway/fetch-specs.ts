#!/usr/bin/env node
/**
 * Fetches the Railway API spec(s) to ../specs/.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Sources may be OpenAPI documents (fetched via GET), GraphQL endpoints
 * (introspected via POST) or JSON Schemas (fetched via GET). Each writes a
 * single JSON file.
 *
 * If a source requires authentication, set SPEC_API_TOKEN in the environment
 * — it will be sent as `Authorization: Bearer <token>`.
 */

import { existsSync, mkdirSync } from "fs";
import { writeFile } from "fs/promises";
import YAML from "yaml";

interface SpecSource {
  url: string;
  type: "openapi" | "graphql" | "json-schema";
  output: string;
}

const SOURCES: SpecSource[] = [
  {
    url: "https://backboard.railway.com/graphql/v2",
    type: "graphql",
    output: "schema",
  },
  {
    // The JSON Schema of the EnvironmentConfig scalar; the scalar's description links it.
    url: "https://backboard.railway.com/schema/environment.schema.json",
    type: "json-schema",
    output: "environment.schema",
  },
];
const SPECS_DIR = "../specs";

/**
 * The query `graphql-js` 16.14's `getIntrospectionQuery()` builds with its
 * default options, spelled out so the mirror needs no `graphql` dependency.
 */
const INTROSPECTION_QUERY = `query IntrospectionQuery {
  __schema {
    queryType { name kind }
    mutationType { name kind }
    subscriptionType { name kind }
    types { ...FullType }
    directives { name description locations args { ...InputValue } }
  }
}
fragment FullType on __Type {
  kind name description
  fields(includeDeprecated: true) {
    name description args { ...InputValue } type { ...TypeRef }
    isDeprecated deprecationReason
  }
  inputFields { ...InputValue }
  interfaces { ...TypeRef }
  enumValues(includeDeprecated: true) { name description isDeprecated deprecationReason }
  possibleTypes { ...TypeRef }
}
fragment InputValue on __InputValue { name description type { ...TypeRef } defaultValue }
fragment TypeRef on __Type {
  kind name
  ofType { name kind ofType { name kind ofType { name kind ofType { name kind ofType { name kind
    ofType { name kind ofType { name kind ofType { name kind ofType { name kind } } } } } } } } }
}`;

const MAX_ATTEMPTS = 3;
const FETCH_TIMEOUT_MS = 30_000;

class HttpError extends Error {
  readonly status: number;
  constructor(status: number, statusText: string, body?: string) {
    super(body ? `HTTP ${status} ${statusText} - ${body}` : `HTTP ${status} ${statusText}`);
    this.status = status;
  }
}

const isTransient = (e: unknown): boolean =>
  !(e instanceof HttpError) || e.status === 408 || e.status === 429 || e.status >= 500;

async function fetchText(url: string, init: RequestInit = {}): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!response.ok) {
        const body = init.method === "POST" ? await response.text() : undefined;
        throw new HttpError(response.status, response.statusText, body);
      }
      return await response.text();
    } catch (e) {
      if (attempt >= MAX_ATTEMPTS || !isTransient(e)) {
        throw new Error(`Failed to fetch ${url}: ${(e as Error).message}`, { cause: e });
      }
      console.log(`  attempt ${attempt} failed (${(e as Error).message}), retrying...`);
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}

function parseSpec(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return YAML.parse(body);
  }
}

function authHeaders(): Record<string, string> {
  const token = process.env.SPEC_API_TOKEN;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface FetchedSpec {
  readonly outputPath: string;
  readonly content: string;
}

async function fetchOpenApi(src: SpecSource): Promise<FetchedSpec> {
  console.log(`Fetching OpenAPI spec from ${src.url}...`);
  const spec = parseSpec(await fetchText(src.url, { headers: authHeaders() }));
  return {
    outputPath: `${SPECS_DIR}/${src.output}.json`,
    content: JSON.stringify(spec, null, 2) + "\n",
  };
}

async function fetchGraphQL(src: SpecSource): Promise<FetchedSpec> {
  console.log(`Introspecting GraphQL endpoint ${src.url}...`);
  const text = await fetchText(src.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify({ query: INTROSPECTION_QUERY }),
  });
  const payload = JSON.parse(text) as {
    data?: { __schema?: { types?: unknown } };
    errors?: unknown;
  };
  if (payload.errors || !Array.isArray(payload.data?.__schema?.types)) {
    throw new Error(`GraphQL introspection errors: ${JSON.stringify(payload.errors)}`);
  }
  return {
    outputPath: `${SPECS_DIR}/${src.output}.json`,
    content: JSON.stringify(payload.data, null, 2) + "\n",
  };
}

async function fetchJsonSchema(src: SpecSource): Promise<FetchedSpec> {
  console.log(`Fetching JSON Schema from ${src.url}...`);
  const schema = JSON.parse(await fetchText(src.url, { headers: authHeaders() })) as unknown;
  const properties =
    typeof schema === "object" && schema !== null && !Array.isArray(schema)
      ? (schema as Record<string, unknown>).properties
      : undefined;
  if (typeof properties !== "object" || properties === null || Array.isArray(properties)) {
    throw new Error(`${src.url} is not a JSON Schema object`);
  }
  return {
    outputPath: `${SPECS_DIR}/${src.output}.json`,
    content: JSON.stringify(schema, null, 2) + "\n",
  };
}

async function main() {
  const fetched: FetchedSpec[] = [];
  for (const src of SOURCES) {
    if (src.type === "graphql") {
      fetched.push(await fetchGraphQL(src));
    } else if (src.type === "json-schema") {
      fetched.push(await fetchJsonSchema(src));
    } else {
      fetched.push(await fetchOpenApi(src));
    }
  }
  if (!existsSync(SPECS_DIR)) {
    mkdirSync(SPECS_DIR, { recursive: true });
  }
  for (const spec of fetched) {
    console.log(`Writing ${spec.outputPath}...`);
    await writeFile(spec.outputPath, spec.content);
  }
  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
