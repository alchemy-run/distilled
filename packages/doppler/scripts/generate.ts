#!/usr/bin/env -S node --conditions=bun
import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
/**
 * generate — turn the Smithy JSON model in .generated-specs into the Doppler
 * Effect SDK.
 *
 * Input:  .generated-specs/doppler.json  (written by scripts/convert.ts)
 * Output: src/services/doppler.ts  +  src/services/index.ts
 *
 * The smithy→SDK compiler and CLI pipeline live in
 * `@distilled.cloud/dev/codegen`; this script is Doppler's provider spec.
 * Doppler keeps the wire's snake_case member names on the TS surface, so no
 * member renaming or wire dictionaries appear here.
 */
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";

const NULLABLE_TRAIT = "com.distilled.openapi#nullable";
const ERROR_MATCHERS_TRAIT = "com.distilled.openapi#errorMatchers";
const RAW_RESPONSE_TRAIT = "com.distilled.openapi#rawResponse";
const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** Explicitly anonymous operations, recorded by the model's auth trait. */
const AUTH_TRAIT = "smithy.api#auth";

/** Doppler's provider spec for the shared smithy→SDK compiler. */
const dopplerSpec: SdkSpec = {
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

  // The core REST protocol unwraps redacted inputs and wraps sensitive
  // outputs. Preserve a sensitive member's actual wire type, including
  // structured integration configuration and credential lists.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  memberTsType: (m, tsRef) =>
    SENSITIVE_TRAIT in m.traits
      ? m.target === "smithy.api#Document"
        ? "unknown"
        : `${tsRef(m.target)} | Redacted.Redacted<${tsRef(m.target)}>${m.nullable ? " | null" : ""}`
      : undefined,

  // Unions surface as TS type unions over an opaque schema — the REST
  // protocol passes union content through verbatim (wire names ARE the TS
  // names for Doppler), so no runtime case discrimination is needed.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  // Doppler's numbered lists can omit continuation metadata. The shared
  // page-number strategy supports an explicit items-only termination rule.
  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "items",
    },
    page: {
      strategy: "paginatePageNumber",
      itemsFallback: "items",
      requires: (trait) =>
        trait.outputToken ? ["inputToken", "outputToken"] : ["inputToken", "items"],
    },
  },
  paginationProfileFor: (trait) => (trait.mode === "page" ? "page" : "cursor"),

  operationDecl: {
    contextType: "DopplerOpContext",
    commonErrorType: "DopplerOpError",
    serviceErrors: "DopplerServiceErrors",
    protocol: "DopplerProtocol",
    retry: "Retry.Retry",
    // An empty auth trait is explicit anonymous authentication. Public
    // operations never resolve or send an additional bearer token.
    overrides: (ctx) =>
      Array.isArray(ctx.op.def.traits?.[AUTH_TRAIT]) && ctx.op.def.traits[AUTH_TRAIT].length === 0
        ? {
            protocol: "DopplerPublicProtocol",
            contextType: "DopplerPublicOpContext",
          }
        : undefined,
  },

  sourceNote: ".generated-specs (specs/distilled-spec-doppler)",

  // Sensitive member types reference Redacted; pull the import in when used.
  postProcess: (source) => {
    const code = source.replace(
      `  DopplerProtocol,`,
      `  DopplerProtocol,\n  DopplerPublicProtocol,\n  type DopplerPublicOpContext,`,
    );
    return code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code;
  },
};

runGeneratorCli({
  description: "Generate the Doppler Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  // patches/ holds OpenAPI-document patches consumed by scripts/convert.ts;
  // there is no smithy-model patch chain.
  patchesDir: false,
  spec: () => dopplerSpec,
});
