export type JsonSchemaType =
  | "string"
  | "integer"
  | "number"
  | "boolean"
  | "object"
  | "array"
  | "null";

export interface JsonSchemaObject {
  readonly type?: JsonSchemaType | ReadonlyArray<JsonSchemaType>;
  readonly description?: string;
  readonly format?: string;
  readonly minimum?: number;
  readonly maximum?: number;
  readonly properties?: Readonly<Record<string, JsonSchemaObject>>;
  readonly required?: ReadonlyArray<string>;
  readonly items?: JsonSchemaObject;
  readonly additionalProperties?: boolean;
}

export interface ControlEvent {
  readonly name: string;
  readonly scope: "server" | "session";
  readonly description: string;
  readonly payload: JsonSchemaObject;
}

export interface BlockEvent {
  readonly creator: string;
  readonly name: string;
  readonly description: string | undefined;
  readonly payload: JsonSchemaObject;
}

const SECTION_HEADING = "## Event Reference";
const EVENT_HEADING = /^### `([a-z][a-z0-9_]*)`$/;
const FIELD_LINE = /^( *)- `([a-z][a-z0-9_]*)` \(([^()]+)\): (\S.*)$/;
const FIELDS_LABEL = "Fields:";
const NO_FIELDS = "None.";
const SESSION_MARKER = "This is a session event.";
const REQUIRED_FLAG = "required";
const NULLABLE_SUFFIX = " or null";
const ARRAY_PREFIX = "array of ";
const INDENT = 2;

const SCALARS: Readonly<Record<string, JsonSchemaType>> = {
  string: "string",
  integer: "integer",
  number: "number",
  boolean: "boolean",
  object: "object",
};

const PLURALS: Readonly<Record<string, JsonSchemaType>> = {
  strings: "string",
  integers: "integer",
  numbers: "number",
  booleans: "boolean",
  objects: "object",
};

type FieldType =
  | { readonly kind: "any" }
  | { readonly kind: "scalar"; readonly type: JsonSchemaType; readonly nullable: boolean }
  | { readonly kind: "array"; readonly item: JsonSchemaType; readonly nullable: boolean };

interface Field {
  readonly name: string;
  readonly type: FieldType;
  readonly required: boolean;
  readonly description: string;
  readonly fields: Field[];
  readonly line: string;
}

const fail = (event: string, line: string, problem: string): never => {
  throw new Error(`llms.txt event ${event}: ${problem}: ${JSON.stringify(line)}`);
};

interface Section {
  readonly lines: string[];
  readonly start: number;
  readonly end: number;
}

const sectionOf = (lines: readonly string[]): Section => {
  const starts = lines.flatMap((line, i) => (line === SECTION_HEADING ? [i] : []));
  if (starts.length !== 1) {
    throw new Error(`llms.txt has ${starts.length} "${SECTION_HEADING}" headings, expected 1`);
  }
  const start = starts[0]! + 1;
  const after = lines.slice(start).findIndex((line) => line.startsWith("## "));
  if (after === -1) throw new Error(`llms.txt "${SECTION_HEADING}" has no following "## " heading`);
  return { lines: lines.slice(start, start + after), start, end: start + after };
};

const FENCE = /^\s*```/;
const EVENT_SHAPED_HEADING = /^#{1,6}[ \t]+`?[a-z][a-z0-9_]*(?![a-z0-9_.])/;
const FIELDS_SHAPED_LINE = /^\W*fields\W*$/i;

const proseLines = (lines: readonly string[]): number[] => {
  const out: number[] = [];
  let fenced = false;
  for (const [i, line] of lines.entries()) {
    if (FENCE.test(line)) fenced = !fenced;
    else if (!fenced) out.push(i);
  }
  return out;
};

const checkComplete = (lines: readonly string[], section: Section): void => {
  for (const i of proseLines(lines)) {
    if (i >= section.start && i < section.end) continue;
    const line = lines[i]!;
    if (EVENT_SHAPED_HEADING.test(line) || FIELDS_SHAPED_LINE.test(line)) {
      throw new Error(
        `llms.txt line ${i + 1} looks like part of an event definition but is outside "${SECTION_HEADING}": ${JSON.stringify(line)}`,
      );
    }
  }
};

const parseType = (event: string, line: string, text: string): FieldType => {
  if (text === "any") return { kind: "any" };
  const nullable = text.endsWith(NULLABLE_SUFFIX);
  const base = nullable ? text.slice(0, -NULLABLE_SUFFIX.length) : text;
  const scalar = SCALARS[base];
  if (scalar !== undefined) return { kind: "scalar", type: scalar, nullable };
  if (base.startsWith(ARRAY_PREFIX)) {
    const item = PLURALS[base.slice(ARRAY_PREFIX.length)];
    if (item !== undefined) return { kind: "array", item, nullable };
  }
  return fail(event, line, `unknown field type "${text}"`);
};

const parseField = (event: string, line: string, match: RegExpExecArray): Field => {
  const [, , name, typeText, description] = match;
  const [typePart, ...flags] = typeText!.split(", ");
  for (const flag of flags) {
    if (flag !== REQUIRED_FLAG) fail(event, line, `unknown field flag "${flag}"`);
  }
  if (flags.length > 1) fail(event, line, "repeated field flag");
  return {
    name: name!,
    type: parseType(event, line, typePart!),
    required: flags.length === 1,
    description: description!,
    fields: [],
    line,
  };
};

const parseFields = (event: string, lines: readonly string[]): Field[] => {
  const root: Field[] = [];
  const stack: { depth: number; field: Field }[] = [];
  for (const line of lines) {
    const match = FIELD_LINE.exec(line);
    if (match === null) return fail(event, line, "not a field line");
    const indent = match[1]!.length;
    if (indent % INDENT !== 0) fail(event, line, `indent of ${indent} spaces`);
    const depth = indent / INDENT;
    if (depth > stack.length)
      fail(event, line, "field nested more than one level below its parent");
    stack.length = depth;
    const field = parseField(event, line, match);
    const siblings = depth === 0 ? root : stack[depth - 1]!.field.fields;
    if (siblings.some((s) => s.name === field.name)) fail(event, line, "duplicate field");
    siblings.push(field);
    stack.push({ depth, field });
  }
  return root;
};

const canHaveFields = (type: FieldType): boolean =>
  (type.kind === "scalar" && type.type === "object") ||
  (type.kind === "array" && type.item === "object");

const typeOf = (type: JsonSchemaType, nullable: boolean): JsonSchemaObject["type"] =>
  nullable ? [type, "null"] : type;

const objectSchema = (event: string, fields: readonly Field[]): JsonSchemaObject => {
  const required = fields.filter((f) => f.required).map((f) => f.name);
  return {
    type: "object",
    properties: Object.fromEntries(fields.map((f) => [f.name, fieldSchema(event, f)])),
    ...(required.length > 0 ? { required } : {}),
  };
};

const fieldSchema = (event: string, field: Field): JsonSchemaObject => {
  const { type, fields, description } = field;
  if (fields.length > 0 && !canHaveFields(type)) {
    fail(event, field.line, "nested fields under a field that is not an object");
  }
  if (type.kind === "any") return { description };
  if (type.kind === "scalar") {
    if (type.type === "object" && fields.length > 0) {
      return { ...objectSchema(event, fields), type: typeOf("object", type.nullable), description };
    }
    return { type: typeOf(type.type, type.nullable), description };
  }
  const items: JsonSchemaObject =
    type.item === "object" && fields.length > 0 ? objectSchema(event, fields) : { type: type.item };
  return { type: typeOf("array", type.nullable), items, description };
};

const isBlank = (line: string | undefined): boolean => line === undefined || line === "";

const parseEvent = (lines: readonly string[]): ControlEvent => {
  const heading = EVENT_HEADING.exec(lines[0]!);
  if (heading === null) return fail("(none)", lines[0]!, "not an event heading");
  const name = heading[1]!;
  let at = 1;
  const expectBlank = (): void => {
    if (!isBlank(lines[at])) fail(name, lines[at]!, "expected a blank line");
    at++;
  };
  expectBlank();
  const paragraph: string[] = [];
  while (!isBlank(lines[at])) {
    const line = lines[at]!;
    if (line === FIELDS_LABEL || line.startsWith("#") || line.startsWith("-")) {
      fail(name, line, "expected the event's description");
    }
    paragraph.push(line);
    at++;
  }
  if (paragraph.length === 0) fail(name, lines[0]!, "event has no description");
  expectBlank();
  if (lines[at] !== FIELDS_LABEL) fail(name, lines[at] ?? "", `expected "${FIELDS_LABEL}"`);
  at++;
  expectBlank();
  const body: string[] = [];
  while (!isBlank(lines[at])) body.push(lines[at++]!);
  for (const line of lines.slice(at)) {
    if (!isBlank(line)) fail(name, line, "unexpected text after the field list");
  }
  if (body.length === 0) fail(name, FIELDS_LABEL, "empty field list");
  const fields = body.length === 1 && body[0] === NO_FIELDS ? [] : parseFields(name, body);

  const text = paragraph.join(" ");
  const markers = text.split(SESSION_MARKER).length - 1;
  if (markers > 1) fail(name, text, "repeated session-event marker");
  if (markers === 1 && !text.endsWith(SESSION_MARKER)) {
    fail(name, text, "session-event marker is not the last sentence");
  }
  const scope = markers === 1 ? "session" : "server";
  const description = scope === "session" ? text.slice(0, -SESSION_MARKER.length).trim() : text;
  return { name, scope, description, payload: objectSchema(name, fields) };
};

const checkOrder = (events: readonly ControlEvent[]): void => {
  const firstSession = events.findIndex((e) => e.scope === "session");
  const groups =
    firstSession === -1 ? [events] : [events.slice(0, firstSession), events.slice(firstSession)];
  if (groups[1]?.some((e) => e.scope !== "session")) {
    throw new Error("llms.txt events: a server event follows the session events");
  }
  for (const group of groups) {
    for (let i = 1; i < group.length; i++) {
      if (group[i - 1]!.name >= group[i]!.name) {
        throw new Error(
          `llms.txt events: ${group[i]!.name} follows ${group[i - 1]!.name} in a ${group[i]!.scope} group, which is not in alphabetical order`,
        );
      }
    }
  }
};

export const parseControlEvents = (llmsTxt: string): ReadonlyArray<ControlEvent> => {
  const document = llmsTxt.split("\n");
  const section = sectionOf(document);
  checkComplete(document, section);
  const { lines } = section;
  const starts = lines.flatMap((line, i) => (line.startsWith("### ") ? [i] : []));
  if (starts.length === 0) throw new Error(`llms.txt "${SECTION_HEADING}" lists no events`);
  for (const line of lines.slice(0, starts[0])) {
    if (line.startsWith("#") || line.startsWith("-") || line === FIELDS_LABEL) {
      fail("(intro)", line, "unexpected structure before the first event");
    }
  }
  const events = starts.map((start, i) => parseEvent(lines.slice(start, starts[i + 1])));
  const names = new Set<string>();
  for (const event of events) {
    if (names.has(event.name)) throw new Error(`llms.txt event ${event.name} is listed twice`);
    names.add(event.name);
  }
  checkOrder(events);
  return events;
};

const SCHEMA_TYPES: ReadonlySet<string> = new Set([
  "string",
  "integer",
  "number",
  "boolean",
  "object",
  "array",
  "null",
]);
const SCHEMA_KEYS: ReadonlySet<string> = new Set([
  "type",
  "description",
  "format",
  "minimum",
  "maximum",
  "properties",
  "required",
  "items",
  "additionalProperties",
]);

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isSchemaType = (v: unknown): v is JsonSchemaType =>
  typeof v === "string" && SCHEMA_TYPES.has(v);

const schemaFail = (at: string, problem: string, value: unknown): never => {
  throw new Error(`block_creator.list ${at}: ${problem}: ${JSON.stringify(value)}`);
};

const readType = (at: string, v: unknown): JsonSchemaObject["type"] => {
  if (isSchemaType(v)) return v;
  if (Array.isArray(v) && v.length > 0 && v.every(isSchemaType)) {
    if (new Set(v).size !== v.length) schemaFail(at, "repeated type", v);
    return v.filter(isSchemaType);
  }
  return schemaFail(at, "type is not a JSON Schema type or list of types", v);
};

const readString = (at: string, key: string, v: unknown): string =>
  typeof v === "string" ? v : schemaFail(`${at}.${key}`, "not a string", v);

const readNumber = (at: string, key: string, v: unknown): number =>
  typeof v === "number" ? v : schemaFail(`${at}.${key}`, "not a number", v);

const readSchema = (at: string, value: unknown): JsonSchemaObject => {
  if (!isRecord(value)) return schemaFail(at, "schema is not an object", value);
  for (const key of Object.keys(value)) {
    if (!SCHEMA_KEYS.has(key)) schemaFail(at, `unsupported keyword "${key}"`, value);
  }
  if (!("type" in value)) schemaFail(at, "schema has no type", value);
  const type = readType(at, value.type);
  const types = Array.isArray(type) ? type : [type];
  const { description, format, minimum, maximum, properties, required, items } = value;
  const additional = value.additionalProperties;
  const isObject = types.includes("object");
  if (
    (properties !== undefined || required !== undefined || additional !== undefined) &&
    !isObject
  ) {
    schemaFail(at, "object keywords on a schema that is not an object", value);
  }
  if (items !== undefined && !types.includes("array")) {
    schemaFail(at, "items on a schema that is not an array", value);
  }
  if (types.includes("array") && items === undefined) schemaFail(at, "array without items", value);
  if (additional !== undefined && typeof additional !== "boolean") {
    schemaFail(`${at}.additionalProperties`, "not a boolean", additional);
  }
  if (properties !== undefined && !isRecord(properties)) {
    schemaFail(`${at}.properties`, "not an object", properties);
  }
  const props = isRecord(properties)
    ? Object.fromEntries(
        Object.entries(properties).map(([k, v]) => [k, readSchema(`${at}.properties.${k}`, v)]),
      )
    : undefined;
  let req: string[] | undefined;
  if (required !== undefined) {
    if (!Array.isArray(required)) return schemaFail(`${at}.required`, "not a list", required);
    req = required.map((r) => readString(at, "required", r));
    for (const r of req) {
      if (props === undefined || !(r in props))
        schemaFail(`${at}.required`, "names no property", r);
    }
  }
  return {
    type,
    ...(description !== undefined
      ? { description: readString(at, "description", description) }
      : {}),
    ...(format !== undefined ? { format: readString(at, "format", format) } : {}),
    ...(minimum !== undefined ? { minimum: readNumber(at, "minimum", minimum) } : {}),
    ...(maximum !== undefined ? { maximum: readNumber(at, "maximum", maximum) } : {}),
    ...(props !== undefined ? { properties: props } : {}),
    ...(req !== undefined ? { required: req } : {}),
    ...(items !== undefined ? { items: readSchema(`${at}.items`, items) } : {}),
    ...(typeof additional === "boolean" ? { additionalProperties: additional } : {}),
  };
};

const EVENTS_KEY = "events";
const API_KEYS: ReadonlySet<string> = new Set([EVENTS_KEY, "methods"]);
const CREATOR_KEYS: ReadonlySet<string> = new Set([
  "name",
  "title",
  "description",
  "host_id",
  "flavors",
  "api",
]);

export const blockEvents = (blockCreators: unknown): ReadonlyArray<BlockEvent> => {
  if (!isRecord(blockCreators)) return schemaFail("result", "not an object", blockCreators);
  const { creators } = blockCreators;
  if (!Array.isArray(creators)) return schemaFail("creators", "not a list", creators);
  const seen = new Set<string>();
  let listed = 0;
  const result = creators.flatMap((creator: unknown, i) => {
    if (!isRecord(creator)) return schemaFail(`creators[${i}]`, "not an object", creator);
    for (const key of Object.keys(creator)) {
      if (!CREATOR_KEYS.has(key)) schemaFail(`creators[${i}]`, `unknown key "${key}"`, key);
    }
    const name = readString(`creators[${i}]`, "name", creator.name);
    if (seen.has(name)) schemaFail(`creators[${i}].name`, "creator listed twice", name);
    seen.add(name);
    const api = creator.api;
    if (!isRecord(api)) return schemaFail(`${name}.api`, "not an object", api);
    for (const key of Object.keys(api)) {
      if (!API_KEYS.has(key)) schemaFail(`${name}.api`, `unknown key "${key}"`, key);
    }
    if (!(EVENTS_KEY in api)) return [];
    const events = api[EVENTS_KEY];
    if (!isRecord(events)) return schemaFail(`${name}.api.events`, "not an object", events);
    listed++;
    return Object.entries(events).map(([event, schema]): BlockEvent => {
      const payload = readSchema(`${name}.api.events.${event}`, schema);
      if (payload.type !== "object") {
        schemaFail(`${name}.api.events.${event}`, "payload is not a plain object schema", schema);
      }
      return { creator: name, name: event, description: payload.description, payload };
    });
  });
  if (listed === 0)
    return schemaFail("creators", `no creator has api.${EVENTS_KEY}`, creators.length);
  return result;
};
