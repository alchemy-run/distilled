/**
 * protocol-to-messages: Convex's sync protocol as a list of messages.
 *
 * Convex publishes no machine-readable description of its WebSocket protocol.
 * The mirror saves `src/browser/sync/protocol.ts` from its official client,
 * which types every message. This module reads those types with oxc-parser.
 * Where they are wrong, the fix is a patch in patches/syncMessages/.
 */

import type { MessageSpec, MessagesDocument } from "@distilled.cloud/dev/codegen/messages";
import { parseSync } from "oxc-parser";

type Node = any;
type Schema = Record<string, any>;

/** The types do not say which messages are calls, or what answers them. */
const MESSAGES: Record<
  string,
  Pick<MessageSpec, "kind" | "description"> & { readonly name?: string; readonly reply?: string }
> = {
  Authenticate: {
    kind: "notification",
    description:
      "Set the identity for this socket. Watch endVersion.identity advance in the transition stream. Renew a user JWT before it expires. Use None to sign out.",
  },
  ModifyQuerySet: {
    kind: "notification",
    description: "Add or remove subscriptions by numeric query ID. Read results from transitions.",
  },
  Mutation: {
    kind: "request",
    reply: "MutationResponse",
    description:
      "Run a mutation once. Check success before using result. Function errors arrive as data.",
  },
  Action: {
    kind: "request",
    reply: "ActionResponse",
    description:
      "Run an action once. Check success before using result. Function errors arrive as data.",
  },
  Event: {
    kind: "notification",
    name: "SendEvent",
    description: "Send a client event without waiting for a reply.",
  },
  Transition: {
    kind: "event",
    name: "Transitions",
    description:
      "Read query results, removals and identity changes in one continuous stream per session. Stopping and restarting the stream can lose queued updates.",
  },
};

/** Messages that src/sync.ts and src/sync-protocol.ts handle themselves. */
const SESSION = new Set(["Connect", "Ping", "TransitionChunk", "AuthError", "FatalError"]);

/** Members the session fills in and reads. */
const ENVELOPE = new Set(["type", "requestId", "baseVersion", "newVersion"]);

/** Types that protocol.ts imports. A `Long` travels as base64 (`longToU64`). */
const IMPORTED: Record<string, Schema> = {
  Long: { type: "string" },
  JSONValue: {},
  UserIdentityAttributes: { type: "object", additionalProperties: {} },
};

export const protocolToMessages = (source: string): MessagesDocument => {
  const parsed = parseSync("protocol.ts", source, { lang: "ts" });
  if (parsed.errors.length > 0) throw new Error(`protocol.ts: ${parsed.errors[0]!.message}`);
  const types = new Map<string, Node>();
  for (const statement of parsed.program.body as Node[]) {
    const declaration = statement.declaration ?? statement;
    if (declaration.type === "TSTypeAliasDeclaration")
      types.set(declaration.id.name, declaration.typeAnnotation);
  }
  const schemas: Record<string, Schema> = {};

  const fail = (node: Node, why: string): never => {
    throw new Error(`protocol.ts: ${why}: ${source.slice(node.start, node.end)}`);
  };
  const typeNamed = (name: string): Node => {
    const node = types.get(name);
    if (node === undefined) throw new Error(`protocol.ts: no type ${name}`);
    return node;
  };
  const armsOf = (node: Node): Node[] => (node.type === "TSUnionType" ? node.types : [node]);
  const literalOf = (object: Node, key: string): unknown =>
    object.members.find((m: Node) => m.key.name === key)?.typeAnnotation.typeAnnotation.literal
      ?.value;

  const objectOf = (node: Node, omit: ReadonlySet<string> = new Set()): Schema => {
    const properties: Record<string, Schema> = {};
    const required: string[] = [];
    for (const member of node.members) {
      if (member.type !== "TSPropertySignature" || member.key.type !== "Identifier")
        fail(member, "unsupported member");
      const name = member.key.name;
      if (omit.has(name)) continue;
      properties[name] = schemaOf(member.typeAnnotation.typeAnnotation);
      if (!member.optional) required.push(name);
    }
    return { type: "object", properties, required };
  };

  const component = (name: string, node: Node, omit?: ReadonlySet<string>): Schema => {
    schemas[name] ??= objectOf(node, omit);
    return { $ref: `#/schemas/${name}` };
  };

  const schemaOf = (node: Node): Schema => {
    switch (node.type) {
      case "TSStringKeyword":
        return { type: "string" };
      case "TSNumberKeyword":
        return { type: "number" };
      case "TSBooleanKeyword":
        return { type: "boolean" };
      case "TSAnyKeyword":
        return {};
      case "TSLiteralType":
        return { type: typeof node.literal.value, enum: [node.literal.value] };
      case "TSArrayType":
        return { type: "array", items: schemaOf(node.elementType) };
      case "TSParenthesizedType":
        return schemaOf(node.typeAnnotation);
      case "TSTypeLiteral":
        return objectOf(node);
      case "TSUnionType": {
        const arms = node.types.filter((t: Node) => t.type !== "TSUndefinedKeyword");
        const values = arms.filter((t: Node) => t.type !== "TSNullKeyword");
        const [first, ...rest] = values.map((arm: Node) =>
          // An object of a union gets its `type` as its name, such as `QueryUpdated`.
          arm.type === "TSTypeLiteral" && typeof literalOf(arm, "type") === "string"
            ? component(literalOf(arm, "type") as string, arm)
            : schemaOf(arm),
        );
        const schema = rest.length === 0 ? first : { oneOf: [first, ...rest] };
        return values.length === arms.length ? schema : { ...schema, nullable: true };
      }
      case "TSTypeReference": {
        const name = node.typeName.name;
        const imported = IMPORTED[name];
        if (imported !== undefined) return imported;
        const target = types.get(name);
        if (target === undefined) return fail(node, "unknown type");
        return target.type === "TSTypeLiteral" ? component(name, target) : schemaOf(target);
      }
      default:
        return fail(node, "unsupported type");
    }
  };

  /** A message's own members. One that is a union has a named object for each case. */
  const bodyOf = (alias: string): Schema => {
    const node = typeNamed(alias);
    if (node.type !== "TSUnionType") return objectOf(node, ENVELOPE);
    return {
      oneOf: node.types.map((arm: Node) => {
        if (arm.type === "TSTypeReference") {
          const name = arm.typeName.name;
          return component(name, typeNamed(name), ENVELOPE);
        }
        const tag = arm.members.find(
          (m: Node) =>
            !ENVELOPE.has(m.key.name) && m.typeAnnotation.typeAnnotation.type === "TSLiteralType",
        );
        if (tag === undefined) return fail(arm, "no literal to name this case after");
        return component(`${alias}${literalOf(arm, tag.key.name)}`, arm, ENVELOPE);
      }),
    };
  };

  /** Wire name to type name, for every message in a union such as `ClientMessage`. */
  const messagesIn = (union: string): Array<readonly [string, string]> =>
    armsOf(typeNamed(union)).map((arm) => {
      const alias = arm.typeName.name;
      let first = armsOf(typeNamed(alias))[0];
      if (first.type === "TSTypeReference") first = typeNamed(first.typeName.name);
      const type = literalOf(first, "type");
      return typeof type === "string" ? [type, alias] : fail(arm, "message without a type");
    });

  const wire = new Map([...messagesIn("ClientMessage"), ...messagesIn("WireServerMessage")]);
  const replies = new Set(Object.values(MESSAGES).map((m) => m.reply));
  for (const type of wire.keys()) {
    if (!(type in MESSAGES) && !replies.has(type) && !SESSION.has(type))
      throw new Error(`protocol.ts has a new message ${type}: add it to MESSAGES or SESSION`);
  }
  const aliasOf = (type: string): string =>
    wire.get(type) ?? fail({ start: 0, end: 0 }, `no message ${type}`);

  const messages = Object.entries(MESSAGES).map(
    ([type, { name = type, kind, description, reply }]): MessageSpec => ({
      name,
      kind,
      type,
      description,
      input: bodyOf(aliasOf(type)),
      ...(reply === undefined ? {} : { output: bodyOf(aliasOf(reply)) }),
    }),
  );
  return { schemas, messages };
};
