/**
 * Compile a JSON Schema into a TypeScript type expression.
 *
 * Handles type, anyOf, oneOf, enum, const, properties, required,
 * additionalProperties, items and description. Validation and annotation
 * keywords (bounds, pattern, format, title, default, x-*, …) have no
 * TypeScript form and are ignored; any other type-shaping keyword throws.
 */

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

const unique = (members: readonly string[]): readonly string[] => [...new Set(members)];

const union = (members: readonly string[]): string => {
  const distinct = unique(members);
  return distinct.length === 0 ? "never" : distinct.join(" | ");
};

/** `source` names the schema in errors, e.g. `EnvironmentConfig`. */
export const jsonSchemaToTs = (schema: JsonSchema, source: string, indent = ""): string => {
  const fail = (message: string, at: string): never => {
    throw new Error(`${source}: ${message} at ${at}`);
  };

  const typeOf = (node: JsonSchema, pad: string, at: string): readonly string[] => {
    for (const key of Object.keys(node))
      if (UNSUPPORTED.has(key)) fail(`unsupported JSON Schema keyword "${key}"`, at);
    if (node.const !== undefined) return [JSON.stringify(node.const)];
    if (node.enum !== undefined) return unique(node.enum.map((value) => JSON.stringify(value)));
    if (node.anyOf !== undefined && node.oneOf !== undefined)
      fail(`conflicting "anyOf" and "oneOf"`, at);
    const alternatives = node.anyOf
      ? { keyword: "anyOf", members: node.anyOf }
      : node.oneOf
        ? { keyword: "oneOf", members: node.oneOf }
        : undefined;
    if (alternatives) {
      for (const sibling of ["type", "properties", "additionalProperties", "items"] as const)
        if (node[sibling] !== undefined)
          fail(`conflicting "${alternatives.keyword}" and "${sibling}"`, at);
      const members = unique(
        alternatives.members.flatMap((member, index) =>
          typeOf(member, pad, `${at}/${alternatives.keyword}/${index}`),
        ),
      );
      return members.includes("null")
        ? [...members.filter((member) => member !== "null"), "null"]
        : members;
    }
    const hasObject = node.properties !== undefined || node.additionalProperties !== undefined;
    const hasArray = node.items !== undefined;
    if (node.type === undefined && hasObject && hasArray)
      fail(`conflicting object and "items" keywords`, at);
    const types =
      typeof node.type === "string"
        ? [node.type]
        : node.type !== undefined
          ? node.type
          : hasObject
            ? ["object"]
            : hasArray
              ? ["array"]
              : [];
    if (types.length === 0) return node.type !== undefined ? [] : ["unknown"];
    return unique(types.flatMap((type) => primitive(type, node, pad, at)));
  };

  const primitive = (
    type: string,
    node: JsonSchema,
    pad: string,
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
        const items = node.items;
        if (Array.isArray(items)) return fail(`unsupported tuple "items"`, `${at}/items`);
        if (items === false) return ["readonly []"];
        const item =
          items === undefined || items === true
            ? "unknown"
            : union(typeOf(items as JsonSchema, pad, `${at}/items`));
        return [`ReadonlyArray<${item}>`];
      }
      case "object":
        return [objectType(node, pad, at)];
      default:
        return fail(`unsupported type "${type}"`, at);
    }
  };

  const objectType = (node: JsonSchema, pad: string, at: string): string => {
    const inner = `${pad}  `;
    const required = new Set(node.required ?? []);
    const entries = Object.entries(node.properties ?? {});
    const members = entries.map(([name, property]) => {
      const key = IDENTIFIER.test(name) ? name : JSON.stringify(name);
      const isRequired = required.has(name);
      const types = typeOf(property, inner, `${at}/properties/${name}`);
      const ts = union(isRequired ? types : [...types, "undefined"]);
      return `${doc(property.description, inner)}${inner}readonly ${key}${isRequired ? "" : "?"}: ${ts};\n`;
    });
    const extra = node.additionalProperties;
    if (entries.length === 0) {
      if (extra === false) return "Readonly<Record<string, never>>";
      if (extra === undefined || extra === true) return "Readonly<Record<string, unknown>>";
      const value = union(typeOf(extra, inner, `${at}/additionalProperties`));
      return `{\n${inner}readonly [key: string]: ${value};\n${pad}}`;
    }
    // A typed index signature would also have to accept every declared member's type.
    if (extra !== undefined && extra !== false) {
      if (extra !== true) typeOf(extra, inner, `${at}/additionalProperties`);
      members.push(`${inner}readonly [key: string]: unknown;\n`);
    }
    return `{\n${members.join("")}${pad}}`;
  };

  return union(typeOf(schema, indent, "#"));
};
