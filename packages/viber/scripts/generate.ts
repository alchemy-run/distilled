#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the
 * Viber Effect SDK.
 *
 * Input:  .generated-specs/viber.json  (written by scripts/convert.ts)
 * Output: src/services/viber.ts  +  src/services/index.ts
 *
 * Viber is one JSON POST per method, with the token in a header and no
 * pagination. The RFC-6902 patches in patches/*.json apply to the Smithy
 * model via finalizeConvert in scripts/convert.ts — never here.
 *
 * CALLBACKS. docs-to-openapi.ts models each callback Viber POSTs to the
 * webhook as `POST /callbacks/<event>`, whose request body is the callback:
 * chatapi.viber.com serves no such route, so {@link callbackTypes} removes
 * those operations and keeps each body as the `<Event>Callback` type (its
 * nested shapes renamed with it), tagged with {@link CALLBACK_TRAIT}. No
 * operation reaches them, so each tagged shape is rooted here and emitted
 * as a type, like packages/github's webhook payloads, and the module closes
 * with `CallbackEvents` (event → type) and `Callback` (any of them).
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";
const HTTP_TRAIT = "smithy.api#http";
const INPUT_TRAIT = "smithy.api#input";
const CALLBACK_TRAIT = "com.distilled.viber#callback";
const CALLBACK_PATH = "/callbacks/";

/** Event name → callback type name, filled by {@link callbackTypes}. */
const callbacks = new Map<string, string>();

/**
 * Turn every `POST /callbacks/<event>` operation into its body's type,
 * `<Event>Callback`, tagged {@link CALLBACK_TRAIT} with its event.
 */
const callbackTypes = (model: any): string => {
  const shapes: Record<string, any> = model.shapes;
  const renames = new Map<string, string>();
  const events = new Map<string, string>();
  for (const [id, shape] of Object.entries<any>(shapes)) {
    if (shape?.type !== "operation") continue;
    const uri: string | undefined = shape.traits?.[HTTP_TRAIT]?.uri;
    if (uri === undefined || !uri.startsWith(CALLBACK_PATH)) continue;
    const input: string = shape.input.target;
    // `…#SubscribedCallback` (the operation) → `…#SubscribedCallback` (the type).
    renames.set(input, id);
    events.set(id, uri.slice(CALLBACK_PATH.length));
    delete shapes[id];
    if (shape.output?.target && shape.output.target !== "smithy.api#Unit") {
      delete shapes[shape.output.target];
    }
  }
  let json = JSON.stringify(shapes);
  for (const [input, type] of renames) {
    // The body and every shape named after it (`…RequestUser` → `…User`).
    json = json.replace(new RegExp(`${input.replace(/[.#]/g, "\\$&")}(?=["A-Z])`, "g"), type);
  }
  const renamed: Record<string, any> = JSON.parse(json);
  for (const [type, event] of events) {
    const { [INPUT_TRAIT]: _input, ...traits } = renamed[type].traits ?? {};
    renamed[type].traits = { ...traits, [CALLBACK_TRAIT]: { event } };
    callbacks.set(event, type.slice(type.indexOf("#") + 1));
  }
  for (const shape of Object.values<any>(renamed)) {
    if (shape?.type === "service") {
      shape.operations = (shape.operations ?? []).filter(
        (op: { target: string }) => renamed[op.target] !== undefined,
      );
    }
  }
  model.shapes = renamed;
  return `${events.size} callback type(s)`;
};

/** `CallbackEvents` and `Callback`, after the generated types. */
const callbackMap = (): string => {
  const entries = [...callbacks.entries()].sort(([a], [b]) => a.localeCompare(b));
  if (entries.length === 0) return "";
  return [
    "",
    "/** Every callback Viber POSTs to the webhook, keyed by its `event`. */",
    "export interface CallbackEvents {",
    ...entries.map(([event, type]) => `  ${JSON.stringify(event)}: ${type};`),
    "}",
    "",
    "/** A callback event name (its `event` member). */",
    "export type CallbackEvent = keyof CallbackEvents;",
    "",
    "/** Any callback Viber POSTs to the webhook; narrow it on `event`. */",
    "export type Callback = CallbackEvents[CallbackEvent];",
    "",
  ].join("\n");
};

const spec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  prelude: JSON_PRELUDE,
  tsPrelude: TS_JSON_PRELUDE,

  extraBindings: [
    {
      // Sole member of a synthesized wrapper for bare array/scalar response
      // bodies — as a response's sole member, the response IS the payload.
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],

  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  extraRoots: (_operations, shapes) =>
    Object.entries<any>(shapes)
      .filter(([, shape]) => shape?.traits?.[CALLBACK_TRAIT] !== undefined)
      .map(([id]) => id),

  sourceNote: ".generated-specs (specs/spec-mirror-viber)",

  // Sensitive strings: the schema member carries T.SensitiveValue; the
  // protocol delivers Redacted values and accepts string | Redacted on input.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : undefined,
  // Sensitive member types reference Redacted; pull the import in when used.
  postProcess: (code) =>
    (code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code) + callbackMap(),

  operationDecl: {
    contextType: "ViberOpContext",
    commonErrorType: "ViberOpError",
    serviceErrors: "ViberServiceErrors",
    protocol: "ViberProtocol",
    retry: "Retry.Retry",
  },
};

runGeneratorCli({
  description: "Generate the Viber Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  transformModel: (model) => callbackTypes(model),
  spec: () => spec,
});
