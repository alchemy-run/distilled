/**
 * Two-way connections: the generator half of core's `duplex`.
 *
 * A message is an operation of the Smithy model like any other, so a patch
 * changes its members, adds an error or adds a message with the same RFC-6902
 * ops. It carries {@link MESSAGE_TRAIT} in place of `smithy.api#http`:
 *
 *   kind     `request`       we ask, the peer answers
 *            `notification`  we send, no answer
 *            `event`         the peer sends, no answer
 *            `ask`           the peer asks, we answer
 *   type     the message's name on the wire
 *   timeout  how long a request waits, when it is not the protocol's default
 *
 * {@link convertMessagesToSmithy} makes the model from a message list with
 * JSON Schemas, through the OpenAPI converter, so names, nullability, unions
 * and secrets follow the same rules. {@link messageEmission} emits it.
 */

import { errorUnionAlias, operationConst } from "./emit.ts";
import type { OperationEmit, SdkSpec } from "./generator.ts";
import { MESSAGE_TRAIT } from "./message-trait.ts";
import {
  convertOpenApiToSmithy,
  RAW_RESPONSE_TRAIT,
  type OpenApiConvertOptions,
} from "./openapi.ts";

export { MESSAGE_TRAIT };

export type MessageKind = "request" | "notification" | "event" | "ask";

export interface MessageTrait {
  readonly kind: MessageKind;
  readonly type: string;
  readonly timeout?: string;
}

//#region Convert

export interface MessageSpec {
  /** PascalCase operation name. */
  readonly name: string;
  readonly kind: MessageKind;
  readonly type: string;
  readonly timeout?: string;
  readonly description?: string;
  /** JSON Schema of what the message carries, `$ref`s into `schemas` allowed. */
  readonly input?: unknown;
  /** JSON Schema of the reply to a `request` or `ask`. */
  readonly output?: unknown;
}

/** A connection's messages, as `manual-specs/<name>.messages.json` lists them. */
export interface MessagesDocument {
  readonly schemas?: Readonly<Record<string, unknown>>;
  readonly messages: ReadonlyArray<MessageSpec>;
}

const refsToComponents = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(refsToComponents);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, member]) => [
      key,
      key === "$ref" && typeof member === "string"
        ? member.replace(/^#\/(?:schemas|definitions|\$defs)\//, "#/components/schemas/")
        : refsToComponents(member),
    ]),
  );
};

export const convertMessagesToSmithy = (
  document: MessagesDocument,
  options: Pick<OpenApiConvertOptions, "namespace" | "serviceName"> &
    Partial<OpenApiConvertOptions>,
): any => {
  const json = (schema: unknown) => ({ "application/json": { schema: refsToComponents(schema) } });
  const names = new Set<string>();
  const paths: Record<string, unknown> = {};
  for (const message of document.messages) {
    if (names.has(message.name)) throw new Error(`two messages are named ${message.name}`);
    names.add(message.name);
    paths[`/${message.name}`] = {
      post: {
        operationId: message.name,
        ...(message.description === undefined ? {} : { description: message.description }),
        ...(message.input === undefined
          ? {}
          : { requestBody: { required: true, content: json(message.input) } }),
        responses: {
          "200":
            message.output === undefined
              ? { description: "no reply" }
              : { description: "the reply", content: json(message.output) },
        },
      },
    };
  }
  const model = convertOpenApiToSmithy(
    {
      openapi: "3.1.0",
      info: { title: options.serviceName, version: "1" },
      components: { schemas: refsToComponents(document.schemas ?? {}) },
      paths,
    },
    {
      binaryTypes: true,
      unionInputs: true,
      ...options,
      operationNaming: "as-is",
      statusToErrorClass: {},
    } as OpenApiConvertOptions,
  );
  for (const message of document.messages) {
    const id = `${options.namespace}#${message.name}`;
    const operation = model.shapes[id] as any;
    if (operation?.type !== "operation") {
      throw new Error(`${id}: the message's name is also a schema's; rename one`);
    }
    const { "smithy.api#http": _http, ...traits } = operation.traits ?? {};
    // The converter wraps a union or a scalar in a structure, for an HTTP body.
    for (const [side, trait] of [
      ["input", "smithy.api#httpPayload"],
      ["output", RAW_RESPONSE_TRAIT],
    ] as const) {
      const members = Object.values(
        (model.shapes[operation[side]?.target] as any)?.members ?? {},
      ) as any[];
      if (members.length === 1 && members[0].traits?.[trait] !== undefined) {
        operation[side] = { target: members[0].target };
      }
    }
    operation.traits = {
      ...traits,
      [MESSAGE_TRAIT]: {
        kind: message.kind,
        type: message.type,
        ...(message.timeout === undefined ? {} : { timeout: message.timeout }),
      },
    };
  }
  return model;
};

//#endregion

//#region Emit

export interface MessageEmissionOptions {
  /** The `Duplex.Protocol` const `from` exports. */
  readonly protocol: string;
  /** The connection's service class `from` exports. */
  readonly connection: string;
  /** What every operation fails with besides its own errors: a type `from` exports. */
  readonly commonErrorType: string;
  /** Narrower types for an event stream, which `from` exports. @default `commonErrorType` for both */
  readonly eventErrorTypes?: {
    /** An event that does not match its schema. */
    readonly invalid: string;
    /** What ends the stream. */
    readonly connection: string;
  };
  /** The hand-written module with the types above, relative to `src/services/`. */
  readonly from: string;
  readonly sourceNote?: string;
}

const messageOf = (ctx: OperationEmit): MessageTrait => {
  const message = ctx.op.def.traits?.[MESSAGE_TRAIT] as MessageTrait | undefined;
  if (message === undefined) throw new Error(`${ctx.op.id}: has no ${MESSAGE_TRAIT}`);
  return message;
};

/** The `SdkSpec` hooks for a model of messages. Make one for each model. */
export const messageEmission = (
  o: MessageEmissionOptions,
): Pick<Required<SdkSpec>, "operation" | "header" | "footer" | "postProcess"> => {
  const { invalid, connection } = o.eventErrorTypes ?? {
    invalid: o.commonErrorType,
    connection: o.commonErrorType,
  };
  const events: string[] = [];
  const asks: Array<{ readonly entry: string; readonly handler: string }> = [];

  const operation = (ctx: OperationEmit): string => {
    const message = messageOf(ctx);
    const type = JSON.stringify(message.type);
    const doc = ctx.doc ? `/** ${ctx.doc} */\n` : "";
    const common = `protocol: ${o.protocol}, type: ${type}, input: ${ctx.inputName}`;
    const make = (factory: string, typeAnnotation: string, config: string) =>
      doc + operationConst({ exportName: ctx.exportName, typeAnnotation, factory, config });
    const optional = ctx.inputOptional ? "?" : "";

    switch (message.kind) {
      case "request": {
        const timeout =
          message.timeout === undefined ? "" : `, timeout: ${JSON.stringify(message.timeout)}`;
        return `${errorUnionAlias(ctx.opName, ctx.errorNames, o.commonErrorType)}\n${make(
          "Duplex.request",
          `(input${optional}: ${ctx.inputName}) => Effect.Effect<${ctx.outputTsType}, ${ctx.opName}Error, ${o.connection}>`,
          `{ ${common}, output: ${ctx.outputSchema}, errors: [${ctx.errorNames.join(", ")}]${timeout} }`,
        )}`;
      }
      case "notification":
        return make(
          "Duplex.notify",
          `(input${optional}: ${ctx.inputName}) => Effect.Effect<void, ${o.commonErrorType}, ${o.connection}>`,
          `{ ${common} }`,
        );
      case "event":
        events.push(`{ type: ${type}, input: ${ctx.inputName} }`);
        return make(
          "Duplex.events",
          `() => Stream.Stream<Result.Result<${ctx.inputName}, ${invalid}>, ${connection}, ${o.connection}>`,
          `{ ${common} }`,
        );
      case "ask": {
        const key = `on${ctx.opName}`;
        const answers = Object.keys(ctx.outputMembers ?? {}).length > 0;
        asks.push({
          entry: `{ key: ${JSON.stringify(key)}, type: ${type}, input: ${ctx.inputName}${
            answers ? `, output: ${ctx.outputSchema}` : ""
          } }`,
          handler: `  ${doc}  readonly ${key}?: (input: ${ctx.inputName}) => Effect.Effect<${
            answers ? ctx.outputTsType : "void"
          }, Duplex.AskRefused, R>;`,
        });
        return "";
      }
    }
  };

  const header = (): string =>
    [
      `// AUTO-GENERATED by scripts/generate.ts${o.sourceNote ? ` from ${o.sourceNote}` : ""}. Do not edit.`,
      `import * as Duplex from "@distilled.cloud/core/duplex";`,
      `import * as S from "@distilled.cloud/core/schema-lite";`,
      `import type * as Effect from "effect/Effect";`,
      `import type * as Result from "effect/Result";`,
      `import type * as Stream from "effect/Stream";`,
      `import * as T from "../traits.ts";`,
      `import { ${[o.protocol, ...[...new Set([o.commonErrorType, invalid, connection, o.connection])].map((name) => `type ${name}`)].join(", ")} } from ${JSON.stringify(o.from)};`,
      "",
      `export type { ${o.commonErrorType}, ${o.connection} };`,
      "",
      "",
    ].join("\n");

  const footer = (): string[] => [
    ...(events.length === 0
      ? []
      : [
          `/** Every message the peer sends unasked. */`,
          `export const EVENTS: () => ReadonlyArray<Duplex.Event> = Duplex.messages(() => [${events.join(", ")}]);\n`,
        ]),
    ...(asks.length === 0
      ? []
      : [
          `/** Every question the peer asks. */`,
          `export const ASKS: () => ReadonlyArray<Duplex.Ask> = Duplex.messages(() => [${asks.map((a) => a.entry).join(", ")}]);\n`,
          `/** Your answers to what the peer asks. */`,
          `export interface Handlers<R = never> {\n${asks.map((a) => a.handler).join("\n")}\n}\n`,
        ]),
  ];

  /** Drop the header's imports that this module has no use for. */
  const postProcess = (code: string): string =>
    ["T", "Effect", "Result", "Stream"].reduce((text, name) => {
      const line = new RegExp(`^import (?:type )?\\* as ${name} from [^\\n]*\\n`, "m");
      return new RegExp(`\\b${name}\\.`).test(text.replace(line, ""))
        ? text
        : text.replace(line, "");
    }, code);

  return { operation, header, footer, postProcess };
};

//#endregion
