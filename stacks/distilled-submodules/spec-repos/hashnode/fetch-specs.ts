#!/usr/bin/env node
/**
 * Introspects the Hashnode GraphQL API (https://gql-beta.hashnode.com/)
 * and writes the introspection schema JSON to ../specs/schema.json.
 *
 * Usage:
 *   node fetch-specs.ts
 */

import { existsSync, mkdirSync } from "fs";
import { writeFile } from "fs/promises";

const GRAPHQL_URL = "https://gql-beta.hashnode.com/";
const SPECS_DIR = "../specs";
const OUTPUT_PATH = `${SPECS_DIR}/schema.json`;

/**
 * Standard GraphQL introspection query (matching graphql-js getIntrospectionQuery),
 * inlined so the mirror needs no external runtime dependencies.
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

if (!existsSync(SPECS_DIR)) {
  mkdirSync(SPECS_DIR, { recursive: true });
}

async function main() {
  console.log(`Introspecting Hashnode GraphQL endpoint ${GRAPHQL_URL}...`);
  const response = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "user-agent": "distilled.cloud-hashnode-spec-mirror",
    },
    body: JSON.stringify({ query: INTROSPECTION_QUERY }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Failed to introspect ${GRAPHQL_URL}: ${response.status} ${response.statusText} -- ${body}`,
    );
  }

  const payload = (await response.json()) as {
    data?: { __schema?: { types?: unknown } };
    errors?: unknown;
  };

  if (payload.errors || !Array.isArray(payload.data?.__schema?.types)) {
    throw new Error(`GraphQL introspection failed: ${JSON.stringify(payload.errors)}`);
  }

  console.log(`Writing ${OUTPUT_PATH}...`);
  await writeFile(OUTPUT_PATH, JSON.stringify(payload.data, null, 2) + "\n");
  console.log(`Done! ${payload.data.__schema.types.length} GraphQL types`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
