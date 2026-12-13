#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON models in .generated-specs into the
 * Shotstack Effect SDK.
 *
 * Input:  .generated-specs/{edit,serve,ingest}.json  (written by scripts/convert.ts)
 * Output: src/services/{edit,serve,ingest}.ts  +  src/services/index.ts
 *
 * Each service has its own protocol (src/protocol.ts) routing to `/edit/{stage}`,
 * `/serve/{stage}`, or `/ingest/{stage}` on the Shotstack host.
 * The RFC-6902 patches in patches/<service>/*.json apply to the Smithy model
 * via finalizeConvert in scripts/convert.ts — never here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

const spec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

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

  // Sensitive strings (signed upload URLs, etc.): Redacted on the way out,
  // `string | Redacted` accepted on the way in.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : undefined,

  // A `oneOf`/`anyOf` in the spec is a plain value alternative — the TS type is
  // the case union, the schema stays opaque.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  sourceNote: ".generated-specs (specs/spec-mirror-shotstack/specs/openapi.json)",

  operationDecl: {
    contextType: "ShotstackOpContext",
    commonErrorType: "ShotstackOpError",
    serviceErrors: "ShotstackServiceErrors",
    protocol: "ShotstackEditProtocol",
    retry: "Retry.Retry",
  },

  // `effect/Redacted` is only referenced by modules with sensitive members —
  // import it exactly there.
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";`,
        )
      : code,
};

/** Each service's protocol, by its Smithy service shape. */
const PROTOCOLS: Record<string, string> = {
  "com.shotstack.edit#ShotstackEdit": "ShotstackEditProtocol",
  "com.shotstack.serve#ShotstackServe": "ShotstackServeProtocol",
  "com.shotstack.ingest#ShotstackIngest": "ShotstackIngestProtocol",
};

const specFor = (model: { shapes?: Record<string, { type?: string }> }): SdkSpec => {
  const service = Object.keys(model.shapes ?? {}).find((k) => model.shapes![k]?.type === "service");
  const protocol = service === undefined ? undefined : PROTOCOLS[service];
  if (protocol === undefined) throw new Error(`no protocol for the service ${service}`);
  return { ...spec, operationDecl: { ...spec.operationDecl!, protocol } };
};

runGeneratorCli({
  description: "Generate the Shotstack Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  spec: specFor,
});
