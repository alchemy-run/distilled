/**
 * Proto3 → Smithy 2.0 JSON converter (dev-time only, provider-agnostic).
 *
 * Turns one or more `.proto` files (a package of messages, enums, and gRPC
 * services) into the same Smithy JSON model shape the other spec converters
 * produce (`{ smithy: "2.0", metadata, shapes }`), so a proto-sourced
 * provider flows through the shared `generateService` compiler.
 *
 * Mapping (proto3 JSON encoding on the wire):
 *
 *   • each selected unary `rpc` → a Smithy operation, `POST /<package>.<Service>/<Method>`
 *   • request/response messages → structures; members are camelCase (proto3 JSON)
 *   • `repeated` → list, `map<k,v>` → map (JSON object keys are strings)
 *   • `oneof` fields flatten onto the parent (proto3 JSON is untagged)
 *   • enums → string enums (proto3 JSON emits the name)
 *   • 64-bit integers → `smithy.api#String` (proto3 JSON encodes them as strings)
 *   • `bytes` → `smithy.api#Blob` (base64 on the JSON wire)
 *   • `google.protobuf.Empty` I/O → `smithy.api#Unit`
 *   • an RPC that streams its request → a model of connection messages
 *     (`convertStreamedRpcToSmithy`)
 *   • other streaming RPCs are skipped by default (they are not request/response POSTs)
 *
 * The converter does not speak binary protobuf. Generated SDKs send proto3
 * JSON at the gRPC method path — Connect-JSON / grpc-JSON transcoding shape.
 */

import {
  DEFAULT_TRAIT,
  OPEN_ENUM_TRAIT,
  PROTO3_JSON_METADATA,
  SERVER_STREAMING_TRAIT,
} from "./members.ts";
import { MESSAGE_TRAIT } from "./message-trait.ts";
import {
  ERROR_MATCHERS_TRAIT,
  isSensitiveMemberName,
  SENSITIVE_FIELD_PATTERNS,
} from "./openapi.ts";

// ============================================================================
// Prelude
// ============================================================================

export const PRELUDE = {
  String: "smithy.api#String",
  Boolean: "smithy.api#Boolean",
  Integer: "smithy.api#Integer",
  Long: "smithy.api#Long",
  Float: "smithy.api#Float",
  Double: "smithy.api#Double",
  Timestamp: "smithy.api#Timestamp",
  Blob: "smithy.api#Blob",
  Document: "smithy.api#Document",
  Unit: "smithy.api#Unit",
} as const;

const SCALAR_TARGETS: Record<string, string> = {
  double: PRELUDE.Double,
  float: PRELUDE.Float,
  int32: PRELUDE.Integer,
  int64: PRELUDE.Long,
  uint32: PRELUDE.Integer,
  uint64: PRELUDE.Long,
  sint32: PRELUDE.Integer,
  sint64: PRELUDE.Long,
  fixed32: PRELUDE.Integer,
  fixed64: PRELUDE.Long,
  sfixed32: PRELUDE.Integer,
  sfixed64: PRELUDE.Long,
  bool: PRELUDE.Boolean,
  string: PRELUDE.String,
  bytes: PRELUDE.Blob,
};

const WKT_TARGETS: Record<string, string> = {
  "google.protobuf.Timestamp": PRELUDE.Timestamp,
  "google.protobuf.Duration": PRELUDE.String,
  "google.protobuf.Any": PRELUDE.Document,
  "google.protobuf.Struct": PRELUDE.Document,
  "google.protobuf.Value": PRELUDE.Document,
  "google.protobuf.ListValue": PRELUDE.Document,
  "google.protobuf.BoolValue": PRELUDE.Boolean,
  "google.protobuf.StringValue": PRELUDE.String,
  "google.protobuf.BytesValue": PRELUDE.Blob,
  "google.protobuf.Int32Value": PRELUDE.Integer,
  "google.protobuf.UInt32Value": PRELUDE.Integer,
  "google.protobuf.Int64Value": PRELUDE.Long,
  "google.protobuf.UInt64Value": PRELUDE.Long,
  "google.protobuf.FloatValue": PRELUDE.Float,
  "google.protobuf.DoubleValue": PRELUDE.Double,
  "google.protobuf.FieldMask": PRELUDE.String,
  "google.protobuf.Empty": PRELUDE.Unit,
};

// ============================================================================
// AST
// ============================================================================

export interface ProtoField {
  readonly name: string;
  /** Field number (the wire tag). */
  readonly number: number;
  readonly type: string;
  readonly repeated: boolean;
  readonly optional: boolean;
  /** The `oneof` the field belongs to, by its index in the message (0-based). */
  readonly oneof?: number;
  readonly mapKey?: string;
  readonly mapValue?: string;
  readonly jsonName?: string;
  readonly deprecated: boolean;
  readonly documentation?: string;
}

export interface ProtoEnumValue {
  readonly name: string;
  readonly number: number;
  readonly deprecated: boolean;
  readonly documentation?: string;
}

export interface ProtoEnum {
  readonly name: string;
  readonly fullName: string;
  readonly values: ProtoEnumValue[];
  readonly documentation?: string;
}

export interface ProtoMessage {
  readonly name: string;
  readonly fullName: string;
  readonly fields: ProtoField[];
  readonly messages: ProtoMessage[];
  readonly enums: ProtoEnum[];
  readonly documentation?: string;
}

/** An RPC's `google.api.http` rule: its REST route (gRPC transcoding). */
export interface ProtoHttpRule {
  readonly method: "GET" | "PUT" | "POST" | "DELETE" | "PATCH";
  /** Path template, with `{field}` or `{field.path}` variables. */
  readonly path: string;
  /** `*` (every field not in the path), one field name, or absent (no body). */
  readonly body?: string;
}

export interface ProtoRpc {
  readonly name: string;
  readonly requestType: string;
  readonly responseType: string;
  readonly requestStream: boolean;
  readonly responseStream: boolean;
  readonly deprecated: boolean;
  readonly http?: ProtoHttpRule;
  readonly documentation?: string;
}

export interface ProtoService {
  readonly name: string;
  readonly fullName: string;
  readonly rpcs: ProtoRpc[];
  readonly documentation?: string;
}

export interface ProtoFile {
  readonly filename: string;
  readonly package: string;
  readonly syntax: string;
  readonly imports: string[];
  readonly messages: ProtoMessage[];
  readonly enums: ProtoEnum[];
  readonly services: ProtoService[];
}

export interface ProtoConvertOptions {
  readonly files: readonly ProtoFile[];
  readonly namespace: string;
  readonly serviceName: string;
  readonly serviceTitle?: string;
  readonly serviceDocumentation?: string;
  readonly serviceVersion?: string;
  /** Fully-qualified proto service (`modal.client.ModalClient`). */
  readonly protoService: string;
  /** Keep only these RPC names. Default: every unary RPC. */
  readonly rpcNames?: ReadonlySet<string>;
  /**
   * The operation's shape name. Default: the RPC name. A service whose RPCs
   * are bare verbs (`Get`, `List`) names them after their resource here.
   */
  readonly operationName?: (rpc: ProtoRpc, service: ProtoService) => string;
  readonly skipStreaming?: boolean;
  /**
   * Keep server-streaming RPCs (a unary request, a stream of responses) as
   * streaming operations: output `{ items: [response, ...] }`, one item per
   * message, and a call that returns the stream.
   * Client- and bidi-streaming RPCs are still skipped. Pairs with a protocol
   * that reads every frame (`@distilled.cloud/core/protocol-grpc`).
   */
  readonly collectServerStreams?: boolean;
  /**
   * Route each RPC by its `google.api.http` rule (gRPC-JSON transcoding):
   * the rule's method and path, path variables as labels, the `body` field
   * (or every other field for `*`) in the JSON body, and the rest as query
   * parameters. An RPC with no rule, or whose rule Smithy can't express (a
   * nested path variable like `{cluster.folder_id}`, a nested body field),
   * is skipped and counted in `skippedNoHttpRule`.
   */
  readonly httpRules?: boolean;
  readonly skipDeprecated?: boolean;
  /**
   * The SDK sends binary protobuf ({@link protoDescriptors}). Its codec fills
   * a missing field's default from the descriptors, so the generated schemas
   * leave the defaults out.
   */
  readonly binary?: boolean;
  /**
   * Error shapes declared on every operation, matched by HTTP status and,
   * when `code` is given, by the `code` member of the error body.
   */
  readonly errors?: ReadonlyArray<ProtoErrorSpec>;
}

export interface ProtoErrorSpec {
  readonly name: string;
  readonly status: number;
  readonly code?: string;
}

export interface ProtoConvertResult {
  readonly model: {
    smithy: "2.0";
    metadata: Record<string, unknown>;
    shapes: Record<string, any>;
  };
  readonly converted: number;
  readonly skippedStreaming: number;
  readonly skippedDeprecated: number;
  /** RPCs `httpRules` skipped: no `google.api.http` rule, or one Smithy can't express. */
  readonly skippedNoHttpRule: number;
  readonly shapeCount: number;
}

// ============================================================================
// Lexer / parser
// ============================================================================

/**
 * The primary binding of a `(google.api.http) = { ... }` option body.
 * `additional_bindings` are left out: one route per RPC.
 */
const parseHttpRule = (body: string): ProtoHttpRule | undefined => {
  let text = body.slice(body.indexOf("{") + 1);
  // Drop nested `additional_bindings { ... }` blocks (no nesting inside them).
  text = text.replace(/additional_bindings\s*:?\s*\{[^{}]*\}/g, "");
  const route = text.match(/\b(get|put|post|delete|patch)\s*:\s*"([^"]*)"/);
  if (!route) return undefined;
  const bodyField = text.match(/\bbody\s*:\s*"([^"]*)"/)?.[1];
  return {
    method: route[1]!.toUpperCase() as ProtoHttpRule["method"],
    path: route[2]!,
    ...(bodyField ? { body: bodyField } : {}),
  };
};

class ProtoParseError extends Error {
  constructor(filename: string, line: number, col: number, message: string) {
    super(`${filename}:${line}:${col}: ${message}`);
    this.name = "ProtoParseError";
  }
}

class Parser {
  readonly filename: string;
  readonly src: string;
  i = 0;
  line = 1;
  col = 1;
  lastComment = "";

  constructor(src: string, filename: string) {
    this.src = src;
    this.filename = filename;
  }

  fail(message: string): never {
    throw new ProtoParseError(this.filename, this.line, this.col, message);
  }

  peekChar(): string {
    return this.src[this.i] ?? "";
  }

  bump(): string {
    const ch = this.src[this.i] ?? "";
    this.i++;
    if (ch === "\n") {
      this.line++;
      this.col = 1;
    } else {
      this.col++;
    }
    return ch;
  }

  skipTrivia(): void {
    const comments: string[] = [];
    while (this.i < this.src.length) {
      const ch = this.peekChar();
      if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n") {
        this.bump();
        continue;
      }
      if (ch === "/" && this.src[this.i + 1] === "/") {
        this.bump();
        this.bump();
        let text = "";
        while (this.i < this.src.length && this.peekChar() !== "\n") {
          text += this.bump();
        }
        comments.push(text.trim());
        continue;
      }
      if (ch === "/" && this.src[this.i + 1] === "*") {
        this.bump();
        this.bump();
        let text = "";
        while (this.i < this.src.length) {
          if (this.peekChar() === "*" && this.src[this.i + 1] === "/") {
            this.bump();
            this.bump();
            break;
          }
          text += this.bump();
        }
        for (const line of text.split("\n")) {
          const t = line.replace(/^\s*\*?\s?/, "").trim();
          if (t) comments.push(t);
        }
        continue;
      }
      break;
    }
    if (comments.length > 0) this.lastComment = comments.join(" ");
  }

  takeDoc(): string | undefined {
    const d = this.lastComment.trim();
    this.lastComment = "";
    return d || undefined;
  }

  trailingComment(): string | undefined {
    let j = this.i;
    while (this.src[j] === " " || this.src[j] === "\t") j++;
    if (this.src[j] !== "/" || (this.src[j + 1] !== "/" && this.src[j + 1] !== "*")) {
      return undefined;
    }
    const block = this.src[j + 1] === "*";
    const end = block ? this.src.indexOf("*/", j + 2) : this.src.indexOf("\n", j + 2);
    if (block && end === -1) return undefined;
    const stop = end === -1 ? this.src.length : end;
    const text = this.src.slice(j + 2, stop).trim();
    while (this.i < (block ? stop + 2 : stop)) this.bump();
    return text || undefined;
  }

  endStatement(): string | undefined {
    this.expect(";");
    return this.trailingComment();
  }

  openBlock(): string | undefined {
    this.expect("{");
    return this.trailingComment();
  }

  peekIdent(): boolean {
    this.skipTrivia();
    const ch = this.peekChar();
    return /[A-Za-z_]/.test(ch);
  }

  ident(): string {
    this.skipTrivia();
    const ch = this.peekChar();
    if (!/[A-Za-z_]/.test(ch)) this.fail(`expected identifier, got ${JSON.stringify(ch)}`);
    let out = this.bump();
    while (/[A-Za-z0-9_]/.test(this.peekChar())) out += this.bump();
    return out;
  }

  tryIdent(want: string): boolean {
    this.skipTrivia();
    const start = this.i;
    const line = this.line;
    const col = this.col;
    const comment = this.lastComment;
    if (!this.peekIdent()) return false;
    const got = this.ident();
    if (got === want) return true;
    this.i = start;
    this.line = line;
    this.col = col;
    this.lastComment = comment;
    return false;
  }

  dotted(): string {
    let name = this.ident();
    while (this.tryChar(".")) name += `.${this.ident()}`;
    return name;
  }

  tryChar(ch: string): boolean {
    this.skipTrivia();
    if (this.peekChar() === ch) {
      this.bump();
      return true;
    }
    return false;
  }

  expect(ch: string): void {
    this.skipTrivia();
    if (this.peekChar() !== ch) {
      this.fail(`expected ${JSON.stringify(ch)}, got ${JSON.stringify(this.peekChar())}`);
    }
    this.bump();
  }

  stringLit(): string {
    this.skipTrivia();
    const q = this.peekChar();
    if (q !== '"' && q !== "'") this.fail("expected string literal");
    this.bump();
    let out = "";
    while (this.i < this.src.length && this.peekChar() !== q) {
      const ch = this.bump();
      if (ch === "\\" && this.i < this.src.length) {
        const n = this.bump();
        const esc: Record<string, string> = {
          n: "\n",
          t: "\t",
          r: "\r",
          '"': '"',
          "'": "'",
          "\\": "\\",
        };
        out += esc[n] ?? n;
      } else {
        out += ch;
      }
    }
    if (this.peekChar() !== q) this.fail("unterminated string");
    this.bump();
    return out;
  }

  number(): number {
    this.skipTrivia();
    let s = "";
    if (this.peekChar() === "-") s += this.bump();
    if (!/[0-9]/.test(this.peekChar())) this.fail("expected number");
    while (/[0-9]/.test(this.peekChar())) s += this.bump();
    return Number(s);
  }

  skipUntil(ch: string): void {
    this.skipTrivia();
    while (this.i < this.src.length && this.peekChar() !== ch) {
      if (this.peekChar() === '"' || this.peekChar() === "'") this.stringLit();
      else if (this.peekChar() === "{") {
        this.bump();
        this.skipUntil("}");
        this.expect("}");
      } else {
        this.bump();
      }
    }
  }

  /** An option name: `deprecated`, `(custom)`, `(custom.ext).field`. */
  optionName(): string {
    let key = "";
    if (this.tryChar("(")) {
      key = `(${this.tryChar(".") ? "." : ""}${this.dotted()})`;
      this.expect(")");
      while (this.tryChar(".")) key += `.${this.ident()}`;
    } else {
      key = this.dotted();
    }
    return key;
  }

  /** A numeric literal, kept as written when it is not a plain integer (`1.5`, `-inf`). */
  numberLit(): number | string {
    this.skipTrivia();
    let s = "";
    while (/[0-9A-Za-z.+-]/.test(this.peekChar())) s += this.bump();
    if (s === "") this.fail("expected number");
    const n = Number(s);
    return Number.isNaN(n) ? s : n;
  }

  /** Skip an aggregate option value (`{ ... }`), returning its source text. */
  skipAggregate(): string {
    this.skipTrivia();
    const start = this.i;
    this.expect("{");
    this.skipUntil("}");
    this.expect("}");
    return this.src.slice(start, this.i);
  }

  parseOptions(): { jsonName?: string; deprecated: boolean } {
    let jsonName: string | undefined;
    let deprecated = false;
    if (!this.tryChar("[")) return { deprecated };
    while (true) {
      this.skipTrivia();
      if (this.peekChar() === "]") break;
      const key = this.optionName();
      this.expect("=");
      this.skipTrivia();
      let value: unknown;
      if (this.peekChar() === '"' || this.peekChar() === "'") value = this.stringLit();
      else if (this.tryIdent("true")) value = true;
      else if (this.tryIdent("false")) value = false;
      else if (this.peekChar() === "{") value = this.skipAggregate();
      else if (/[0-9.+-]/.test(this.peekChar())) value = this.numberLit();
      else value = this.ident();
      if (key === "json_name" && typeof value === "string") jsonName = value;
      if (key === "deprecated" && value === true) deprecated = true;
      this.tryChar(",");
    }
    this.expect("]");
    return { jsonName, deprecated };
  }

  parseField(): ProtoField {
    const documentation = this.takeDoc();
    let repeated = false;
    let optional = false;
    if (this.tryIdent("repeated")) repeated = true;
    else if (this.tryIdent("optional")) optional = true;
    let mapKey: string | undefined;
    let mapValue: string | undefined;
    let type: string;
    if (this.tryIdent("map")) {
      this.expect("<");
      mapKey = this.dotted();
      this.expect(",");
      mapValue = this.dotted();
      this.expect(">");
      type = `map<${mapKey},${mapValue}>`;
    } else {
      type = this.dotted();
    }
    const name = this.ident();
    this.expect("=");
    const number = this.number();
    const opts = this.parseOptions();
    const trailing = this.endStatement();
    return {
      name,
      number,
      type,
      repeated,
      optional,
      mapKey,
      mapValue,
      jsonName: opts.jsonName,
      deprecated: opts.deprecated,
      documentation: documentation ?? trailing,
    };
  }

  parseEnum(pkg: string, prefix: string): ProtoEnum {
    const documentation = this.takeDoc();
    const name = this.ident();
    const fullName = prefix ? `${prefix}.${name}` : `${pkg}.${name}`;
    const trailing = this.openBlock();
    const values: ProtoEnumValue[] = [];
    while (true) {
      this.skipTrivia();
      if (this.peekChar() === "}") break;
      if (this.tryIdent("option") || this.tryIdent("reserved")) {
        this.skipUntil(";");
        this.endStatement();
        continue;
      }
      const vdoc = this.takeDoc();
      const vname = this.ident();
      this.expect("=");
      const number = this.number();
      const opts = this.parseOptions();
      const trailing = this.endStatement();
      values.push({
        name: vname,
        number,
        deprecated: opts.deprecated,
        documentation: vdoc ?? trailing,
      });
    }
    this.expect("}");
    this.tryChar(";");
    return { name, fullName, values, documentation: documentation ?? trailing };
  }

  parseMessage(pkg: string, prefix: string): ProtoMessage {
    const documentation = this.takeDoc();
    const name = this.ident();
    const fullName = prefix ? `${prefix}.${name}` : `${pkg}.${name}`;
    const trailing = this.openBlock();
    const fields: ProtoField[] = [];
    let oneofs = 0;
    const messages: ProtoMessage[] = [];
    const enums: ProtoEnum[] = [];
    while (true) {
      this.skipTrivia();
      if (this.peekChar() === "}") break;
      if (this.tryIdent("option") || this.tryIdent("reserved") || this.tryIdent("extensions")) {
        this.skipUntil(";");
        this.endStatement();
        continue;
      }
      if (this.tryIdent("message")) {
        messages.push(this.parseMessage(pkg, fullName));
        continue;
      }
      if (this.tryIdent("enum")) {
        enums.push(this.parseEnum(pkg, fullName));
        continue;
      }
      if (this.tryIdent("oneof")) {
        this.ident();
        this.openBlock();
        const oneof = oneofs++;
        while (true) {
          this.skipTrivia();
          if (this.peekChar() === "}") break;
          if (this.tryIdent("option")) {
            this.skipUntil(";");
            this.endStatement();
            continue;
          }
          fields.push({ ...this.parseField(), optional: true, oneof });
        }
        this.expect("}");
        continue;
      }
      if (this.peekChar() === ";") {
        this.bump();
        continue;
      }
      fields.push(this.parseField());
    }
    this.expect("}");
    this.tryChar(";");
    return { name, fullName, fields, messages, enums, documentation: documentation ?? trailing };
  }

  parseRpc(): ProtoRpc {
    const documentation = this.takeDoc();
    const name = this.ident();
    this.expect("(");
    const requestStream = this.tryIdent("stream");
    const requestType = this.dotted();
    this.expect(")");
    if (!this.tryIdent("returns")) this.fail("expected `returns`");
    this.expect("(");
    const responseStream = this.tryIdent("stream");
    const responseType = this.dotted();
    this.expect(")");
    let deprecated = false;
    let http: ProtoHttpRule | undefined;
    let trailing: string | undefined;
    if (this.tryChar("{")) {
      trailing = this.trailingComment();
      while (true) {
        this.skipTrivia();
        if (this.peekChar() === "}") break;
        if (this.peekChar() === ";") {
          this.bump();
          continue;
        }
        if (this.tryIdent("option")) {
          const start = this.i;
          this.skipUntil(";");
          const body = this.src.slice(start, this.i);
          if (/^\s*deprecated\s*=\s*true/.test(body)) deprecated = true;
          if (/^\s*\(\s*google\.api\.http\s*\)\s*=/.test(body)) http = parseHttpRule(body);
          this.endStatement();
          continue;
        }
        this.skipUntil("}");
      }
      this.expect("}");
      this.tryChar(";");
    } else {
      trailing = this.endStatement();
    }
    return {
      name,
      requestType,
      responseType,
      requestStream,
      responseStream,
      deprecated,
      ...(http ? { http } : {}),
      documentation: documentation ?? trailing,
    };
  }

  parseService(pkg: string): ProtoService {
    const documentation = this.takeDoc();
    const name = this.ident();
    const trailing = this.openBlock();
    const rpcs: ProtoRpc[] = [];
    while (true) {
      this.skipTrivia();
      if (this.peekChar() === "}") break;
      if (this.tryIdent("option") || this.tryIdent("reserved")) {
        this.skipUntil(";");
        this.endStatement();
        continue;
      }
      if (this.tryIdent("rpc")) {
        rpcs.push(this.parseRpc());
        continue;
      }
      if (this.peekChar() === ";") {
        this.bump();
        continue;
      }
      this.fail(`unexpected token in service ${name}`);
    }
    this.expect("}");
    this.tryChar(";");
    return { name, fullName: `${pkg}.${name}`, rpcs, documentation: documentation ?? trailing };
  }

  parseFile(): ProtoFile {
    let syntax = "proto2";
    let pkg = "";
    const imports: string[] = [];
    const messages: ProtoMessage[] = [];
    const enums: ProtoEnum[] = [];
    const services: ProtoService[] = [];
    this.skipTrivia();
    while (this.i < this.src.length) {
      this.skipTrivia();
      if (this.i >= this.src.length) break;
      if (this.tryIdent("syntax")) {
        this.expect("=");
        syntax = this.stringLit();
        this.endStatement();
        continue;
      }
      if (this.tryIdent("package")) {
        pkg = this.dotted();
        this.endStatement();
        continue;
      }
      if (this.tryIdent("import")) {
        this.tryIdent("public");
        this.tryIdent("weak");
        imports.push(this.stringLit());
        this.endStatement();
        continue;
      }
      if (this.tryIdent("option")) {
        this.skipUntil(";");
        this.endStatement();
        continue;
      }
      if (this.tryIdent("message")) {
        messages.push(this.parseMessage(pkg, ""));
        continue;
      }
      if (this.tryIdent("enum")) {
        enums.push(this.parseEnum(pkg, ""));
        continue;
      }
      if (this.tryIdent("extend")) {
        // Custom option declarations (`extend google.protobuf.FieldOptions`)
        // add no API shapes.
        this.dotted();
        this.skipAggregate();
        this.tryChar(";");
        continue;
      }
      if (this.tryIdent("service")) {
        services.push(this.parseService(pkg));
        continue;
      }
      this.fail(`unexpected token ${JSON.stringify(this.peekChar())}`);
    }
    return {
      filename: this.filename,
      package: pkg,
      syntax,
      imports,
      messages,
      enums,
      services,
    };
  }
}

/** Parse a proto3 source file into an AST. */
export const parseProto = (text: string, filename = "input.proto"): ProtoFile => {
  const file = new Parser(text, filename).parseFile();
  if (file.syntax !== "proto3") {
    throw new Error(`${filename}: expected proto3, got ${JSON.stringify(file.syntax)}`);
  }
  return file;
};

// ============================================================================
// Type universe
// ============================================================================

interface TypeIndex {
  messages: Map<string, ProtoMessage>;
  enums: Map<string, ProtoEnum>;
  services: ProtoService[];
}

const walkMessage = (msg: ProtoMessage, index: TypeIndex): void => {
  index.messages.set(msg.fullName, msg);
  for (const nested of msg.messages) walkMessage(nested, index);
  for (const en of msg.enums) index.enums.set(en.fullName, en);
};

const indexFiles = (files: readonly ProtoFile[]): TypeIndex => {
  const index: TypeIndex = {
    messages: new Map(),
    enums: new Map(),
    services: [],
  };
  for (const file of files) {
    for (const msg of file.messages) walkMessage(msg, index);
    for (const en of file.enums) index.enums.set(en.fullName, index.enums.get(en.fullName) ?? en);
    index.services.push(...file.services);
  }
  return index;
};

const resolveName = (
  name: string,
  pkg: string,
  scope: string | undefined,
  index: TypeIndex,
): string => {
  const stripped = name.startsWith(".") ? name.slice(1) : name;
  if (SCALAR_TARGETS[stripped]) return stripped;
  if (WKT_TARGETS[stripped] || stripped.startsWith("google.protobuf.")) return stripped;
  const candidates: string[] = [];
  if (name.startsWith(".")) {
    candidates.push(stripped);
  } else {
    // Innermost scope outward, through the parent packages (protoc's rule):
    // `operation.Operation` in `yandex.cloud.compute.v1` is `yandex.cloud.operation.Operation`.
    const base = scope ?? pkg;
    if (base) {
      const parts = base.split(".");
      for (let i = parts.length; i >= 0; i--) {
        const prefix = parts.slice(0, i).join(".");
        candidates.push(prefix ? `${prefix}.${stripped}` : stripped);
      }
    }
    if (pkg) candidates.push(`${pkg}.${stripped}`);
    candidates.push(stripped);
  }
  for (const c of candidates) {
    if (index.messages.has(c) || index.enums.has(c)) return c;
  }
  throw new Error(`unresolved proto type ${JSON.stringify(name)} (package ${pkg}, scope ${scope})`);
};

// ============================================================================
// Smithy emission
// ============================================================================

interface Bag {
  shapes: Record<string, any>;
  names: Set<string>;
  namespace: string;
}

const capitalize = (s: string): string => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

const ident = (s: string): string => {
  let out = s.replace(/[^A-Za-z0-9_]/g, "_");
  if (/^[0-9]/.test(out)) out = `_${out}`;
  return out || "_";
};

/**
 * A field's proto3 JSON name, by protoc's rule: drop every `_` and upper-case
 * the character after it (`field__name4_` -> `fieldName4`).
 */
const jsonNameOf = (name: string): string => {
  let out = "";
  let upper = false;
  for (const c of name) {
    if (c === "_") upper = true;
    else {
      out += upper ? c.toUpperCase() : c;
      upper = false;
    }
  }
  return out;
};

const shapeNameFor = (fullName: string): string => {
  const parts = fullName.split(".").filter(Boolean);
  // Drop the proto package (everything before the first PascalCase type).
  const start = parts.findIndex((p) => /^[A-Z]/.test(p));
  const typeParts = start >= 0 ? parts.slice(start) : parts.slice(-1);
  return ident(typeParts.join(""));
};

const addExact = (bag: Bag, name: string, def: any): string => {
  const id = `${bag.namespace}#${name}`;
  if (bag.shapes[id] !== undefined) {
    throw new Error(`smithy shape ${id} already exists`);
  }
  bag.shapes[id] = def;
  bag.names.add(name);
  return id;
};

const addShape = (bag: Bag, base: string, def: any): string => {
  let want = ident(capitalize(base));
  let name = want;
  let n = 2;
  while (bag.names.has(name)) name = `${want}${n++}`;
  return addExact(bag, name, def);
};

const oneLineDoc = (s: string | undefined): string | undefined => {
  const t = s?.replace(/\s+/g, " ").trim();
  return t ? t : undefined;
};

const isSensitive = (name: string): boolean => SENSITIVE_FIELD_PATTERNS.some((re) => re.test(name));

const EMPTY_STRUCT_ID = "GoogleProtobufEmpty";

type EmitCtx = {
  bag: Bag;
  index: TypeIndex;
  pkg: string;
  memo: Map<string, string>;
  listMemo: Map<string, string>;
  mapMemo: Map<string, string>;
};

const emitEnum = (ctx: EmitCtx, en: ProtoEnum): string => {
  const cached = ctx.memo.get(en.fullName);
  if (cached) return cached;
  const members: Record<string, any> = {};
  const used = new Set<string>();
  for (const v of en.values) {
    let mn = ident(v.name);
    let k = 2;
    while (used.has(mn)) mn = `${ident(v.name)}_${k++}`;
    used.add(mn);
    const traits: Record<string, any> = { "smithy.api#enumValue": v.name };
    const doc = oneLineDoc(v.documentation);
    if (doc) traits["smithy.api#documentation"] = doc;
    if (v.deprecated) traits["smithy.api#deprecated"] = {};
    members[mn] = { target: "smithy.api#Unit", traits };
  }
  const def: any = { type: "enum", members, traits: { [OPEN_ENUM_TRAIT]: {} } };
  const doc = oneLineDoc(en.documentation);
  if (doc) def.traits["smithy.api#documentation"] = doc;
  const id = addShape(ctx.bag, shapeNameFor(en.fullName), def);
  ctx.memo.set(en.fullName, id);
  return id;
};

const emitEmptyStruct = (ctx: EmitCtx): string => {
  const cached = ctx.memo.get("google.protobuf.Empty.struct");
  if (cached) return cached;
  const id = addShape(ctx.bag, EMPTY_STRUCT_ID, {
    type: "structure",
    members: {},
    traits: {
      "smithy.api#documentation": "google.protobuf.Empty as a nested field.",
    },
  });
  ctx.memo.set("google.protobuf.Empty.struct", id);
  return id;
};

const emitType = (
  ctx: EmitCtx,
  raw: string,
  scope: string | undefined,
  asField: boolean,
): string => {
  if (SCALAR_TARGETS[raw]) return SCALAR_TARGETS[raw]!;
  const resolved = resolveName(raw, ctx.pkg, scope, ctx.index);
  if (SCALAR_TARGETS[resolved]) return SCALAR_TARGETS[resolved]!;
  if (resolved === "google.protobuf.Empty") {
    return asField ? emitEmptyStruct(ctx) : PRELUDE.Unit;
  }
  if (WKT_TARGETS[resolved]) return WKT_TARGETS[resolved]!;
  const cached = ctx.memo.get(resolved);
  if (cached) return cached;
  const en = ctx.index.enums.get(resolved);
  if (en) return emitEnum(ctx, en);
  const msg = ctx.index.messages.get(resolved);
  if (!msg) throw new Error(`no message or enum for ${resolved}`);
  return emitMessage(ctx, msg);
};

const listOf = (ctx: EmitCtx, elem: string): string => {
  const cached = ctx.listMemo.get(elem);
  if (cached) return cached;
  const local = elem.split("#")[1] ?? "Value";
  const id = addShape(ctx.bag, `${local}List`, {
    type: "list",
    member: { target: elem },
  });
  ctx.listMemo.set(elem, id);
  return id;
};

const mapOf = (ctx: EmitCtx, value: string): string => {
  const cached = ctx.mapMemo.get(value);
  if (cached) return cached;
  const local = value.split("#")[1] ?? "Value";
  const id = addShape(ctx.bag, `${local}Map`, {
    type: "map",
    key: { target: PRELUDE.String },
    value: { target: value },
  });
  ctx.mapMemo.set(value, id);
  return id;
};

const fieldTarget = (ctx: EmitCtx, field: ProtoField, scope: string): string => {
  if (field.mapKey && field.mapValue) {
    const value = emitType(ctx, field.mapValue, scope, true);
    return mapOf(ctx, value);
  }
  const inner = emitType(ctx, field.type, scope, true);
  return field.repeated ? listOf(ctx, inner) : inner;
};

/**
 * The OpenAPI converter's name rule ({@link isSensitiveMemberName}) for a
 * plain `string` field. `parent` is the message's simple name, so a bare
 * `value` inside a `Secret` message counts.
 */
const isSensitiveString = (field: ProtoField, tsName: string, parent: string): boolean =>
  field.type === "string" &&
  !field.repeated &&
  field.mapValue === undefined &&
  (isSensitiveMemberName(field.name, { parent }) || isSensitiveMemberName(tsName, { parent }));

const memberTraits = (field: ProtoField, tsName: string, parent: string): Record<string, any> => {
  const traits: Record<string, any> = {};
  const doc = oneLineDoc(field.documentation);
  if (doc) traits["smithy.api#documentation"] = doc;
  const wire = field.jsonName ?? jsonNameOf(field.name);
  if (wire !== tsName) traits["smithy.api#jsonName"] = wire;
  if (isSensitive(field.name) || isSensitive(tsName) || isSensitiveString(field, tsName, parent)) {
    traits["smithy.api#sensitive"] = {};
  }
  if (field.deprecated) traits["smithy.api#deprecated"] = {};
  return traits;
};

const SCALAR_DEFAULTS: Record<string, unknown> = {
  double: 0,
  float: 0,
  int32: 0,
  uint32: 0,
  sint32: 0,
  fixed32: 0,
  sfixed32: 0,
  int64: "0",
  uint64: "0",
  sint64: "0",
  fixed64: "0",
  sfixed64: "0",
  bool: false,
  string: "",
  bytes: "",
};

/**
 * The proto3 default of a field without presence, as its proto3 JSON value
 * (the Smithy `default` trait), or `undefined` for a field with presence: an
 * `optional` or `oneof` field, or a message field. A reader sees the
 * default when the writer leaves the field out, so a response always has it.
 */
const proto3Default = (ctx: EmitCtx, field: ProtoField, scope: string): unknown => {
  if (field.optional) return undefined;
  if (field.mapKey && field.mapValue) return {};
  if (field.repeated) return [];
  if (field.type in SCALAR_DEFAULTS) return SCALAR_DEFAULTS[field.type];
  const resolved = resolveName(field.type, ctx.pkg, scope, ctx.index);
  if (resolved in SCALAR_DEFAULTS) return SCALAR_DEFAULTS[resolved];
  const en = ctx.index.enums.get(resolved);
  return en ? (en.values.find((v) => v.number === 0) ?? en.values[0])?.name : undefined;
};

const emitMembers = (
  ctx: EmitCtx,
  fields: readonly ProtoField[],
  scope: string,
): Record<string, any> => {
  const members: Record<string, any> = {};
  const used = new Set<string>();
  for (const field of fields) {
    let tsName = ident(jsonNameOf(field.name));
    let k = 2;
    while (used.has(tsName)) tsName = `${ident(jsonNameOf(field.name))}${k++}`;
    used.add(tsName);
    const traits = memberTraits(field, tsName, scope.split(".").at(-1) ?? scope);
    const fallback = proto3Default(ctx, field, scope);
    if (fallback !== undefined) traits[DEFAULT_TRAIT] = fallback;
    members[tsName] = {
      target: fieldTarget(ctx, field, scope),
      ...(Object.keys(traits).length ? { traits } : {}),
    };
  }
  return members;
};

const emitMessage = (ctx: EmitCtx, msg: ProtoMessage): string => {
  const cached = ctx.memo.get(msg.fullName);
  if (cached) return cached;
  const def: any = { type: "structure", members: {} };
  const doc = oneLineDoc(msg.documentation);
  if (doc) def.traits = { "smithy.api#documentation": doc };
  const id = addShape(ctx.bag, shapeNameFor(msg.fullName), def);
  ctx.memo.set(msg.fullName, id);
  def.members = emitMembers(ctx, msg.fields, msg.fullName);
  return id;
};

const copyIo = (
  ctx: EmitCtx,
  rpcName: string,
  side: "Request" | "Response",
  typeName: string,
): string => {
  if (SCALAR_TARGETS[typeName]) {
    return addShape(ctx.bag, `${rpcName}${side}`, {
      type: "structure",
      members: {
        value: {
          target: SCALAR_TARGETS[typeName],
          traits: { "smithy.api#required": {} },
        },
      },
      traits: {
        [side === "Request" ? "smithy.api#input" : "smithy.api#output"]: {},
      },
    });
  }
  const resolved = resolveName(typeName, ctx.pkg, undefined, ctx.index);
  if (resolved === "google.protobuf.Empty") return PRELUDE.Unit;
  if (WKT_TARGETS[resolved] && resolved !== "google.protobuf.Empty") {
    return addShape(ctx.bag, `${rpcName}${side}`, {
      type: "structure",
      members: {
        value: {
          target: WKT_TARGETS[resolved],
          traits: { "smithy.api#required": {} },
        },
      },
      traits: {
        [side === "Request" ? "smithy.api#input" : "smithy.api#output"]: {},
      },
    });
  }
  const en = ctx.index.enums.get(resolved);
  if (en) {
    return addShape(ctx.bag, `${rpcName}${side}`, {
      type: "structure",
      members: {
        value: {
          target: emitEnum(ctx, en),
          traits: { "smithy.api#required": {} },
        },
      },
      traits: {
        [side === "Request" ? "smithy.api#input" : "smithy.api#output"]: {},
      },
    });
  }
  const msg = ctx.index.messages.get(resolved);
  if (!msg) throw new Error(`rpc ${rpcName}: ${side} type ${typeName} is not a message`);
  return addShape(ctx.bag, `${rpcName}${side}`, {
    type: "structure",
    members: emitMembers(ctx, msg.fields, msg.fullName),
    traits: {
      [side === "Request" ? "smithy.api#input" : "smithy.api#output"]: {},
    },
  });
};

/** Leading PascalCase token of an RPC name (`AppCreate` → `App`). */
export const rpcGroupName = (rpcName: string): string => {
  const m = rpcName.match(/^([A-Z][a-z]+|[A-Z]+(?![a-z]))/);
  return m?.[1] ?? rpcName;
};

/** The proto service `protoService` names, and an empty model to convert it into. */
const openService = (options: {
  readonly files: readonly ProtoFile[];
  readonly namespace: string;
  readonly protoService: string;
}): { readonly service: ProtoService; readonly ctx: EmitCtx } => {
  const index = indexFiles(options.files);
  const service = index.services.find((s) => s.fullName === options.protoService);
  if (!service) {
    throw new Error(
      `proto service ${options.protoService} not found (have ${index.services
        .map((s) => s.fullName)
        .join(", ")})`,
    );
  }
  const file = options.files.find((f) => f.services.some((s) => s.fullName === service.fullName));
  const pkg = file?.package ?? service.fullName.split(".").slice(0, -1).join(".");

  const bag: Bag = {
    shapes: {},
    names: new Set(),
    namespace: options.namespace,
  };
  const ctx: EmitCtx = {
    bag,
    index,
    pkg,
    memo: new Map(),
    listMemo: new Map(),
    mapMemo: new Map(),
  };
  return { service, ctx };
};

export const convertProtoToSmithy = (options: ProtoConvertOptions): ProtoConvertResult => {
  const { service, ctx } = openService(options);
  const { bag } = ctx;

  const skipStreaming = options.skipStreaming ?? true;
  const skipDeprecated = options.skipDeprecated ?? true;
  let converted = 0;
  let skippedStreaming = 0;
  let skippedDeprecated = 0;
  let skippedNoHttpRule = 0;
  const serviceOps: Array<{ target: string }> = [];

  // Reserve RPC local names so message/enum shapes that share an RPC's
  // PascalCase name (`AppDeploymentHistory`, `DomainList`) uniquify instead
  // of being overwritten when the operation is addExact'd. The Smithy
  // service shape is `${serviceName}Service` for the same reason (`Image`
  // the message vs Image the RPC group).
  const serviceShapeName = options.serviceName.endsWith("Service")
    ? options.serviceName
    : `${options.serviceName}Service`;
  bag.names.add(serviceShapeName);
  const errorTargets = (options.errors ?? []).map((error) => ({
    target: addExact(bag, error.name, {
      type: "structure",
      members: {
        message: { target: "smithy.api#String" },
        body: { target: "smithy.api#Document" },
      },
      traits: {
        "smithy.api#error": error.status < 500 ? "client" : "server",
        "smithy.api#httpError": error.status,
        [ERROR_MATCHERS_TRAIT]: [
          error.code === undefined
            ? { status: error.status }
            : { status: error.status, body: { "/code": error.code } },
        ],
      },
    }),
  }));
  const opNameOf = (rpc: ProtoRpc): string => options.operationName?.(rpc, service) ?? rpc.name;
  for (const rpc of service.rpcs) {
    if (options.rpcNames && !options.rpcNames.has(rpc.name)) continue;
    bag.names.add(opNameOf(rpc));
  }

  for (const rpc of service.rpcs) {
    if (options.rpcNames && !options.rpcNames.has(rpc.name)) continue;
    const collect =
      options.collectServerStreams === true && rpc.responseStream && !rpc.requestStream;
    if ((rpc.requestStream || rpc.responseStream) && !collect) {
      if (skipStreaming) {
        skippedStreaming++;
        continue;
      }
    }
    if (rpc.deprecated && skipDeprecated) {
      skippedDeprecated++;
      continue;
    }
    const rule = options.httpRules ? rpc.http : undefined;
    if (options.httpRules && (rule === undefined || !isExpressibleRule(rule))) {
      skippedNoHttpRule++;
      continue;
    }

    const opName = opNameOf(rpc);
    const input = copyIo(ctx, opName, "Request", rpc.requestType);
    const output = collect
      ? addShape(bag, `${opName}Stream`, {
          type: "structure",
          members: {
            items: {
              target: listOf(ctx, emitType(ctx, rpc.responseType, undefined, true)),
              traits: {
                "smithy.api#required": {},
                "smithy.api#documentation":
                  "Every message of the server stream, in order. The stream ends when the server ends it (bound it with the request's timeout).",
              },
            },
          },
          traits: { "smithy.api#output": {} },
        })
      : copyIo(ctx, opName, "Response", rpc.responseType);
    const traits: Record<string, any> = {
      "smithy.api#http": rule
        ? { method: rule.method, uri: bindHttpRule(bag, input, rule, opName), code: 200 }
        : { method: "POST", uri: `/${service.fullName}/${rpc.name}`, code: 200 },
    };
    const doc = oneLineDoc(rpc.documentation);
    if (doc) traits["smithy.api#documentation"] = doc;
    if (rpc.deprecated) traits["smithy.api#deprecated"] = {};
    if (collect) traits[SERVER_STREAMING_TRAIT] = {};

    const opId = addExact(bag, opName, {
      type: "operation",
      input: { target: input },
      output: { target: output },
      ...(errorTargets.length > 0 ? { errors: errorTargets } : {}),
      traits,
    });
    serviceOps.push({ target: opId });
    converted++;
  }

  addExact(bag, serviceShapeName, {
    type: "service",
    version: options.serviceVersion ?? "1.0",
    operations: serviceOps,
    traits: {
      "smithy.api#title": options.serviceTitle ?? options.serviceName,
      ...(options.serviceDocumentation
        ? { "smithy.api#documentation": options.serviceDocumentation }
        : {}),
    },
  });

  return {
    model: {
      smithy: "2.0",
      metadata: {
        ...(options.binary ? {} : { [PROTO3_JSON_METADATA]: true }),
        suppressions: [
          { id: "HttpUriConflict", namespace: "*" },
          { id: "HttpMethodSemantics", namespace: "*" },
          { id: "UnreferencedShape", namespace: "*" },
        ],
      },
      shapes: bag.shapes,
    },
    converted,
    skippedStreaming,
    skippedDeprecated,
    skippedNoHttpRule,
    shapeCount: Object.keys(bag.shapes).length,
  };
};

export interface StreamedRpcOptions {
  readonly files: readonly ProtoFile[];
  /** The model's own namespace: one RPC is one connection, so one module. */
  readonly namespace: string;
  /** Fully-qualified proto service, e.g. `boxd.api.v1.BoxdApi`. */
  readonly protoService: string;
  readonly rpcName: string;
}

/**
 * An RPC whose request is a stream, as the messages of a connection that
 * `@distilled.cloud/core/duplex-grpc` opens: `Write` sends one request
 * message. Then `Output` streams the responses and `End` ends our side, or,
 * for an RPC with one response, `Finish` ends our side and returns it.
 * {@link messageEmission} (`./messages.ts`) emits it.
 */
export const convertStreamedRpcToSmithy = (
  options: StreamedRpcOptions,
): ProtoConvertResult["model"] => {
  const { service, ctx } = openService(options);
  const { bag } = ctx;
  const rpc = service.rpcs.find((r) => r.name === options.rpcName);
  if (rpc?.requestStream !== true) {
    throw new Error(
      `${options.protoService}/${options.rpcName} is not an RPC that streams its request`,
    );
  }
  const names = rpc.responseStream ? ["Write", "Output", "End"] : ["Write", "Finish"];
  for (const name of [...names, `${rpc.name}Service`]) bag.names.add(name);
  const add = (name: string, kind: string, input: string, output: string, doc: string) => ({
    target: addExact(bag, name, {
      type: "operation",
      input: { target: input },
      output: { target: output },
      traits: {
        [MESSAGE_TRAIT]: { kind, type: name.toLowerCase() },
        "smithy.api#documentation": doc,
      },
    }),
  });
  const rpcDoc = oneLineDoc(rpc.documentation);
  const write = add(
    "Write",
    "notification",
    copyIo(ctx, rpc.name, "Request", rpc.requestType),
    PRELUDE.Unit,
    `Sends one message.${rpcDoc ? ` ${rpcDoc}` : ""}`,
  );
  const operations = rpc.responseStream
    ? [
        write,
        add(
          "Output",
          "event",
          emitType(ctx, rpc.responseType, undefined, true),
          PRELUDE.Unit,
          "The server's messages, in order, until the call ends. Consume it once.",
        ),
        add(
          "End",
          "notification",
          PRELUDE.Unit,
          PRELUDE.Unit,
          "Ends our side of the call. The server may go on sending.",
        ),
      ]
    : [
        write,
        add(
          "Finish",
          "request",
          PRELUDE.Unit,
          copyIo(ctx, rpc.name, "Response", rpc.responseType),
          "Ends our side of the call and waits for the server's response.",
        ),
      ];
  addExact(bag, `${rpc.name}Service`, { type: "service", version: "1.0", operations });
  return { smithy: "2.0", metadata: {}, shapes: bag.shapes };
};

const PATH_VARIABLE = /\{([^}]*)\}/g;

/** Smithy binds only top-level members: no `{a.b}`, no `{name=pattern}`, no `body: "a.b"`. */
const isExpressibleRule = (rule: ProtoHttpRule): boolean =>
  [...rule.path.matchAll(PATH_VARIABLE)].every((m) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(m[1]!)) &&
  (rule.body === undefined || rule.body === "*" || /^[A-Za-z_][A-Za-z0-9_]*$/.test(rule.body));

/**
 * Bind the request members of `input` to `rule`, the way gRPC transcoding
 * reads a request: path variables are labels, the `body` field (or every
 * remaining field for `*`) is the body, and every remaining field is a query
 * parameter under its proto3 JSON name. Returns the Smithy URI, with each path
 * variable renamed to its member.
 */
const bindHttpRule = (bag: Bag, input: string, rule: ProtoHttpRule, rpcName: string): string => {
  const members: Record<string, any> =
    input === PRELUDE.Unit ? {} : (bag.shapes[input]?.members ?? {});
  const memberFor = (field: string): string => {
    const name = ident(jsonNameOf(field));
    if (members[name] === undefined) {
      throw new Error(`rpc ${rpcName}: http rule names ${field}, which the request lacks`);
    }
    return name;
  };
  const withTrait = (name: string, trait: string, value: unknown) => {
    const member = members[name];
    member.traits = { ...member.traits, [trait]: value };
  };
  const bound = new Set<string>();
  const uri = rule.path.replace(PATH_VARIABLE, (_, field: string) => {
    const name = memberFor(field);
    bound.add(name);
    withTrait(name, "smithy.api#httpLabel", {});
    withTrait(name, "smithy.api#required", {});
    return `{${name}}`;
  });
  if (rule.body === "*") return uri;
  if (rule.body !== undefined) {
    const name = memberFor(rule.body);
    bound.add(name);
    withTrait(name, "smithy.api#httpPayload", {});
  }
  for (const [name, member] of Object.entries(members)) {
    if (bound.has(name)) continue;
    withTrait(name, "smithy.api#httpQuery", member.traits?.["smithy.api#jsonName"] ?? name);
  }
  return uri;
};

// ============================================================================
// Binary wire descriptors
// ============================================================================

/** Field kinds of `@distilled.cloud/core/protobuf`. */
const SCALAR_KINDS = new Set([
  "double",
  "float",
  "int32",
  "int64",
  "uint32",
  "uint64",
  "sint32",
  "sint64",
  "fixed32",
  "fixed64",
  "sfixed32",
  "sfixed64",
  "bool",
  "string",
  "bytes",
]);

type DescriptorField = [
  number,
  string,
  string,
  (string | [string, string, string?] | 0)?,
  (0 | 1)?,
  number?,
];

export interface ProtoDescriptorTable {
  messages: Record<string, DescriptorField[]>;
  enums: Record<string, Record<string, number>>;
  methods: Record<string, [string, string, 1?]>;
}

/**
 * The descriptor table `@distilled.cloud/core/protobuf` transcodes with:
 * every message's fields (number, proto3 JSON name, kind, reference), every
 * enum's values, and every kept RPC's request/response types by gRPC path.
 * JSON names match the Smithy members `convertProtoToSmithy` emits.
 */
export const protoDescriptors = (
  files: readonly ProtoFile[],
  options: {
    readonly collectServerStreams?: boolean;
    /** Names of RPCs to keep though their request is a stream ({@link convertStreamedRpcToSmithy}). */
    readonly streamedRequests?: readonly string[];
    readonly skipDeprecated?: boolean;
  } = {},
): ProtoDescriptorTable => {
  const index = indexFiles(files);
  const table: ProtoDescriptorTable = { messages: {}, enums: {}, methods: {} };
  const pkgOf = (fullName: string): string => {
    for (const file of files) {
      if (fullName.startsWith(`${file.package}.`)) return file.package;
    }
    return "";
  };
  const kindOf = (raw: string, pkg: string, scope: string): [string, string | undefined] => {
    if (SCALAR_KINDS.has(raw)) return [raw, undefined];
    const resolved = resolveName(raw, pkg, scope, index);
    if (SCALAR_KINDS.has(resolved)) return [resolved, undefined];
    if (index.enums.has(resolved)) return ["enum", resolved];
    return ["message", resolved];
  };
  for (const [name, msg] of index.messages) {
    const pkg = pkgOf(name);
    table.messages[name] = msg.fields.map((f): DescriptorField => {
      const json = f.jsonName ?? jsonNameOf(f.name);
      if (f.mapKey && f.mapValue) {
        const [kk] = kindOf(f.mapKey, pkg, name);
        const [vk, vr] = kindOf(f.mapValue, pkg, name);
        return [f.number, json, "map", vr ? [kk, vk, vr] : [kk, vk]];
      }
      const [kind, ref] = kindOf(f.type, pkg, name);
      if (f.repeated) return [f.number, json, kind, ref ?? 0, 1];
      // `optional` and `oneof` fields have presence: absent stays absent.
      // A oneof member's presence names its oneof (2, 3, ...), so setting one
      // member clears the others.
      if (f.optional) {
        return [f.number, json, kind, ref ?? 0, 0, f.oneof === undefined ? 1 : f.oneof + 2];
      }
      return ref ? [f.number, json, kind, ref] : [f.number, json, kind];
    });
  }
  for (const [name, en] of index.enums) {
    table.enums[name] = Object.fromEntries(en.values.map((v) => [v.name, v.number]));
  }
  for (const service of index.services) {
    const pkg = service.fullName.split(".").slice(0, -1).join(".");
    for (const rpc of service.rpcs) {
      if (rpc.deprecated && (options.skipDeprecated ?? true)) continue;
      const kept = rpc.requestStream
        ? options.streamedRequests?.includes(rpc.name) === true
        : !rpc.responseStream || options.collectServerStreams === true;
      if (!kept) continue;
      const req = resolveName(rpc.requestType, pkg, undefined, index);
      const res = resolveName(rpc.responseType, pkg, undefined, index);
      table.methods[`/${service.fullName}/${rpc.name}`] = rpc.responseStream
        ? [req, res, 1]
        : [req, res];
    }
  }
  return table;
};

/**
 * Throws when an operation of `models` has no method in `table`: the gRPC
 * protocol finds an operation's message types by its path, so a call to
 * one without a method could never be encoded.
 */
export const assertDescriptorsCover = (
  models: ReadonlyArray<ProtoConvertResult["model"]>,
  table: ProtoDescriptorTable,
): void => {
  const missing: string[] = [];
  for (const model of models) {
    for (const [id, shape] of Object.entries(model.shapes)) {
      const uri = shape?.type === "operation" ? shape.traits?.["smithy.api#http"]?.uri : undefined;
      if (typeof uri === "string" && !(uri in table.methods)) missing.push(`${id} (${uri})`);
    }
  }
  if (missing.length > 0) {
    throw new Error(`no gRPC descriptor method for: ${missing.join(", ")}`);
  }
};
