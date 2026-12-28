#!/usr/bin/env node
/**
 * Fetches the Shopify Admin GraphQL API schema (2026-10) to ../specs/schema.json.
 *
 * Uses Shopify's official unauthenticated introspection proxy at
 * https://shopify.dev/admin-graphql-direct-proxy/<apiVersion>.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Optional env:
 *   SHOPIFY_API_VERSION  API version to introspect (default: "2026-10")
 */

import { mkdirSync } from "fs";
import { rename, writeFile } from "fs/promises";

const API_VERSION_RE = /^(?:\d{4}-(?:01|04|07|10)|unstable)$/;
const API_VERSION = (process.env.SHOPIFY_API_VERSION ?? "2026-10").trim();
if (!API_VERSION_RE.test(API_VERSION)) {
  throw new Error(
    `Invalid SHOPIFY_API_VERSION "${API_VERSION}". Expected quarterly "YYYY-{01,04,07,10}" or "unstable".`,
  );
}
const SCHEMA_URL = `https://shopify.dev/admin-graphql-direct-proxy/${encodeURIComponent(API_VERSION)}`;
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/schema.json`;
const TEMP_PATH = `${OUTPUT_PATH}.tmp`;
const FETCH_TIMEOUT_MS = 60_000;

/**
 * The query `graphql-js`'s `getIntrospectionQuery()` builds with its default
 * options, spelled out so the mirror needs no `graphql` dependency.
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

mkdirSync(SPECS_DIR, { recursive: true });

async function main() {
  console.log(`Introspecting Shopify Admin GraphQL schema (${API_VERSION}) from ${SCHEMA_URL}...`);
  const response = await fetch(SCHEMA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ query: INTROSPECTION_QUERY }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Failed to introspect ${SCHEMA_URL}: ${response.status} ${response.statusText} - ${body}`,
    );
  }
  const payload = (await response.json()) as {
    data?: {
      __schema?: {
        queryType?: { name?: unknown };
        mutationType?: { name?: unknown };
        types?: Array<{ name?: unknown; fields?: unknown }>;
      };
    };
    errors?: unknown;
  };
  const schema = payload.data?.__schema;
  if (
    payload.errors ||
    !schema ||
    typeof schema.queryType?.name !== "string" ||
    typeof schema.mutationType?.name !== "string" ||
    !Array.isArray(schema.types) ||
    schema.types.length === 0
  ) {
    throw new Error(`GraphQL introspection validation failed: ${JSON.stringify(payload.errors)}`);
  }
  const byName = new Map(schema.types.map((t) => [t.name, t]));
  const queryRoot = byName.get(schema.queryType.name);
  const mutationRoot = byName.get(schema.mutationType.name);
  if (
    !queryRoot ||
    !Array.isArray(queryRoot.fields) ||
    queryRoot.fields.length === 0 ||
    !mutationRoot ||
    !Array.isArray(mutationRoot.fields) ||
    mutationRoot.fields.length === 0
  ) {
    throw new Error("GraphQL introspection schema is missing QueryRoot or Mutation fields");
  }
  console.log(`Writing ${OUTPUT_PATH} (${schema.types.length} types)...`);
  await writeFile(TEMP_PATH, `${JSON.stringify(payload.data, null, 2)}\n`);
  await rename(TEMP_PATH, OUTPUT_PATH);
  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
