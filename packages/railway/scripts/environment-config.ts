/**
 * Compile Railway's environment config JSON Schema into TypeScript.
 *
 * Input:  specs/spec-mirror-railway/specs/environment.schema.json (the schema
 *         the `EnvironmentConfig` GraphQL scalar's description links to,
 *         fetched by the mirror next to schema.json)
 * Output: the source of src/environment-config.ts
 *
 * Covers the keywords that schema uses: type, anyOf, oneOf, enum, const,
 * properties, required, additionalProperties, items, description.
 * Validation, annotation, and vendor metadata keywords (bounds, pattern,
 * format, title, default, examples, deprecated, x-*, etc.) have no TypeScript
 * counterpart and are ignored; unhandled type-shaping keywords throw.
 */

import * as fs from "node:fs";
import { resolveSpecPath } from "../../dev/src/codegen/spec-path.ts";

export const ENVIRONMENT_SCHEMA = "specs/spec-mirror-railway/specs/environment.schema.json";

const SCHEMA_URL = "https://backboard.railway.com/schema/environment.schema.json";

export interface JsonSchema {
  readonly type?: string | readonly string[];
  readonly description?: string;
  readonly anyOf?: readonly JsonSchema[];
  readonly oneOf?: readonly JsonSchema[];
  readonly enum?: readonly unknown[];
  readonly const?: unknown;
  readonly properties?: Readonly<Record<string, JsonSchema>>;
  readonly required?: readonly string[];
  readonly additionalProperties?: boolean | JsonSchema;
  readonly items?: boolean | JsonSchema | readonly JsonSchema[];
  readonly [key: string]: unknown;
}

const UNSUPPORTED = new Set([
  "$ref",
  "$defs",
  "definitions",
  "allOf",
  "not",
  "if",
  "then",
  "else",
  "patternProperties",
  "prefixItems",
  "contains",
  "dependentSchemas",
  "dependentRequired",
  "unevaluatedProperties",
  "unevaluatedItems",
]);

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

const doc = (description: string | undefined, indent: string): string => {
  const trimmed = description?.replace(/\r\n?/g, "\n").trim();
  return trimmed
    ? `${indent}/** ${trimmed.replace(/\*\//g, "*\\/").replace(/\n/g, `\n${indent} * `)} */\n`
    : "";
};

const dedupe = (members: readonly string[]): readonly string[] => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const member of members) {
    if (!seen.has(member)) {
      seen.add(member);
      out.push(member);
    }
  }
  return out;
};

const formatUnion = (members: readonly string[]): string => {
  const unique = dedupe(members);
  return unique.length === 0 ? "never" : unique.join(" | ");
};

const typeOf = (schema: JsonSchema, indent: string, at: string): readonly string[] => {
  for (const key of Object.keys(schema))
    if (UNSUPPORTED.has(key))
      throw new Error(`environment.schema.json: unsupported "${key}" at ${at}`);
  if (schema.const !== undefined) return [JSON.stringify(schema.const)];
  if (schema.enum !== undefined) return dedupe(schema.enum.map((value) => JSON.stringify(value)));
  if (schema.anyOf !== undefined && schema.oneOf !== undefined) {
    throw new Error(`environment.schema.json: conflicting "anyOf" and "oneOf" at ${at}`);
  }
  const union = schema.anyOf
    ? { keyword: "anyOf", members: schema.anyOf }
    : schema.oneOf
      ? { keyword: "oneOf", members: schema.oneOf }
      : undefined;
  if (union) {
    for (const sibling of ["type", "properties", "additionalProperties", "items"] as const) {
      if (schema[sibling] !== undefined) {
        throw new Error(
          `environment.schema.json: conflicting "${union.keyword}" and "${sibling}" at ${at}`,
        );
      }
    }
    const members = dedupe(
      union.members.flatMap((member, index) =>
        typeOf(member, indent, `${at}/${union.keyword}/${index}`),
      ),
    );
    return members.includes("null")
      ? [...members.filter((member) => member !== "null"), "null"]
      : members;
  }
  const hasObject = schema.properties !== undefined || schema.additionalProperties !== undefined;
  const hasArray = schema.items !== undefined;
  if (schema.type === undefined && hasObject && hasArray) {
    throw new Error(`environment.schema.json: conflicting object and "items" keywords at ${at}`);
  }
  const types =
    typeof schema.type === "string"
      ? [schema.type]
      : schema.type !== undefined
        ? schema.type
        : hasObject
          ? ["object"]
          : hasArray
            ? ["array"]
            : [];
  if (types.length === 0) return schema.type !== undefined ? [] : ["unknown"];
  return dedupe(types.flatMap((type) => primitive(type, schema, indent, at)));
};

const isTupleItems = (value: unknown): value is readonly JsonSchema[] => Array.isArray(value);

const primitive = (
  type: string,
  schema: JsonSchema,
  indent: string,
  at: string,
): readonly string[] => {
  switch (type) {
    case "string":
      return ["string"];
    case "integer":
    case "number":
      return ["number"];
    case "boolean":
      return ["boolean"];
    case "null":
      return ["null"];
    case "array": {
      const items = schema.items;
      if (isTupleItems(items)) {
        throw new Error(`environment.schema.json: unsupported tuple "items" at ${at}/items`);
      }
      if (items === false) {
        return ["readonly []"];
      }
      const item =
        items === undefined || items === true
          ? "unknown"
          : formatUnion(typeOf(items, indent, `${at}/items`));
      return [`ReadonlyArray<${item}>`];
    }
    case "object":
      return [objectType(schema, indent, at)];
    default:
      throw new Error(`environment.schema.json: unsupported type "${type}" at ${at}`);
  }
};

const objectType = (schema: JsonSchema, indent: string, at: string): string => {
  const inner = `${indent}  `;
  const requiredSet = new Set(schema.required ?? []);
  const entries = Object.entries(schema.properties ?? {});
  const members = entries.map(([name, property]) => {
    const prop = IDENTIFIER.test(name) ? name : JSON.stringify(name);
    const required = requiredSet.has(name);
    const types = typeOf(property, inner, `${at}/properties/${name}`);
    const ts = formatUnion(required ? types : [...types, "undefined"]);
    return `${doc(property.description, inner)}${inner}readonly ${prop}${required ? "" : "?"}: ${ts};\n`;
  });
  const extra = schema.additionalProperties;
  if (entries.length === 0) {
    if (extra === false) return "Readonly<Record<string, never>>";
    if (extra === undefined || extra === true) return "Readonly<Record<string, unknown>>";
    const value = formatUnion(typeOf(extra, inner, `${at}/additionalProperties`));
    return `{\n${inner}readonly [key: string]: ${value};\n${indent}}`;
  }
  // Open object: keys beyond the declared members are typed `unknown`.
  // A typed value (JSON Schema `additionalProperties: { ... }`) would have
  // to accept every declared member's type too, so it stays `unknown`.
  if (extra !== undefined && extra !== false) {
    if (extra !== true) typeOf(extra, inner, `${at}/additionalProperties`);
    members.push(`${inner}readonly [key: string]: unknown;\n`);
  }
  return `{\n${members.join("")}${indent}}`;
};

export const generateEnvironmentConfig = (schema: JsonSchema, source: string): string =>
  [
    `/**`,
    ` * Railway environment config, the \`EnvironmentConfig\` GraphQL scalar.`,
    ` *`,
    ` * Generated by scripts/environment-config.ts from ${source}.`,
    ` * Do not edit.`,
    ` */`,
    `export type EnvironmentConfig = ${formatUnion(typeOf(schema, "", "#"))};`,
    ``,
  ].join("\n");

/** Read the mirrored schema, or say how to get it when the mirror lacks it. */
export const readEnvironmentConfigSchema = (root: string): JsonSchema => {
  const file = resolveSpecPath(root, ENVIRONMENT_SCHEMA);
  if (!fs.existsSync(file)) {
    throw new Error(
      `${file} is missing. The mirror's fetch-specs.ts fetches it from ` +
        `${SCHEMA_URL}; update the submodule ` +
        `(pnpm --filter @distilled.cloud/railway run specs:update), or, until the ` +
        `mirror carries it, generate from a local copy of the mirror:\n` +
        `  pnpm specs:local railway\n` +
        `  DISTILLED_SPECS_LOCAL=1 pnpm generate railway`,
    );
  }
  return JSON.parse(fs.readFileSync(file, "utf8"));
};
