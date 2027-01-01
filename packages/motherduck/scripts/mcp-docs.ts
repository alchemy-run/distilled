/**
 * mcp-docs -- read each MCP tool's result schema out of MotherDuck's
 * documentation.
 *
 * The server's `tools/list` declares no `outputSchema`. The tool reference
 * (https://motherduck.com/docs/sql-reference/mcp/, mirrored as
 * `mcp-docs.md`) has one page per tool, headed `# <tool_name>`, whose
 * "Output schema" section holds the result as annotated JSON:
 *
 *   {
 *     "success": boolean,
 *     "tables": [                    // List of tables and views (on success)
 *       { "name": string, "comment": string | null }
 *     ]
 *   }
 *
 * `outputSchemas` turns each into a JSON Schema. The pages do not say which
 * members are always present, so none is required. A member is nullable when
 * its type says `| null` or its comment mentions null ("null until set").
 */

export type JsonSchema = Record<string, unknown>;

const PRIMITIVES: Record<string, JsonSchema> = {
  string: { type: "string" },
  number: { type: "number" },
  boolean: { type: "boolean" },
  true: { type: "boolean" },
  false: { type: "boolean" },
  object: { type: "object", additionalProperties: true },
  array: { type: "array", items: {} },
  any: {},
};

/** One annotated-JSON block as a JSON Schema. Throws on text it cannot read. */
const parseBlock = (block: string, where: string): JsonSchema => {
  // Comments come off first, keyed by line, so a member can pick up its own.
  const comments = new Map<number, string>();
  const text = block
    .split("\n")
    .map((line, index) => {
      const at = line.search(/\s\/\/\s?/);
      if (at === -1) return line;
      comments.set(
        index,
        line
          .slice(at)
          .replace(/^\s\/\/\s?/, "")
          .trim(),
      );
      return line.slice(0, at);
    })
    .join("\n");

  let i = 0;
  const fail = (expected: string): never => {
    throw new Error(`${where}: expected ${expected} at "${text.slice(i, i + 30)}"`);
  };
  const skip = () => {
    while (i < text.length && " \t\n,".includes(text[i]!)) i++;
  };
  const lineAt = () => text.slice(0, i).split("\n").length - 1;
  const string = (): string => {
    const end = text.indexOf('"', i + 1);
    if (text[i] !== '"' || end === -1) fail("a string");
    const value = text.slice(i + 1, end);
    i = end + 1;
    return value;
  };

  const orNull = (schema: JsonSchema): JsonSchema => {
    const suffix = /^[ \t]*\|[ \t]*null\b/.exec(text.slice(i));
    if (suffix === null) return schema;
    i += suffix[0].length;
    return { ...schema, nullable: true };
  };

  const value = (): JsonSchema => {
    skip();
    if (text[i] === "{") {
      i++;
      const properties: Record<string, JsonSchema> = {};
      for (skip(); text[i] !== "}"; skip()) {
        if (i >= text.length) fail('"}"');
        const line = lineAt();
        const key = string();
        skip();
        if (text[i] !== ":") fail('":"');
        i++;
        const member = value();
        const comment = comments.get(line);
        if (comment !== undefined) {
          member.description =
            member.description === undefined
              ? comment
              : `${comment.replace(/\.?$/, ".")} ${String(member.description)}`;
          if (/\bnull\b/.test(comment)) member.nullable = true;
        }
        properties[key] = member;
      }
      i++;
      // `{ "<key>": "<value>" }` is the docs' notation for a free-form map.
      return orNull(
        Object.keys(properties).every((key) => key.startsWith("<"))
          ? { type: "object", additionalProperties: true }
          : { type: "object", properties },
      );
    }
    if (text[i] === "[") {
      i++;
      skip();
      const items = text[i] === "]" ? {} : value();
      skip();
      if (text[i] !== "]") fail('"]"');
      i++;
      return orNull({ type: "array", items });
    }

    // `string | null`, `"table" | "view"`, `string[]`, `any[][]`
    const alternatives: JsonSchema[] = [];
    const literals: string[] = [];
    let nullable = false;
    for (;;) {
      while (text[i] === " " || text[i] === "\t") i++;
      let schema: JsonSchema | undefined;
      if (text[i] === '"') {
        literals.push(string());
      } else {
        const word = /^[A-Za-z]+/.exec(text.slice(i))?.[0];
        if (word === undefined) return fail("a type");
        i += word.length;
        if (word === "null") nullable = true;
        else schema = PRIMITIVES[word] ?? fail(`a known type, not "${word}"`);
      }
      while (text.startsWith("[]", i)) {
        i += 2;
        schema = { type: "array", items: schema ?? {} };
      }
      if (schema !== undefined) alternatives.push(schema);
      const bar = /^[ \t]*\|/.exec(text.slice(i));
      if (bar === null) break;
      i += bar[0].length;
    }
    // A union of string literals stays an open string: the page lists the
    // values it knows, and the server adds new ones without notice.
    const schema: JsonSchema =
      alternatives[0] !== undefined
        ? { ...alternatives[0] }
        : literals.length > 0
          ? { type: "string", description: `One of ${literals.map((l) => `\`${l}\``).join(", ")}.` }
          : {};
    if (nullable) schema.nullable = true;
    return schema;
  };

  const schema = value();
  if (schema.type !== "object" || schema.properties === undefined) fail("an object");
  return schema;
};

/**
 * The result schema of every tool whose page has an "Output schema" (or
 * "Output") section with a JSON block, by tool name. The first block is the
 * success result; a second one, where a page has it, is the failure.
 */
export const outputSchemas = (markdown: string): Map<string, JsonSchema> => {
  const schemas = new Map<string, JsonSchema>();
  for (const page of markdown.split(/\n---\n\nSource: /).slice(1)) {
    const tool = /^# ([a-z_]+)\s*$/m.exec(page)?.[1];
    const section = /^## Output(?: schema)?\s*\n([\s\S]*?)(?=^## )/m.exec(page)?.[1];
    const block = section === undefined ? undefined : /```json\n([\s\S]*?)```/.exec(section)?.[1];
    if (tool === undefined || block === undefined) continue;
    schemas.set(tool, parseBlock(block, `mcp-docs.md, ${tool}`));
  }
  return schemas;
};
