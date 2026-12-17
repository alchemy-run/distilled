#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the OpenCode
 * Effect SDK.
 *
 * Input:  .generated-specs/opencode.json  (written by scripts/convert.ts)
 * Output: src/services/opencode.ts  +  src/services/index.ts
 *
 * The smithy→SDK compiler and CLI pipeline live in
 * `@distilled.cloud/dev/codegen`; this script is OpenCode's provider spec.
 * OpenCode keeps the wire's member names on the TS surface, so no member
 * renaming or wire dictionaries appear here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { streamsSseEvents } from "@distilled.cloud/dev/codegen/members";

const NULLABLE_TRAIT = "com.distilled.openapi#nullable";
const ERROR_MATCHERS_TRAIT = "com.distilled.openapi#errorMatchers";
const RAW_RESPONSE_TRAIT = "com.distilled.openapi#rawResponse";
const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** OpenCode's provider spec for the shared smithy→SDK compiler. */
const opencodeSpec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  extraBindings: [
    {
      // Sole member of a synthesized wrapper for bare array/scalar response
      // bodies; as the response's only member, the response IS the payload.
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],

  // Sensitive strings (passwords, tokens): the schema member carries
  // T.SensitiveValue; the protocol wraps decoded values in Redacted and unwraps
  // the Redacted values a caller sends.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  // Unions surface as TS type unions over an opaque schema — the REST
  // protocol passes union content through verbatim (wire names ARE the TS
  // names for OpenCode), so no runtime case discrimination is needed.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  // One pagination profile: cursor mode (inputToken `cursor`,
  // outputToken `pagination.cursor`), traversed by core's paginateCursor.
  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "items",
    },
  },

  // `GET /api/event` and the session log answer Server-Sent Events, read as
  // streaming operations (`serverStreaming` in scripts/convert.ts).
  streams: true,
  operationDecl: {
    extraConfig: (ctx) => (streamsSseEvents(ctx.op.def.traits) ? ["framing: T.sseEvents"] : []),
    contextType: "OpencodeOpContext",
    commonErrorType: "OpencodeOpError",
    serviceErrors: "OpencodeServiceErrors",
    protocol: "OpencodeProtocol",
    retry: "Retry.Retry",
  },

  sourceNote: ".generated-specs (specs/distilled-spec-opencode)",

  // Sensitive member types reference Redacted; pull the import in when used.
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,
};

runGeneratorCli({
  description: "Generate the OpenCode Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  // patches/ holds OpenAPI-document patches consumed by scripts/convert.ts;
  // there is no smithy-model patch chain.
  patchesDir: false,
  unstableOutDir: "src/unstable-services",
  spec: () => opencodeSpec,
});
