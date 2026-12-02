#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the n8n
 * Effect SDK.
 *
 * Input:  .generated-specs/n8n.json  (written by scripts/convert.ts)
 * Output: src/services/n8n.ts  +  src/services/index.ts
 *
 * The RFC-6902 patches in patches/*.json apply to the Smithy model via
 * finalizeConvert in scripts/convert.ts — never here. n8n keeps the wire's
 * camelCase member names on the TS surface, so no member renaming appears
 * here.
 */
import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** n8n's provider spec for the shared smithy→SDK compiler. */
const n8nSpec: SdkSpec = {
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

  // Sensitive strings (passwords, secrets, tokens): Redacted on the way out,
  // `string | Redacted` accepted on the way in.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : undefined,

  // Unions (workflow settings, filters, promotion changes) surface as TS type
  // unions over an opaque schema: the REST protocol passes union content
  // through verbatim (wire names ARE the TS names).
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  // `patches/pagination.json` stamps cursor pagination: the `nextCursor` in a
  // list's response goes back as the `cursor` query parameter until it is
  // null. Core's paginateCursor follows it.
  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "data",
    },
  },

  operationDecl: {
    contextType: "N8nOpContext",
    commonErrorType: "N8nOpError",
    serviceErrors: "N8nServiceErrors",
    protocol: "N8nProtocol",
    retry: "Retry.Retry",
  },

  sourceNote: ".generated-specs (specs/spec-mirror-n8n/specs/openapi.yml)",

  // `effect/Redacted` is only referenced when a member is sensitive.
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";`,
        )
      : code,
};

runGeneratorCli({
  description: "Generate the n8n Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  // Smithy patches apply in scripts/convert.ts (finalizeConvert).
  patchesDir: false,
  spec: () => n8nSpec,
});
