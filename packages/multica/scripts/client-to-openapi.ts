/**
 * client-to-openapi — Multica's official TypeScript API client → one OpenAPI
 * 3.1 document.
 *
 * Multica publishes no API description of its main REST API. The spec
 * mirror saves `ApiClient` (`packages/core/api/client.ts` in
 * multica-ai/multica), the typed client Multica's own apps call the API
 * with, and every file it imports (`specs/spec-mirror-multica/specs/`). This
 * module reads them with oxc-parser and writes what each client method sends
 * and receives as an OpenAPI operation:
 *
 *   - one operation per public `ApiClient` method that makes exactly one
 *     `this.fetch(path, init)` call, named after the method (`createAgent`);
 *   - the HTTP method from `init.method` (GET when absent);
 *   - the path from the `path` argument: each `${…}` before the `?` is a path
 *     label named after the client's argument (`/api/agents/{id}`);
 *   - query parameters from the `URLSearchParams` the method builds
 *     (`search.set("workspace_id", …)`) and from `?name=${…}` in the path;
 *   - the JSON body from `init.body`, `JSON.stringify(<argument>)` or
 *     `JSON.stringify({ … })`, typed by the client's argument types;
 *   - the response from the method's return type, `Promise<T>`
 *     (`Promise<void>` is a response with no body);
 *   - component schemas from the interfaces and type aliases those types
 *     name, followed through the client's imports.
 *
 * Methods the client implements differently (several requests, `fetchRaw`
 * for files and streams, `FormData` uploads, no request at all) have no
 * operation; each one is a line in `warnings`, as is every type this module
 * cannot read (it becomes an open schema, `{}`).
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { parseSync } from "oxc-parser";

// The AST is ESTree + TS-ESTree as oxc-parser emits it; walking it by
// `type` is all this module needs, so nodes stay loosely typed.
type Node = any;
type Schema = Record<string, unknown>;

export interface ClientSpec {
  readonly spec: Record<string, unknown>;
  /** Client methods with no operation and types read as `{}`. */
  readonly warnings: string[];
}

const ENTRY = "packages/core/api/client.ts";
const CLIENT_CLASS = "ApiClient";

// ---------------------------------------------------------------------------
// Modules
// ---------------------------------------------------------------------------

interface Decl {
  readonly kind: "interface" | "alias" | "const";
  readonly name: string;
  readonly node: Node;
  readonly file: Module;
}

interface Module {
  readonly path: string;
  readonly source: string;
  readonly program: Node;
  readonly comments: Node[];
  readonly decls: Map<string, Decl>;
  /** local name → (module path, exported name) */
  readonly imports: Map<string, { readonly from: string; readonly name: string }>;
  /** exported name → (module path, name there) */
  readonly reexports: Map<string, { readonly from: string; readonly name: string }>;
  readonly starExports: string[];
}

const moduleCandidates = (from: string, specifier: string): string[] => {
  const base = path.posix
    .normalize(path.posix.join(path.posix.dirname(from), specifier))
    .replace(/\.js$/, "");
  return [`${base}.ts`, `${base}/index.ts`, `${base}.tsx`];
};

class Modules {
  private readonly cache = new Map<string, Module | undefined>();
  private readonly root: string;
  constructor(root: string) {
    this.root = root;
  }

  resolve(from: string, specifier: string): string | undefined {
    if (!specifier.startsWith(".")) return undefined;
    return moduleCandidates(from, specifier).find((c) => fs.existsSync(path.join(this.root, c)));
  }

  get(file: string): Module | undefined {
    if (this.cache.has(file)) return this.cache.get(file);
    const full = path.join(this.root, file);
    if (!fs.existsSync(full)) {
      this.cache.set(file, undefined);
      return undefined;
    }
    const source = fs.readFileSync(full, "utf8");
    const parsed = parseSync(file, source, { lang: "ts" });
    const mod: Module = {
      path: file,
      source,
      program: parsed.program,
      comments: parsed.comments,
      decls: new Map(),
      imports: new Map(),
      reexports: new Map(),
      starExports: [],
    };
    this.cache.set(file, mod);
    for (const statement of parsed.program.body) this.index(mod, statement);
    return mod;
  }

  private index(mod: Module, statement: Node): void {
    const add = (decl: Node) => {
      if (!decl) return;
      if (decl.type === "TSInterfaceDeclaration") {
        mod.decls.set(decl.id.name, {
          kind: "interface",
          name: decl.id.name,
          node: decl,
          file: mod,
        });
      } else if (decl.type === "TSTypeAliasDeclaration") {
        mod.decls.set(decl.id.name, { kind: "alias", name: decl.id.name, node: decl, file: mod });
      } else if (decl.type === "VariableDeclaration") {
        for (const d of decl.declarations) {
          if (d.id.type === "Identifier") {
            mod.decls.set(d.id.name, { kind: "const", name: d.id.name, node: d, file: mod });
          }
        }
      }
    };
    switch (statement.type) {
      case "ImportDeclaration": {
        const from = this.resolve(mod.path, statement.source.value);
        if (!from) return;
        for (const s of statement.specifiers) {
          if (s.type === "ImportSpecifier") {
            const name = s.imported.name ?? s.imported.value;
            mod.imports.set(s.local.name, { from, name });
          }
        }
        return;
      }
      case "ExportNamedDeclaration": {
        if (statement.source) {
          const from = this.resolve(mod.path, statement.source.value);
          if (!from) return;
          for (const s of statement.specifiers) {
            const local = s.local.name ?? s.local.value;
            const exported = s.exported.name ?? s.exported.value;
            mod.reexports.set(exported, { from, name: local });
          }
          return;
        }
        add(statement.declaration);
        return;
      }
      case "ExportAllDeclaration": {
        const from = this.resolve(mod.path, statement.source.value);
        if (from && !statement.exported) mod.starExports.push(from);
        return;
      }
      default:
        add(statement);
    }
  }

  /** The declaration `name` refers to inside `mod`, through imports and re-exports. */
  lookup(mod: Module, name: string, seen = new Set<string>()): Decl | undefined {
    const key = `${mod.path}#${name}`;
    if (seen.has(key)) return undefined;
    seen.add(key);
    const local = mod.decls.get(name);
    if (local) return local;
    const imported = mod.imports.get(name) ?? mod.reexports.get(name);
    if (imported) {
      const target = this.get(imported.from);
      return target && this.lookup(target, imported.name, seen);
    }
    for (const star of mod.starExports) {
      const target = this.get(star);
      const found = target && this.lookup(target, name, seen);
      if (found) return found;
    }
    return undefined;
  }
}

/** The `/** … *\/` comment right above `node`, as plain text. */
const docOf = (mod: Module, node: Node): string | undefined => {
  let best: Node | undefined;
  for (const c of mod.comments) {
    if (c.type !== "Block" || !c.value.startsWith("*") || c.end > node.start) continue;
    if (!/^\s*$/.test(mod.source.slice(c.end, node.start))) continue;
    best = c;
  }
  if (!best) return undefined;
  const text = best.value
    .split("\n")
    .map((line: string) => line.replace(/^\s*\*+ ?/, ""))
    .join("\n")
    .replace(/^\*+/, "")
    .trim();
  return text || undefined;
};

// ---------------------------------------------------------------------------
// Types → JSON Schema
// ---------------------------------------------------------------------------

interface Prop {
  schema: Schema;
  optional: boolean;
  description?: string;
}

interface ObjectShape {
  readonly properties: Map<string, Prop>;
  additional?: Schema;
}

/** A type node read in the module it was written in, with its generic names. */
interface Scope {
  readonly mod: Module;
  /** Type parameter names in scope, read as `{}`. */
  readonly params: ReadonlySet<string>;
}

const literalSchema = (value: unknown): Schema =>
  typeof value === "string"
    ? { type: "string", enum: [value] }
    : typeof value === "number"
      ? { type: "number", enum: [value] }
      : typeof value === "boolean"
        ? { type: "boolean" }
        : {};

const propertyKey = (key: Node): string | undefined =>
  key.type === "Identifier" ? key.name : typeof key.value === "string" ? key.value : undefined;

const unwrapExpression = (e: Node): Node => {
  while (
    e &&
    (e.type === "TSAsExpression" ||
      e.type === "TSSatisfiesExpression" ||
      e.type === "ParenthesizedExpression")
  )
    e = e.expression;
  return e;
};

class Types {
  readonly components: Record<string, Schema> = {};
  /** decl key → component name */
  private readonly named = new Map<string, string>();
  private readonly warned = new Set<string>();

  private readonly modules: Modules;
  readonly warnings: string[];
  constructor(modules: Modules, warnings: string[]) {
    this.modules = modules;
    this.warnings = warnings;
  }

  private warn(message: string): void {
    if (this.warned.has(message)) return;
    this.warned.add(message);
    this.warnings.push(message);
  }

  private text(scope: Scope, node: Node): string {
    return scope.mod.source.slice(node.start, node.end).replace(/\s+/g, " ");
  }

  /** JSON Schema for a type node. */
  schema(node: Node, scope: Scope): Schema {
    switch (node.type) {
      case "TSStringKeyword":
        return { type: "string" };
      case "TSNumberKeyword":
      case "TSBigIntKeyword":
        return { type: "number" };
      case "TSBooleanKeyword":
        return { type: "boolean" };
      case "TSNullKeyword":
        return { type: "null" };
      case "TSUnknownKeyword":
      case "TSAnyKeyword":
      case "TSObjectKeyword":
      case "TSNeverKeyword":
      case "TSUndefinedKeyword":
      case "TSVoidKeyword":
        return {};
      case "TSLiteralType":
        if (node.literal.type === "TemplateLiteral") return { type: "string" };
        if (node.literal.type === "UnaryExpression") return { type: "number" };
        return literalSchema(node.literal.value);
      case "TSTemplateLiteralType":
        return { type: "string" };
      case "TSParenthesizedType":
        return this.schema(node.typeAnnotation, scope);
      case "TSArrayType":
        return { type: "array", items: this.schema(node.elementType, scope) };
      case "TSTupleType":
        return {
          type: "array",
          items: this.union(
            node.elementTypes.map((t: Node) =>
              t.type === "TSNamedTupleMember" ? t.elementType : t,
            ),
            scope,
          ),
        };
      case "TSTypeOperator":
        if (node.operator === "readonly") return this.schema(node.typeAnnotation, scope);
        if (node.operator === "keyof") {
          const shape = this.objectShape(node.typeAnnotation, scope);
          if (shape) return { type: "string", enum: [...shape.properties.keys()] };
        }
        break;
      case "TSUnionType":
        return this.union(node.types, scope);
      case "TSIntersectionType":
      case "TSTypeLiteral":
        return this.objectSchema(node, scope);
      case "TSIndexedAccessType":
        return this.indexed(node, scope);
      case "TSTypeReference":
        return this.reference(node, scope);
      case "TSFunctionType":
        return {};
      case "TSImportType": {
        const from = this.modules.resolve(
          scope.mod.path,
          node.argument?.literal?.value ?? node.source?.value ?? "",
        );
        const target = from && this.modules.get(from);
        const name = node.qualifier?.type === "Identifier" ? node.qualifier.name : undefined;
        const decl = target && name ? this.modules.lookup(target, name) : undefined;
        if (decl && decl.kind !== "const")
          return { $ref: `#/components/schemas/${this.componentFor(decl)}` };
        break;
      }
    }
    this.warn(`type \`${this.text(scope, node)}\` (${scope.mod.path}): read as {}`);
    return {};
  }

  private union(members: Node[], scope: Scope): Schema {
    const schemas = members.flatMap((m) => {
      if (m.type === "TSUndefinedKeyword" || m.type === "TSVoidKeyword") return [];
      return [this.schema(m, scope)];
    });
    const nullable = schemas.some((s) => s.type === "null");
    const rest = schemas.filter((s) => s.type !== "null");
    const withNull = (s: Schema): Schema => {
      if (!nullable) return s;
      if (typeof s.type === "string" && !s.$ref) {
        return {
          ...s,
          type: [s.type, "null"],
          ...(Array.isArray(s.enum) ? { enum: [...s.enum, null] } : {}),
        };
      }
      return { anyOf: [s, { type: "null" }] };
    };
    if (rest.length === 0) return nullable ? { type: "null" } : {};
    if (rest.length === 1) return withNull(rest[0]!);
    // `"a" | "b"`: one string enum.
    if (rest.every((s) => s.type === "string" && Array.isArray(s.enum) && !s.$ref)) {
      return withNull({
        type: "string",
        enum: [...new Set(rest.flatMap((s) => s.enum as unknown[]))],
      });
    }
    if (rest.every((s) => s.type === "boolean" && !s.$ref)) return withNull({ type: "boolean" });
    if (rest.every((s) => s.type === "number" && !s.$ref)) {
      return withNull({ type: "number" });
    }
    // `"a" | string`: a string.
    if (rest.every((s) => s.type === "string" && !s.$ref)) return withNull({ type: "string" });
    if (rest.some((s) => Object.keys(s).length === 0)) return withNull({});
    const anyOf = rest.flatMap((s) =>
      Array.isArray(s.anyOf) && Object.keys(s).length === 1 ? (s.anyOf as Schema[]) : [s],
    );
    return { anyOf: nullable ? [...anyOf, { type: "null" }] : anyOf };
  }

  private objectSchema(node: Node, scope: Scope): Schema {
    const shape = this.objectShape(node, scope);
    if (!shape) {
      // An intersection that is not all objects: keep its first object-ish part.
      if (node.type === "TSIntersectionType") return this.schema(node.types[0], scope);
      return { type: "object" };
    }
    return this.shapeSchema(shape);
  }

  shapeSchema(shape: ObjectShape): Schema {
    const properties: Record<string, Schema> = {};
    const required: string[] = [];
    for (const [name, prop] of shape.properties) {
      properties[name] = prop.description
        ? { ...prop.schema, description: prop.description }
        : prop.schema;
      if (!prop.optional) required.push(name);
    }
    return {
      type: "object",
      ...(Object.keys(properties).length > 0 ? { properties } : {}),
      ...(required.length > 0 ? { required } : {}),
      ...(shape.additional ? { additionalProperties: shape.additional } : {}),
    };
  }

  private indexed(node: Node, scope: Scope): Schema {
    const index = node.indexType;
    // `(typeof VALUES)[number]` over an `as const` array: its literals.
    if (
      index.type === "TSNumberKeyword" &&
      node.objectType.type === "TSParenthesizedType" &&
      node.objectType.typeAnnotation.type === "TSTypeQuery"
    ) {
      const values = this.constValues(node.objectType.typeAnnotation, scope);
      if (values)
        return this.union(
          values.map((v) => ({ type: "TSLiteralType", literal: { value: v } })),
          scope,
        );
    }
    if (index.type === "TSNumberKeyword") {
      const array = this.schema(node.objectType, scope);
      if (array.type === "array" && array.items) return array.items as Schema;
    }
    if (index.type === "TSLiteralType" && typeof index.literal.value === "string") {
      const shape = this.objectShape(node.objectType, scope);
      const prop = shape?.properties.get(index.literal.value);
      if (prop) return prop.schema;
    }
    this.warn(`type \`${this.text(scope, node)}\` (${scope.mod.path}): read as {}`);
    return {};
  }

  /** The literal values of `typeof X` when `X` is an `[...] as const` array or object. */
  private constValues(query: Node, scope: Scope): unknown[] | undefined {
    const name = query.exprName?.type === "Identifier" ? query.exprName.name : undefined;
    if (!name) return undefined;
    const decl = this.modules.lookup(scope.mod, name);
    if (decl?.kind !== "const") return undefined;
    const init = unwrapExpression(decl.node.init);
    if (init?.type !== "ArrayExpression") return undefined;
    const values: unknown[] = [];
    for (const e of init.elements) {
      if (e?.type === "Literal") values.push(e.value);
      else if (e?.type === "SpreadElement" && e.argument.type === "Identifier") {
        const inner = this.constValues(
          { exprName: e.argument },
          { mod: decl.file, params: new Set() },
        );
        if (!inner) return undefined;
        values.push(...inner);
      } else return undefined;
    }
    return values;
  }

  private typeArgs(node: Node): Node[] {
    return node.typeArguments?.params ?? node.typeParameters?.params ?? [];
  }

  refName(node: Node): string | undefined {
    const n = node.typeName;
    return n.type === "Identifier" ? n.name : undefined;
  }

  private reference(node: Node, scope: Scope): Schema {
    const name = this.refName(node);
    const args = this.typeArgs(node);
    if (name === undefined) {
      this.warn(`type \`${this.text(scope, node)}\` (${scope.mod.path}): read as {}`);
      return {};
    }
    if (scope.params.has(name)) return {};
    switch (name) {
      case "AbortSignal":
      case "Uint8Array":
      case "Blob":
      case "File":
        return {};
      case "Array":
      case "ReadonlyArray":
      case "Set":
        return { type: "array", items: args[0] ? this.schema(args[0], scope) : {} };
      case "Promise":
      case "Readonly":
      case "NonNullable":
        return args[0] ? this.schema(args[0], scope) : {};
      case "Date":
        return { type: "string", format: "date-time" };
      case "Record":
      case "Map":
        return { type: "object", additionalProperties: args[1] ? this.schema(args[1], scope) : {} };
      case "Partial":
      case "Required":
      case "Pick":
      case "Omit":
        return this.objectSchema(node, scope);
      case "Exclude":
      case "Extract": {
        const base = args[0] ? this.schema(args[0], scope) : {};
        const drop = args[1] ? this.schema(args[1], scope) : {};
        if (Array.isArray(base.enum) && Array.isArray(drop.enum)) {
          const set = new Set(drop.enum);
          const values =
            name === "Exclude"
              ? base.enum.filter((v) => !set.has(v))
              : base.enum.filter((v) => set.has(v));
          return { ...base, enum: values };
        }
        return base;
      }
    }
    const decl = this.modules.lookup(scope.mod, name);
    if (!decl || decl.kind === "const") {
      this.warn(`type ${name} (${scope.mod.path}): not found, read as {}`);
      return {};
    }
    // A generic declaration is inlined with its parameters read as `{}`.
    if (decl.node.typeParameters?.params?.length) return this.declSchema(decl);
    return { $ref: `#/components/schemas/${this.componentFor(decl)}` };
  }

  private declScope(decl: Decl): Scope {
    return {
      mod: decl.file,
      params: new Set(
        (decl.node.typeParameters?.params ?? []).map((p: Node) => p.name.name ?? p.name),
      ),
    };
  }

  private declSchema(decl: Decl): Schema {
    const scope = this.declScope(decl);
    if (decl.kind === "interface") {
      const shape = this.objectShape(decl.node, scope);
      return shape ? this.shapeSchema(shape) : { type: "object" };
    }
    return this.schema(decl.node.typeAnnotation, scope);
  }

  /** The component name of a named type, building the component on first use. */
  componentFor(decl: Decl): string {
    const key = `${decl.file.path}#${decl.name}`;
    const known = this.named.get(key);
    if (known) return known;
    let name = decl.name;
    for (let i = 2; this.components[name] !== undefined; i++) name = `${decl.name}${i}`;
    this.named.set(key, name);
    this.components[name] = {}; // placeholder: recursive types refer back to it
    const schema = this.declSchema(decl);
    const description = docOf(decl.file, decl.node);
    this.components[name] = description ? { ...schema, description } : schema;
    return name;
  }

  /** Properties of an object type, or `undefined` when the type is not an object. */
  objectShape(node: Node, scope: Scope, seen = new Set<Node>()): ObjectShape | undefined {
    if (seen.has(node)) return undefined;
    seen.add(node);
    switch (node.type) {
      case "TSInterfaceDeclaration": {
        const shape: ObjectShape = { properties: new Map() };
        for (const heritage of node.extends ?? []) {
          const base = this.objectShape(
            {
              type: "TSTypeReference",
              typeName: heritage.expression,
              typeArguments: heritage.typeArguments,
              start: heritage.start,
              end: heritage.end,
            },
            scope,
            seen,
          );
          if (base) merge(shape, base);
          else
            this.warn(
              `interface ${node.id.name} (${scope.mod.path}): base ${this.text(scope, heritage)} not read`,
            );
        }
        this.members(node.body.body, scope, shape);
        return shape;
      }
      case "TSTypeLiteral": {
        const shape: ObjectShape = { properties: new Map() };
        this.members(node.members, scope, shape);
        return shape;
      }
      case "TSParenthesizedType":
        return this.objectShape(node.typeAnnotation, scope, seen);
      case "TSIntersectionType": {
        const shape: ObjectShape = { properties: new Map() };
        for (const part of node.types) {
          const s = this.objectShape(part, scope, seen);
          if (!s) return undefined;
          merge(shape, s);
        }
        return shape;
      }
      case "TSTypeReference": {
        const name = this.refName(node);
        const args = this.typeArgs(node);
        if (!name) return undefined;
        if (name === "Record" || name === "Map") {
          const keys = args[0] ? this.schema(args[0], scope) : {};
          const value = args[1] ? this.schema(args[1], scope) : {};
          // `Record<"a" | "b", T>`: an object with those keys.
          if (Array.isArray(keys.enum) && keys.enum.every((k) => typeof k === "string")) {
            return {
              properties: new Map(
                keys.enum.map((k) => [k as string, { schema: value, optional: false }]),
              ),
            };
          }
          return { properties: new Map(), additional: value };
        }
        if (name === "Partial" || name === "Required" || name === "Readonly") {
          const base = args[0] && this.objectShape(args[0], scope, seen);
          if (!base) return undefined;
          if (name === "Readonly") return base;
          return {
            properties: new Map(
              [...base.properties].map(([k, p]) => [k, { ...p, optional: name === "Partial" }]),
            ),
            additional: base.additional,
          };
        }
        if (name === "Pick" || name === "Omit") {
          const base = args[0] && this.objectShape(args[0], scope, seen);
          const keys = args[1] ? this.schema(args[1], scope) : {};
          if (!base || !Array.isArray(keys.enum)) return undefined;
          const set = new Set(keys.enum);
          return {
            properties: new Map(
              [...base.properties].filter(([k]) => (name === "Pick" ? set.has(k) : !set.has(k))),
            ),
            additional: base.additional,
          };
        }
        if (scope.params.has(name)) return undefined;
        const decl = this.modules.lookup(scope.mod, name);
        if (!decl || decl.kind === "const") return undefined;
        const declScope = this.declScope(decl);
        return decl.kind === "interface"
          ? this.objectShape(decl.node, declScope, seen)
          : this.objectShape(decl.node.typeAnnotation, declScope, seen);
      }
    }
    return undefined;
  }

  private members(members: Node[], scope: Scope, shape: ObjectShape): void {
    for (const m of members) {
      if (m.type === "TSPropertySignature") {
        const key = propertyKey(m.key);
        if (key === undefined) continue;
        const schema = m.typeAnnotation ? this.schema(m.typeAnnotation.typeAnnotation, scope) : {};
        const description = docOf(scope.mod, m);
        shape.properties.set(key, {
          schema,
          optional: !!m.optional,
          ...(description ? { description } : {}),
        });
      } else if (m.type === "TSIndexSignature") {
        shape.additional = m.typeAnnotation
          ? this.schema(m.typeAnnotation.typeAnnotation, scope)
          : {};
      }
    }
  }
}

const merge = (into: ObjectShape, from: ObjectShape): void => {
  for (const [k, v] of from.properties) into.properties.set(k, v);
  if (from.additional) into.additional = from.additional;
};

// ---------------------------------------------------------------------------
// Client methods → operations
// ---------------------------------------------------------------------------

const walk = (node: Node, visit: (n: Node) => void): void => {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const n of node) walk(n, visit);
    return;
  }
  if (typeof node.type === "string") visit(node);
  for (const key in node) if (key !== "parent") walk(node[key], visit);
};

const isThisCall = (n: Node, ...methods: string[]): boolean =>
  n.type === "CallExpression" &&
  n.callee.type === "MemberExpression" &&
  n.callee.object.type === "ThisExpression" &&
  methods.includes(n.callee.property.name);

const isUrlSearchParams = (n: Node): boolean =>
  n?.type === "NewExpression" &&
  n.callee.type === "Identifier" &&
  n.callee.name === "URLSearchParams";

const isJsonStringify = (n: Node): boolean =>
  n?.type === "CallExpression" &&
  n.callee.type === "MemberExpression" &&
  n.callee.object.type === "Identifier" &&
  n.callee.object.name === "JSON" &&
  n.callee.property.name === "stringify";

/** A value the method takes: a parameter, or one property of an object parameter. */
interface Value {
  /** Name the API sees (`workspace_id`) or the client's argument name (`id`). */
  readonly name: string;
  readonly schema: Schema;
  readonly optional: boolean;
  readonly description?: string;
}

interface Param {
  readonly type: Node | undefined;
  readonly optional: boolean;
  /** Set for a name destructured from an object parameter. */
  readonly schema?: Schema;
  /** Set for the rest of a destructured object parameter. */
  readonly shape?: ObjectShape;
}

/**
 * One function body being read: its parameters, its local constants, and,
 * for a helper the method calls, what the caller passed for each parameter.
 */
class Fn {
  readonly params = new Map<string, Param>();
  readonly locals = new Map<string, Node>();
  /** Declared types of local constants (`const body: T = ...`). */
  readonly localTypes = new Map<string, Node>();
  readonly bindings = new Map<string, { readonly expr: Node; readonly fn: Fn }>();
  readonly node: Node;
  readonly types: Types;
  readonly scope: Scope;

  constructor(node: Node, types: Types, scope: Scope) {
    this.node = node;
    this.types = types;
    this.scope = scope;
    for (let p of node.params) {
      let optional = !!p.optional;
      if (p.type === "AssignmentPattern") {
        optional = true;
        p = { ...p.left, typeAnnotation: p.left.typeAnnotation ?? p.typeAnnotation };
      }
      const type = p.typeAnnotation?.typeAnnotation;
      if (p.type === "Identifier") this.params.set(p.name, { type, optional });
      else if (p.type === "ObjectPattern") {
        // `{ a, b }: T`: each name is a property of T.
        const shape = type && types.objectShape(type, scope);
        const taken = new Set<string>();
        for (const prop of p.properties) {
          if (prop.type === "RestElement") {
            // `{ a, ...rest }: T`: `rest` holds the other properties of T.
            if (prop.argument.type === "Identifier" && shape) {
              const restShape: ObjectShape = {
                properties: new Map([...shape.properties].filter(([k]) => !taken.has(k))),
                additional: shape.additional,
              };
              this.params.set(prop.argument.name, {
                type: undefined,
                optional,
                schema: types.shapeSchema(restShape),
                shape: restShape,
              });
            }
            continue;
          }
          if (prop.key) {
            const k = propertyKey(prop.key);
            if (k) taken.add(k);
          }
          const key = prop.key && propertyKey(prop.key);
          const local =
            prop.value?.type === "Identifier" ? prop.value.name : (prop.value?.left?.name ?? key);
          if (!key || !local) continue;
          const found = shape?.properties.get(key);
          this.params.set(local, {
            type: undefined,
            optional: optional || (found?.optional ?? true),
            schema: found?.schema ?? {},
          });
        }
      }
    }
    walk(node.body, (n) => {
      if (n.type === "VariableDeclarator" && n.id.type === "Identifier" && n.init) {
        this.locals.set(n.id.name, n.init);
        if (n.id.typeAnnotation) this.localTypes.set(n.id.name, n.id.typeAnnotation.typeAnnotation);
      }
    });
  }

  /** What an expression stands for, when it is one of the method's arguments. */
  value(expr: Node, name?: string): Value | undefined {
    expr = unwrapExpression(expr);
    switch (expr.type) {
      case "ChainExpression":
        return this.value(expr.expression, name);
      case "Literal":
        return name === undefined
          ? undefined
          : { name, schema: literalValueSchema(expr.value), optional: false };
      case "TemplateLiteral":
        return name === undefined
          ? undefined
          : { name, schema: { type: "string" }, optional: false };
      case "ConditionalExpression": {
        const inner = this.value(expr.consequent, name) ?? this.value(expr.alternate, name);
        return inner && { ...inner, optional: true };
      }
      case "LogicalExpression": {
        const inner = this.value(expr.left, name);
        return inner && { ...inner, optional: expr.operator === "??" ? true : inner.optional };
      }
      case "CallExpression": {
        const callee = expr.callee;
        // encodeURIComponent(x), String(x), Number(x)
        if (callee.type === "Identifier" && expr.arguments[0]) {
          if (callee.name === "encodeURIComponent" || callee.name === "String") {
            const inner = this.value(expr.arguments[0], name);
            return inner && { ...inner, schema: scalarOf(inner.schema) };
          }
          if (callee.name === "Number") return this.value(expr.arguments[0], name);
        }
        // JSON.stringify(x) in a query: a JSON string.
        if (isJsonStringify(expr)) {
          const inner = this.value(expr.arguments[0], name);
          return inner && { ...inner, schema: { type: "string", description: "JSON" } };
        }
        // x.toString(), x.trim(), x.toISOString(), x.join(",")
        if (callee.type === "MemberExpression" && !callee.computed) {
          const method = callee.property.name;
          if (["toString", "trim", "toISOString", "toLowerCase"].includes(method)) {
            const inner = this.value(callee.object, name);
            return inner && { ...inner, schema: { type: "string" } };
          }
          if (method === "join") {
            const inner = this.value(callee.object, name);
            const separator = expr.arguments[0]?.value ?? ",";
            return (
              inner && {
                ...inner,
                schema: { type: "string", description: `Values joined with "${separator}"` },
              }
            );
          }
          if (method === "map") {
            const inner = this.value(callee.object, name);
            return inner && { ...inner, schema: { type: "array", items: { type: "string" } } };
          }
        }
        return undefined;
      }
      case "Identifier": {
        const bound = this.bindings.get(expr.name);
        if (bound) return bound.fn.value(bound.expr, name ?? expr.name);
        const param = this.params.get(expr.name);
        if (param) {
          const schema =
            param.schema ?? (param.type ? this.types.schema(param.type, this.scope) : {});
          return { name: name ?? expr.name, schema, optional: param.optional };
        }
        const declared = this.localTypes.get(expr.name);
        if (declared) {
          return {
            name: name ?? expr.name,
            schema: this.types.schema(declared, this.scope),
            optional: false,
          };
        }
        const local = this.locals.get(expr.name);
        if (local && !isUrlSearchParams(local)) return this.value(local, name ?? expr.name);
        return undefined;
      }
      case "MemberExpression": {
        if (expr.computed) return undefined;
        const prop = expr.property.name;
        // `params.x` where `params` is an object parameter (or a caller's).
        const base = unwrapExpression(expr.object);
        if (base.type === "Identifier") {
          const bound = this.bindings.get(base.name);
          if (bound) {
            return bound.fn.value({ ...expr, object: bound.expr }, name ?? prop);
          }
        }
        const type = this.typeOf(base);
        if (!type) return undefined;
        const shape = this.types.objectShape(type.node, type.scope);
        const found = shape?.properties.get(prop);
        if (!found) return undefined;
        return {
          name: name ?? prop,
          schema: found.schema,
          optional: type.optional || found.optional,
          ...(found.description ? { description: found.description } : {}),
        };
      }
    }
    return undefined;
  }

  /** Follow identifiers to the expression they hold, in the function that wrote it. */
  resolve(expr: Node): { node: Node; fn: Fn } {
    expr = unwrapExpression(expr);
    if (expr.type === "Identifier") {
      const bound = this.bindings.get(expr.name);
      if (bound) return bound.fn.resolve(bound.expr);
      const local = this.locals.get(expr.name);
      if (local && !this.localTypes.has(expr.name)) return this.resolve(local);
    }
    return { node: expr, fn: this };
  }

  /** Properties of the object a parameter or typed local holds. */
  shapeOf(expr: Node): ObjectShape | undefined {
    const plain = unwrapExpression(expr);
    if (plain.type === "Identifier") {
      const bound = this.bindings.get(plain.name);
      if (bound) return bound.fn.shapeOf(bound.expr);
      const rest = this.params.get(plain.name)?.shape;
      if (rest) return rest;
    }
    const type = this.typeOf(expr);
    if (type) return this.types.objectShape(type.node, type.scope);
    expr = unwrapExpression(expr);
    const declared = expr.type === "Identifier" ? this.localTypes.get(expr.name) : undefined;
    return declared ? this.types.objectShape(declared, this.scope) : undefined;
  }

  /** The declared type of a parameter expression (`params`, `params.filters`). */
  private typeOf(expr: Node): { node: Node; scope: Scope; optional: boolean } | undefined {
    expr = unwrapExpression(expr);
    if (expr.type === "ChainExpression") return this.typeOf(expr.expression);
    if (expr.type === "Identifier") {
      const bound = this.bindings.get(expr.name);
      if (bound) return bound.fn.typeOf(bound.expr);
      const param = this.params.get(expr.name);
      return param?.type
        ? { node: param.type, scope: this.scope, optional: param.optional }
        : undefined;
    }
    return undefined;
  }

  /** The string an expression has when it is a constant (`"/api/x"`, a helper's `path`). */
  constant(expr: Node): Node | undefined {
    expr = unwrapExpression(expr);
    if (expr.type === "Identifier") {
      const bound = this.bindings.get(expr.name);
      if (bound) return bound.fn.constant(bound.expr);
      const local = this.locals.get(expr.name);
      if (local) return this.constant(local);
      return undefined;
    }
    return expr.type === "Literal" || expr.type === "TemplateLiteral" ? expr : undefined;
  }
}

/** `?name=` or `&name=` right before a `${…}` in a path template. */
const QUERY_KEY = /[?&]([\w.[\]-]+)=$/;
/** `name=` before a `${…}` in a query template (`?` / `&` optional). */
const QUERY_KEY_OPTIONAL = /[?&]?([\w.[\]-]+)=$/;

const HTTP_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);
/** Return types of client methods that read a body other than JSON. */
const NON_JSON_RESULTS = new Set(["Blob", "ArrayBuffer", "Response", "ReadableStream", "string"]);

/** The request a method makes: its `this.fetch(...)` call, read in the function that makes it. */
interface FetchCall {
  readonly call: Node;
  readonly fn: Fn;
}

class Operations {
  readonly paths: Record<string, Record<string, unknown>> = {};
  private readonly seen = new Map<string, string>();
  private readonly methods = new Map<string, Node>();
  private readonly functions = new Map<string, Node>();

  private readonly types: Types;
  private readonly mod: Module;
  private readonly warnings: string[];

  constructor(types: Types, mod: Module, warnings: string[], cls: Node) {
    this.types = types;
    this.mod = mod;
    this.warnings = warnings;
    for (const m of cls.body.body) {
      if (m.type === "MethodDefinition" && m.key.type === "Identifier")
        this.methods.set(m.key.name, m);
    }
    for (const statement of mod.program.body) {
      const d = statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
      if (d?.type === "FunctionDeclaration" && d.id) this.functions.set(d.id.name, d);
    }
  }

  private scope(): Scope {
    return { mod: this.mod, params: new Set() };
  }

  private text(node: Node): string {
    return this.mod.source.slice(node.start, node.end).replace(/\s+/g, " ");
  }

  private warn(name: string, message: string): void {
    this.warnings.push(`${name}: ${message}`);
  }

  /** Whether an expression builds a query string: a `URLSearchParams`, or text starting with `?`. */
  private looksLikeQuery(expr: Node, fn: Fn, depth = 0): boolean {
    if (depth > 4) return false;
    let found = false;
    walk(expr, (n) => {
      if (found) return;
      if (isUrlSearchParams(n)) found = true;
      else if (n.type === "Literal" && typeof n.value === "string" && /^[?&]/.test(n.value))
        found = true;
      else if (n.type === "TemplateElement" && /^[?&]/.test(n.value.cooked ?? "")) found = true;
      else if (n.type === "CallExpression") {
        const helper = this.helper(n, fn);
        if (helper && this.looksLikeQuery(helper.node.body, helper, depth + 1)) found = true;
      } else if (n.type === "Identifier") {
        const bound = fn.bindings.get(n.name);
        const local = bound ? bound.expr : fn.locals.get(n.name);
        if (local && local !== expr && this.looksLikeQuery(local, bound ? bound.fn : fn, depth + 1))
          found = true;
      }
    });
    return found;
  }

  /** A helper the method calls (`this.x(...)` or a function in client.ts), bound to the call's arguments. */
  private helper(call: Node, caller: Fn): Fn | undefined {
    const callee = call.callee;
    const target =
      callee.type === "MemberExpression" && callee.object.type === "ThisExpression"
        ? this.methods.get(callee.property.name)?.value
        : callee.type === "Identifier"
          ? this.functions.get(callee.name)
          : undefined;
    if (!target?.body) return undefined;
    const fn = new Fn(target, this.types, this.scope());
    target.params.forEach((p: Node, i: number) => {
      const id = p.type === "AssignmentPattern" ? p.left : p;
      if (id.type === "Identifier" && call.arguments[i]) {
        fn.bindings.set(id.name, { expr: call.arguments[i], fn: caller });
      }
    });
    return fn;
  }

  /** The JSON request a method makes, following private helpers. */
  private request(name: string, fn: Fn, outer = true): FetchCall[] | string {
    const direct: Node[] = [];
    const raw: Node[] = [];
    const helpers: Node[] = [];
    walk(fn.node.body, (n) => {
      if (isThisCall(n, "fetch")) direct.push(n);
      else if (isThisCall(n, "fetchRaw")) raw.push(n);
      else if (
        n.type === "CallExpression" &&
        n.callee.type === "MemberExpression" &&
        n.callee.object.type === "ThisExpression"
      ) {
        const target = this.methods.get(n.callee.property.name);
        if (target && target.accessibility === "private") helpers.push(n);
      }
    });
    if (direct.length > 0) return direct.map((call) => ({ call, fn }));
    if (raw.length > 0) {
      // fetchRaw: a JSON response read from the Response object, unless the
      // method reads its headers (which the operation would not return).
      let readsHeaders = false;
      if (outer)
        walk(fn.node.body, (n) => {
          if (
            n.type === "MemberExpression" &&
            !n.computed &&
            n.property.name === "headers" &&
            n.object.type !== "ObjectExpression"
          )
            readsHeaders = true;
        });
      if (readsHeaders) return "reads response headers";
      return raw.map((call) => ({ call, fn }));
    }
    for (const call of helpers) {
      const helper = this.helper(call, fn);
      if (!helper) continue;
      return this.request(name, helper, false);
    }
    return "sends no request";
  }

  add(method: Node): void {
    const name: string = method.key.name;
    const fn = new Fn(method.value, this.types, this.scope());
    const returnType = method.value.returnType?.typeAnnotation;
    const resultType =
      returnType?.type === "TSTypeReference" && this.types.refName(returnType) === "Promise"
        ? returnType.typeArguments?.params?.[0]
        : undefined;
    const resultName =
      resultType?.type === "TSStringKeyword"
        ? "string"
        : resultType?.type === "TSTypeReference"
          ? this.types.refName(resultType)
          : undefined;
    if (resultName && NON_JSON_RESULTS.has(resultName)) {
      this.warn(name, `returns ${resultName}, not JSON, no operation`);
      return;
    }
    const requests = this.request(name, fn);
    if (typeof requests === "string") {
      this.warn(name, `${requests}, no operation`);
      return;
    }
    // A method with several requests (a GET and its POST twin for long
    // queries): the first one that reads is the operation.
    let result: ReturnType<Operations["operation"]> = "sends no request";
    for (const request of requests) {
      result = this.operation(
        name,
        request,
        resultType,
        this.unwrapped(fn),
        docOf(this.mod, method),
      );
      if (typeof result !== "string") break;
    }
    if (typeof result === "string") {
      this.warn(name, `${result}, no operation`);
      return;
    }
    const { verb, uri, operation } = result;
    const key = `${verb} ${uri}`;
    const earlier = this.seen.get(key);
    if (earlier) {
      this.warn(name, `same request as ${earlier} (${key}), no operation`);
      return;
    }
    this.seen.set(key, name);
    (this.paths[uri] ??= {})[verb.toLowerCase()] = operation;
  }

  /**
   * The properties a method reads off the response before it returns it
   * (`return parseWithFallback(raw, ...).usage` → `["usage"]`).
   */
  private unwrapped(fn: Fn): string[] {
    const read = (expr: Node, depth = 0): string[] | undefined => {
      expr = unwrapExpression(expr);
      if (depth > 8) return undefined;
      switch (expr.type) {
        case "ChainExpression":
        case "AwaitExpression":
          return read(expr.expression ?? expr.argument, depth + 1);
        case "LogicalExpression":
          return expr.operator === "??" ? read(expr.left, depth + 1) : undefined;
        case "Identifier": {
          let held = fn.locals.get(expr.name);
          walk(fn.node.body, (n) => {
            if (
              n.type === "AssignmentExpression" &&
              n.left.type === "Identifier" &&
              n.left.name === expr.name
            )
              held ??= n.right;
          });
          return held && read(held, depth + 1);
        }
        case "CallExpression": {
          if (isThisCall(expr, "fetch")) return [];
          const { callee } = expr;
          const parses =
            (callee.type === "Identifier" && callee.name === "parseWithFallback") ||
            (callee.type === "MemberExpression" && callee.property.name === "safeParse");
          return parses ? read(expr.arguments[0], depth + 1) : undefined;
        }
        case "MemberExpression": {
          if (expr.computed) return undefined;
          const inner = read(expr.object, depth + 1);
          const key: string = expr.property.name;
          const { node } = fn.resolve(expr.object);
          const parsed =
            node.type === "CallExpression" &&
            node.callee.type === "MemberExpression" &&
            node.callee.property.name === "safeParse";
          return parsed && key === "data" ? inner : inner && [...inner, key];
        }
      }
      return undefined;
    };
    let found: string[] = [];
    walk(fn.node.body, (n) => {
      if (n.type === "ReturnStatement" && n.argument && found.length === 0)
        found = read(n.argument) ?? [];
    });
    return found;
  }

  private operation(
    name: string,
    { call, fn }: FetchCall,
    resultType: Node | undefined,
    unwrapped: string[],
    description: string | undefined,
  ): string | { verb: string; uri: string; operation: Record<string, unknown> } {
    // ---- request options ---------------------------------------------
    let init: Node | undefined;
    let initFn = fn;
    if (call.arguments[1]) {
      const resolved = fn.resolve(call.arguments[1]);
      init = resolved.node;
      initFn = resolved.fn;
      if (init.type === "ConditionalExpression") init = unwrapExpression(init.consequent);
      // `undefined`, or a helper's options parameter the caller left out.
      if (
        init.type === "Identifier" &&
        (init.name === "undefined" ||
          ((resolved.fn !== fn || fn.bindings.size > 0) && resolved.fn.params.has(init.name)))
      ) {
        init = undefined;
      }
      const passed = init?.type === "Identifier" && resolved.fn.shapeOf(init);
      if (passed && [...passed.properties.keys()].every((key) => key === "signal"))
        init = undefined;
    }
    if (init && init.type !== "ObjectExpression")
      return `request options \`${this.text(init)}\` not read`;
    const option = (key: string): Node | undefined =>
      init?.properties.find((p: Node) => p.type === "Property" && propertyKey(p.key) === key)
        ?.value;

    const methodNode = option("method");
    let verb = "GET";
    if (methodNode) {
      const constant = initFn.constant(methodNode);
      if (constant?.type !== "Literal" || typeof constant.value !== "string")
        return "HTTP method is not a constant";
      verb = constant.value.toUpperCase();
    }
    if (!HTTP_METHODS.has(verb)) return `HTTP method ${verb}`;

    // ---- path and query ----------------------------------------------
    const parameters: Record<string, unknown>[] = [];
    const queryNames = new Set<string>();
    const addQuery = (key: string, value: Value | undefined, constant?: string): void => {
      if (queryNames.has(key)) return;
      queryNames.add(key);
      const schema =
        constant !== undefined
          ? { type: "string", enum: [constant] }
          : queryScalar(value?.schema ?? { type: "string" });
      const doc =
        value?.description ??
        (typeof value?.schema.description === "string" ? value.schema.description : undefined);
      parameters.push({
        name: key,
        in: "query",
        required: false,
        schema,
        ...(doc ? { description: doc } : {}),
      });
    };
    const staticQuery = (text: string): void => {
      for (const pair of text.replace(/^[?&]/, "").split("&")) {
        const [k, v] = pair.split("=");
        if (k && v !== undefined && v !== "") addQuery(k, undefined, decodeURIComponent(v));
      }
    };
    /** Query keys a `URLSearchParams` gets: its constructor argument, then `.set` / `.append` on `local` in `body`. */
    const searchParams = (created: Node, local: string | undefined, body: Node, at: Fn): void => {
      const arg = created.arguments[0] && unwrapExpression(created.arguments[0]);
      if (arg?.type === "ObjectExpression") {
        for (const p of arg.properties) {
          const key = p.type === "Property" ? propertyKey(p.key) : undefined;
          if (key) addQuery(key, at.value(p.value, key));
        }
      } else if (arg) {
        this.warn(name, `query \`${this.text(arg)}\` not read`);
      }
      if (!local) return;
      walk(body, (n) => {
        if (
          n.type === "CallExpression" &&
          n.callee.type === "MemberExpression" &&
          n.callee.object.type === "Identifier" &&
          n.callee.object.name === local &&
          (n.callee.property.name === "set" || n.callee.property.name === "append")
        ) {
          const key = n.arguments[0];
          if (key?.type !== "Literal" || typeof key.value !== "string") return;
          let value = at.value(n.arguments[1], key.value);
          if (!value && n.callee.property.name === "append") {
            // `for (const id of params.ids) search.append("id", id)`
            value = {
              name: key.value,
              schema: { type: "array", items: { type: "string" } },
              optional: true,
            };
          }
          addQuery(key.value, value);
        }
      });
    };
    /** Read an expression that adds to the query string. False when it cannot be read. */
    const readQuery = (expr: Node, at: Fn): boolean => {
      expr = unwrapExpression(expr);
      switch (expr.type) {
        case "Literal":
          if (typeof expr.value === "string") staticQuery(expr.value);
          return true;
        case "TemplateLiteral":
          for (let i = 0; i < expr.quasis.length; i++) {
            const quasi: string = expr.quasis[i].value.cooked;
            const inner = expr.expressions[i];
            const key = QUERY_KEY_OPTIONAL.exec(quasi);
            if (key && inner) {
              staticQuery(quasi.slice(0, key.index));
              addQuery(key[1]!, at.value(inner, key[1]));
              continue;
            }
            staticQuery(quasi);
            if (inner && !readQuery(inner, at)) return false;
          }
          return true;
        case "ConditionalExpression":
          return readQuery(expr.consequent, at) && readQuery(expr.alternate, at);
        case "LogicalExpression":
          return readQuery(expr.left, at) && readQuery(expr.right, at);
        case "NewExpression":
          if (!isUrlSearchParams(expr)) return false;
          searchParams(expr, undefined, at.node.body, at);
          return true;
        case "Identifier": {
          const bound = at.bindings.get(expr.name);
          if (bound) return readQuery(bound.expr, bound.fn);
          const local = at.locals.get(expr.name);
          if (!local) return false;
          if (isUrlSearchParams(local)) {
            searchParams(local, expr.name, at.node.body, at);
            return true;
          }
          return readQuery(local, at);
        }
        case "CallExpression": {
          const callee = expr.callee;
          if (
            callee.type === "MemberExpression" &&
            !callee.computed &&
            callee.property.name === "toString"
          ) {
            return readQuery(callee.object, at);
          }
          // A helper that builds the query (`dingTalkGroupSearch(params)`):
          // read what it returns, with its parameters bound to this call.
          const helper = this.helper(expr, at);
          if (!helper) return false;
          let ok = false;
          walk(helper.node.body, (n) => {
            if (n.type === "ReturnStatement" && n.argument)
              ok = readQuery(n.argument, helper) || ok;
          });
          return ok;
        }
      }
      return false;
    };

    let uri = "";
    let inQuery = false;
    const labels = new Set<string>();
    const pushText = (text: string): void => {
      if (inQuery) return staticQuery(text);
      const q = text.indexOf("?");
      if (q < 0) {
        uri += text;
        return;
      }
      uri += text.slice(0, q);
      inQuery = true;
      staticQuery(text.slice(q));
    };
    /** Append a path expression (a literal, a template, or what an identifier holds). */
    const emit = (expr: Node, at: Fn): string | undefined => {
      const { node, fn: owner } = at.resolve(expr);
      if (node.type === "Literal") {
        if (typeof node.value !== "string") return "path is not a string";
        pushText(node.value);
        return undefined;
      }
      // `fresh ? "/api/inbox?fresh=1" : "/api/inbox"`: one path, with and without a query.
      if (node.type === "ConditionalExpression" && uri === "") {
        const failed = emit(node.consequent, owner);
        if (failed) return failed;
        const path = uri;
        uri = "";
        inQuery = false;
        const other = emit(node.alternate, owner);
        if (other) return other;
        return uri === path ? undefined : `path \`${this.text(expr)}\` not read`;
      }
      if (node.type !== "TemplateLiteral") return `path \`${this.text(expr)}\` not read`;
      for (let i = 0; i < node.quasis.length; i++) {
        const quasi: string = node.quasis[i].value.cooked;
        const inner = node.expressions[i];
        const key = QUERY_KEY.exec(quasi);
        if (key && inner) {
          pushText(quasi.slice(0, key.index));
          inQuery = true;
          addQuery(key[1]!, owner.value(inner, key[1]));
          continue;
        }
        pushText(quasi);
        if (!inner) continue;
        if (inQuery) {
          if (!readQuery(inner, owner)) this.warn(name, `query \`${this.text(inner)}\` not read`);
          continue;
        }
        // A constant piece of the path (a helper's `path` argument).
        const held = owner.resolve(inner).node;
        if (
          held.type === "TemplateLiteral" ||
          (held.type === "Literal" && typeof held.value === "string")
        ) {
          if (!this.looksLikeQuery(inner, owner)) {
            const failed = emit(inner, owner);
            if (failed) return failed;
            continue;
          }
        }
        const query = this.looksLikeQuery(inner, owner);
        // `${kind === "agent" ? "agents" : "skills"}`: a label whose values are the segments.
        const choice = unwrapExpression(inner);
        if (
          !query &&
          choice.type === "ConditionalExpression" &&
          [choice.consequent, choice.alternate].every(
            (b: Node) => b.type === "Literal" && typeof b.value === "string",
          )
        ) {
          const test = unwrapExpression(choice.test);
          const subject = test.type === "BinaryExpression" ? unwrapExpression(test.left) : test;
          const base =
            subject.type === "Identifier"
              ? subject.name
              : subject.type === "MemberExpression"
                ? subject.property.name
                : "segment";
          let label = base;
          for (let n = 2; labels.has(label); n++) label = `${base}${n}`;
          labels.add(label);
          uri += `{${label}}`;
          parameters.push({
            name: label,
            in: "path",
            required: true,
            schema: { type: "string", enum: [choice.consequent.value, choice.alternate.value] },
          });
          continue;
        }
        const value = query ? undefined : owner.value(inner);
        const scalar = value && scalarOf(value.schema);
        if (value && scalar && unwrapExpression(inner).type !== "ConditionalExpression") {
          let label = value.name;
          for (let n = 2; labels.has(label); n++) label = `${value.name}${n}`;
          labels.add(label);
          uri += `{${label}}`;
          parameters.push({
            name: label,
            in: "path",
            required: true,
            schema: scalar,
            ...(value.description ? { description: value.description } : {}),
          });
          continue;
        }
        // An expression right after the path that only adds a query
        // (`${query}`, `${q ? `?${q}` : ""}`).
        if (uri.length > 0 && query && readQuery(inner, owner)) {
          inQuery = true;
          continue;
        }
        return `path expression \`${this.text(inner)}\` not read`;
      }
      return undefined;
    };
    const failed = emit(call.arguments[0], fn);
    if (failed) return failed;
    if (!uri.startsWith("/")) return `path ${uri} is not absolute`;

    // ---- body --------------------------------------------------------
    let requestBody: Record<string, unknown> | undefined;
    let bodyNode = option("body");
    if (bodyNode) {
      bodyNode = initFn.resolve(bodyNode).node;
      if (bodyNode.type === "ConditionalExpression")
        bodyNode = unwrapExpression(bodyNode.consequent);
      if (!isJsonStringify(bodyNode)) return `body \`${this.text(bodyNode)}\` is not JSON`;
      const read = this.body(name, unwrapExpression(bodyNode.arguments[0]), initFn);
      if (typeof read === "string") return read;
      requestBody = {
        required: read.required,
        content: { "application/json": { schema: read.schema } },
      };
    }

    // ---- response ----------------------------------------------------
    let responses: Record<string, unknown>;
    if (!resultType) {
      this.warn(name, "no Promise<T> return type, response read as {}");
      responses = { "200": { description: "OK", content: { "application/json": { schema: {} } } } };
    } else if (resultType.type === "TSVoidKeyword" || resultType.type === "TSUndefinedKeyword") {
      responses = { "204": { description: "No content" } };
    } else {
      const schema = unwrapped.reduceRight<Schema>(
        (inner, key) => ({ type: "object", properties: { [key]: inner }, required: [key] }),
        this.types.schema(resultType, this.scope()),
      );
      responses = { "200": { description: "OK", content: { "application/json": { schema } } } };
    }

    return {
      verb,
      uri,
      operation: {
        operationId: name,
        ...(description ? { description } : {}),
        parameters,
        ...(requestBody ? { requestBody } : {}),
        responses,
      },
    };
  }

  /** The JSON body schema of `JSON.stringify(arg)`. */
  private body(name: string, arg: Node, fn: Fn): string | { schema: Schema; required: boolean } {
    if (arg.type === "ConditionalExpression") {
      const read = this.body(name, unwrapExpression(arg.consequent), fn);
      if (typeof read === "string") return read;
      // `cond ? { a, b, c } : { a, b }` always sends `a` and `b`.
      const alternate = unwrapExpression(arg.alternate);
      const other =
        alternate.type === "ObjectExpression" ? this.body(name, alternate, fn) : undefined;
      if (other && typeof other !== "string") {
        return { schema: eitherObject(read.schema, other.schema), required: true };
      }
      return { schema: optionalize(read.schema), required: false };
    }
    if (arg.type === "Identifier" && !fn.localTypes.has(arg.name)) {
      const resolved = fn.resolve(arg);
      if (resolved.node.type === "ObjectExpression")
        return this.body(name, resolved.node, resolved.fn);
    }
    if (arg.type !== "ObjectExpression") {
      const value = fn.value(arg);
      if (!value) return `body \`${this.text(arg)}\` not read`;
      return { schema: value.schema, required: !value.optional };
    }
    const shape: ObjectShape = { properties: new Map() };
    const readObject = (object: Node, optional: boolean): void => {
      for (const p of object.properties) {
        if (p.type === "SpreadElement") {
          const spread = unwrapExpression(p.argument);
          // `...(cond ? { k: v } : {})`, `...(cond && { k: v })`
          const branch =
            spread.type === "ConditionalExpression"
              ? unwrapExpression(spread.consequent)
              : spread.type === "LogicalExpression"
                ? unwrapExpression(spread.right)
                : undefined;
          if (branch?.type === "ObjectExpression") {
            readObject(branch, true);
            continue;
          }
          const merged = fn.shapeOf(spread);
          if (merged) {
            for (const [k, prop] of merged.properties)
              shape.properties.set(k, { ...prop, optional: optional || prop.optional });
          } else {
            this.warn(name, `body spread \`${this.text(p)}\` not read`);
          }
          continue;
        }
        const key = propertyKey(p.key);
        if (!key) continue;
        const value = fn.value(p.value, key);
        shape.properties.set(key, {
          schema: value?.schema ?? {},
          optional: optional || (value ? value.optional : false),
          ...(value?.description ? { description: value.description } : {}),
        });
      }
    };
    readObject(arg, false);
    return { schema: this.types.shapeSchema(shape), required: true };
  }
}

/**
 * A constant the client sends: its type. `"true"` in a query is the flag's
 * spelling (`search.set("blocked", "true")`), so it is a boolean.
 */
const literalValueSchema = (value: unknown): Schema =>
  typeof value === "number"
    ? { type: "number" }
    : typeof value === "boolean" || value === "true" || value === "false"
      ? { type: "boolean" }
      : { type: "string" };

/** The same object schema with no required property. */
const optionalize = (schema: Schema): Schema => {
  const { required: _, ...rest } = schema;
  return rest;
};

/** One object schema for a body that is `a` or `b`: required is what both require. */
const eitherObject = (a: Schema, b: Schema): Schema => {
  const inBoth = new Set((b.required as string[] | undefined) ?? []);
  const required = ((a.required as string[] | undefined) ?? []).filter((key) => inBoth.has(key));
  return {
    ...optionalize(a),
    properties: { ...(b.properties as Schema), ...(a.properties as Schema) },
    ...(required.length > 0 ? { required } : {}),
  };
};

/** The scalar a path label or a query value is sent as. */
const scalarOf = (schema: Schema): Schema => {
  const type = Array.isArray(schema.type) ? schema.type.find((t) => t !== "null") : schema.type;
  if (type === "number" || type === "integer" || type === "boolean") return { type };
  if (type === "string") {
    return Array.isArray(schema.enum)
      ? { type, enum: schema.enum.filter((v) => v !== null) }
      : { type, ...(schema.format ? { format: schema.format } : {}) };
  }
  return { type: "string" };
};

/** A query value is a scalar, or an array of scalars sent as repeated keys. */
const queryScalar = (schema: Schema): Schema => {
  if (schema.type === "array")
    return { type: "array", items: scalarOf((schema.items as Schema) ?? {}) };
  return scalarOf(schema);
};

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

/**
 * Read the mirrored client under `specsDir` (the mirror's `specs/`) into an
 * OpenAPI document.
 */
export const clientToOpenApi = (specsDir: string): ClientSpec => {
  const warnings: string[] = [];
  const modules = new Modules(specsDir);
  const mod = modules.get(ENTRY);
  if (!mod) throw new Error(`${path.join(specsDir, ENTRY)}: not found`);
  const types = new Types(modules, warnings);

  let cls: Node | undefined;
  walk(mod.program, (n) => {
    if (n.type === "ClassDeclaration" && n.id?.name === CLIENT_CLASS) cls = n;
  });
  if (!cls) throw new Error(`${ENTRY}: no class ${CLIENT_CLASS}`);

  const operations = new Operations(types, mod, warnings, cls);
  for (const member of cls.body.body) {
    if (
      member.type !== "MethodDefinition" ||
      member.kind !== "method" ||
      member.static ||
      member.accessibility === "private" ||
      member.accessibility === "protected" ||
      member.key.type !== "Identifier"
    ) {
      continue;
    }
    operations.add(member);
  }

  return {
    spec: {
      openapi: "3.1.0",
      info: {
        title: "Multica API",
        version: "1",
        description: `Read from ${CLIENT_CLASS} in multica-ai/multica ${ENTRY}.`,
      },
      servers: [{ url: "https://api.multica.ai" }],
      paths: operations.paths,
      components: { schemas: types.components },
    },
    warnings,
  };
};
