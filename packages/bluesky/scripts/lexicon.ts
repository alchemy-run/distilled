/**
 * Bluesky's Lexicon documents -> one OpenAPI 3.0 document per NSID group.
 *
 * A Lexicon document (https://atproto.com/specs/lexicon) describes one NSID:
 * an XRPC method (`query`, `procedure`, `subscription`), a `record`, or a
 * set of named `defs` other documents refer to. XRPC
 * (https://atproto.com/specs/xrpc) serves every method at `/xrpc/<nsid>`:
 *
 *   query      GET,  `parameters` in the query string, `output` the body
 *   procedure  POST, `parameters` in the query string, `input` the body
 *
 * A failed call answers `{ "error": "<Name>", "message"? }`, where `<Name>`
 * is one of the method's declared `errors` or a generic XRPC error.
 *
 * The methods are grouped by the NSID's first three segments
 * (`app.bsky.feed.getTimeline` -> group `app.bsky.feed`), one OpenAPI
 * document and one SDK service per group, because method names repeat
 * across the groups of one authority (`app.bsky.actor.getPreferences` and
 * `app.bsky.notification.getPreferences`).
 *
 * Every def a group's methods reach becomes a named schema of that
 * group's document (see {@link schemaName}). The mapping of each Lexicon
 * type is in {@link Converter.schema}. `subscription` methods are WebSocket
 * event streams, which the REST protocol can't call, so they are left out.
 */

import * as fs from "node:fs";
import * as path from "node:path";

/** A Lexicon type definition, as it appears in a document's `defs`. */
export interface LexDef {
  readonly type: string;
  readonly description?: string;
  readonly [key: string]: any;
}

export interface LexDoc {
  readonly lexicon: 1;
  readonly id: string;
  readonly description?: string;
  readonly defs: Readonly<Record<string, LexDef>>;
}

/** One SDK service: the XRPC methods of an NSID group. */
export interface Group {
  /** `app.bsky.feed` */
  readonly nsid: string;
  /** Service (file) name: `bsky-feed`. */
  readonly service: string;
  /** The methods, sorted by NSID. */
  readonly methods: readonly LexDoc[];
}

/** Service-name prefix of each authority; an authority not listed fails the run. */
const AUTHORITIES: Readonly<Record<string, string>> = {
  "app.bsky": "bsky",
  "chat.bsky": "chat",
  "com.atproto": "atproto",
  "tools.ozone": "ozone",
  "network.bsky": "network",
};

const METHOD_TYPES = new Set(["query", "procedure"]);

/** Read every Lexicon document listed in the mirror's `_manifest.json`. */
export const readLexicons = (specsDir: string): Map<string, LexDoc> => {
  const manifest = JSON.parse(fs.readFileSync(path.join(specsDir, "_manifest.json"), "utf8")) as {
    path: string;
  }[];
  const docs = new Map<string, LexDoc>();
  for (const entry of manifest) {
    const doc = JSON.parse(fs.readFileSync(path.join(specsDir, entry.path), "utf8")) as LexDoc;
    if (doc.lexicon !== 1 || typeof doc.id !== "string" || typeof doc.defs !== "object") {
      throw new Error(`${entry.path} is not a Lexicon document`);
    }
    docs.set(doc.id, doc);
  }
  return docs;
};

const authorityOf = (nsid: string): string => nsid.split(".").slice(0, 2).join(".");

/** The XRPC methods (queries and procedures) grouped by NSID group. */
export const groupMethods = (docs: ReadonlyMap<string, LexDoc>): Group[] => {
  const groups = new Map<string, LexDoc[]>();
  for (const doc of docs.values()) {
    if (!METHOD_TYPES.has(doc.defs.main?.type ?? "")) continue;
    const group = doc.id.split(".").slice(0, 3).join(".");
    groups.set(group, [...(groups.get(group) ?? []), doc]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([nsid, methods]) => {
      const prefix = AUTHORITIES[authorityOf(nsid)];
      if (prefix === undefined) throw new Error(`no service prefix for the authority of ${nsid}`);
      return {
        nsid,
        service: `${prefix}-${nsid.split(".")[2]!.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
        methods: methods.sort((a, b) => (a.id < b.id ? -1 : 1)),
      };
    });
};

const pascal = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** A def's identity: the NSID of its document and its name there. */
interface DefId {
  readonly nsid: string;
  readonly name: string;
}

/** `$type` value of a def: `nsid` for `main`, else `nsid#name`. */
export const typeValue = (id: DefId): string =>
  id.name === "main" ? id.nsid : `${id.nsid}#${id.name}`;

/** Resolve a Lexicon reference (`#name`, `nsid#name`, `nsid`) from `from`. */
const resolveRef = (ref: string, from: string): DefId => {
  if (ref.startsWith("#")) return { nsid: from, name: ref.slice(1) };
  const hash = ref.indexOf("#");
  return hash === -1
    ? { nsid: ref, name: "main" }
    : { nsid: ref.slice(0, hash), name: ref.slice(hash + 1) };
};

/**
 * The OpenAPI schema name of a def, unique within one group's document:
 * the NSID segments after the authority, without `defs` and without the
 * group's own name, then the def name (in `app.bsky.feed`:
 * `app.bsky.feed.defs#postView` -> `PostView`, `app.bsky.embed.images` ->
 * `EmbedImages`). A def of another authority than the group's is prefixed
 * with that authority's service prefix (`app.bsky.actor.defs#profileViewBasic`
 * from `chat.bsky.convo` -> `BskyActorProfileViewBasic`).
 */
const schemaName = (id: DefId, group: string): string => {
  const groupAuthority = authorityOf(group);
  const authority = authorityOf(id.nsid);
  const segments = id.nsid
    .split(".")
    .slice(2)
    .filter((s, i) => s !== "defs" && !(i === 0 && `${authority}.${s}` === group));
  const parts = [...segments, ...(id.name === "main" ? [] : [id.name])].map(pascal);
  const prefix = authority === groupAuthority ? "" : pascal(AUTHORITIES[authority] ?? authority);
  return prefix + parts.join("");
};

/** Every def that appears as a member of some union, by `$type` value. */
export const unionMembers = (docs: ReadonlyMap<string, LexDoc>): Set<string> => {
  const members = new Set<string>();
  const visit = (node: unknown, from: string): void => {
    if (Array.isArray(node)) return node.forEach((n) => visit(n, from));
    if (node === null || typeof node !== "object") return;
    const def = node as LexDef;
    if (def.type === "union" && Array.isArray(def.refs)) {
      for (const ref of def.refs as string[]) members.add(typeValue(resolveRef(ref, from)));
    }
    for (const value of Object.values(def)) visit(value, from);
  };
  for (const doc of docs.values()) visit(doc.defs, doc.id);
  return members;
};

/** The JSON shape of a blob reference (https://atproto.com/specs/data-model#blob-type). */
const BLOB_SCHEMA = {
  type: "object",
  description:
    "A reference to a blob (an image, a video) uploaded with `uploadBlob`. Pass the `blob` that `uploadBlob` returns as is.",
  required: ["$type", "ref", "mimeType", "size"],
  properties: {
    $type: { type: "string", enum: ["blob"] },
    ref: { $ref: "#/components/schemas/CidLink" },
    mimeType: { type: "string" },
    size: { type: "integer" },
  },
};

/** `{ "$link": "<cid>" }` (https://atproto.com/specs/data-model#link-and-cid-formats). */
const CID_LINK_SCHEMA = {
  type: "object",
  description: "A CID link: `{ $link: <cid string> }`.",
  required: ["$link"],
  properties: { $link: { type: "string" } },
};

/** `{ "$bytes": "<base64>" }` (https://atproto.com/specs/data-model#bytes). */
const BYTES_SCHEMA = {
  type: "object",
  description: "Bytes, as `{ $bytes: <base64 string, no padding> }`.",
  required: ["$bytes"],
  properties: { $bytes: { type: "string" } },
};

/** Converts the Lexicon defs that one group's methods reach. */
class Converter {
  readonly schemas: Record<string, unknown> = {};
  private readonly named = new Map<string, string>();
  private readonly owners = new Map<string, string>();
  private readonly docs: ReadonlyMap<string, LexDoc>;
  private readonly unions: ReadonlySet<string>;
  private readonly group: string;

  constructor(docs: ReadonlyMap<string, LexDoc>, unions: ReadonlySet<string>, group: string) {
    this.docs = docs;
    this.unions = unions;
    this.group = group;
  }

  private def(id: DefId): LexDef {
    const def = this.docs.get(id.nsid)?.defs[id.name];
    if (def === undefined) throw new Error(`unresolved Lexicon reference ${typeValue(id)}`);
    return def;
  }

  /** A `$ref` to the named schema of a def, converting it on first use. */
  ref(id: DefId): unknown {
    const key = typeValue(id);
    let name = this.named.get(key);
    if (name === undefined) {
      name = schemaName(id, this.group);
      const owner = this.owners.get(name);
      if (owner !== undefined) throw new Error(`${key} and ${owner} both map to schema ${name}`);
      this.owners.set(name, key);
      this.named.set(key, name);
      const def = this.def(id);
      // Tokens and string defs are plain strings; inline them.
      if (def.type === "token") {
        this.schemas[name] = { type: "string", enum: [key], description: def.description };
      } else {
        this.schemas[name] = {}; // placeholder: a def can reach itself
        this.schemas[name] =
          def.type === "record"
            ? this.object(def.record, id.nsid, id, def.description)
            : def.type === "object"
              ? this.object(def, id.nsid, id, def.description)
              : this.schema(def, id.nsid);
      }
    }
    return { $ref: `#/components/schemas/${name}` };
  }

  /** A shared schema of this document (`Blob`, `CidLink`, `Bytes`). */
  private shared(name: string, schema: unknown): unknown {
    this.schemas[name] ??= schema;
    return { $ref: `#/components/schemas/${name}` };
  }

  /**
   * An object. A def that some union lists gets an optional `$type` member
   * holding its own `$type` value: a union member must carry it on the
   * wire, and the server sends it on every union member it returns.
   */
  object(def: LexDef, from: string, id?: DefId, description?: string): Record<string, unknown> {
    const properties: Record<string, unknown> = {};
    const nullable = new Set<string>(def.nullable ?? []);
    if (id !== undefined && this.unions.has(typeValue(id))) {
      properties.$type = { type: "string", enum: [typeValue(id)] };
    }
    for (const [key, prop] of Object.entries<LexDef>(def.properties ?? {})) {
      const schema = this.schema(prop, from) as Record<string, unknown>;
      properties[key] = nullable.has(key)
        ? "$ref" in schema
          ? { allOf: [schema], nullable: true }
          : { ...schema, nullable: true }
        : schema;
    }
    return {
      type: "object",
      ...(description ? { description } : {}),
      ...(def.required?.length ? { required: [...def.required] } : {}),
      properties,
    };
  }

  /** Any other Lexicon type, inside the document `from`. */
  schema(def: LexDef, from: string): unknown {
    const doc = (s: Record<string, unknown>) =>
      def.description ? { ...s, description: def.description } : s;
    switch (def.type) {
      case "boolean":
        return doc({ type: "boolean" });
      case "integer":
        return doc({ type: "integer" });
      case "string": {
        // `knownValues` is an open set: any other string is valid too.
        if (Array.isArray(def.enum)) return doc({ type: "string", enum: [...def.enum] });
        return doc({ type: "string" });
      }
      case "bytes":
        return this.shared("Bytes", BYTES_SCHEMA);
      case "cid-link":
        return this.shared("CidLink", CID_LINK_SCHEMA);
      case "blob":
        this.shared("CidLink", CID_LINK_SCHEMA);
        return this.shared("BlobRef", BLOB_SCHEMA);
      case "unknown":
        return doc({});
      case "array":
        return doc({ type: "array", items: this.schema(def.items, from) });
      case "object":
        return this.object(def, from, undefined, def.description);
      case "ref":
        return this.ref(resolveRef(def.ref, from));
      case "union": {
        // An open union (the default) may also hold a type this version of
        // the Lexicons does not know; the SDK passes union values through
        // as they are, so that one arrives as sent.
        return doc({ oneOf: (def.refs as string[]).map((r) => this.ref(resolveRef(r, from))) });
      }
      default:
        throw new Error(`${from}: no mapping for the Lexicon type ${def.type}`);
    }
  }
}

/** The OpenAPI document of one group. */
export const groupToOpenApi = (
  group: Group,
  docs: ReadonlyMap<string, LexDoc>,
  unions: ReadonlySet<string>,
): Record<string, unknown> => {
  const converter = new Converter(docs, unions, group.nsid);
  const paths: Record<string, unknown> = {};
  for (const method of group.methods) {
    const main = method.defs.main!;
    const parameters = Object.entries<LexDef>(main.parameters?.properties ?? {}).map(
      ([name, prop]) => ({
        name,
        in: "query",
        required: (main.parameters?.required ?? []).includes(name),
        ...(prop.description ? { description: prop.description } : {}),
        schema: converter.schema(prop, method.id),
      }),
    );
    // Every call may name the service the PDS forwards it to
    // (https://atproto.com/specs/xrpc#service-proxying).
    parameters.push({
      name: "atproto-proxy",
      in: "header",
      required: false,
      description:
        "The service the PDS forwards this call to, as `<did>#<service id>` (e.g. `did:web:api.bsky.chat#bsky_chat`). Overrides the `AtprotoProxy` layer and the service's default.",
      schema: { type: "string" },
    });

    const body = (part: LexDef | undefined) => {
      if (part === undefined) return undefined;
      if (part.encoding === "application/json") {
        const schema =
          part.schema === undefined
            ? { type: "object" }
            : part.schema.type === "object"
              ? converter.object(part.schema, method.id)
              : converter.schema(part.schema, method.id);
        return { "application/json": { schema } };
      }
      // Bytes of the given media type: a CAR file, a blob.
      return {
        [part.encoding]: {
          schema: { type: "string", format: "binary" },
        },
      };
    };

    const operation: Record<string, unknown> = {
      operationId: method.id.split(".").at(-1),
      ...(main.description ? { description: main.description } : {}),
      parameters,
      responses: {
        "200": {
          description: "OK",
          ...(main.output ? { content: body(main.output) } : {}),
        },
      },
      // The method's declared errors, for convert.ts to model: the XRPC
      // error name travels in the body, which OpenAPI can't describe.
      "x-xrpc-errors": (main.errors ?? []).map((e: { name: string; description?: string }) => ({
        name: e.name,
        ...(e.description ? { description: e.description } : {}),
      })),
      "x-xrpc-nsid": method.id,
    };
    if (main.type === "procedure" && main.input !== undefined) {
      if (main.input.encoding === "application/json") {
        operation.requestBody = { required: true, content: body(main.input) };
      } else {
        // Bytes. OpenAPI bodies of bytes don't convert; convert.ts models
        // the body and its `Content-Type` from this.
        operation["x-xrpc-input-encoding"] = main.input.encoding;
      }
    }
    paths[`/xrpc/${method.id}`] = { [main.type === "query" ? "get" : "post"]: operation };
  }
  return {
    openapi: "3.0.3",
    info: { title: group.nsid, version: "1.0" },
    paths,
    components: { schemas: converter.schemas },
  };
};
