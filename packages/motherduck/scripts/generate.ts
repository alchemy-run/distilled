#!/usr/bin/env -S node --conditions=bun
/**
 * generate -- turn the Smithy JSON model in .generated-specs into the
 * MotherDuck Effect SDK.
 *
 * Input:  .generated-specs/motherduck.json  (written by scripts/convert.ts)
 * Output: src/services/motherduck.ts  +  src/services/index.ts
 *
 * The RFC-6902 patches in patches/*.json apply to the Smithy model via
 * finalizeConvert in scripts/convert.ts -- never here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

const motherDuckSpec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,
  prelude: {
    ...JSON_PRELUDE,
  },
  tsPrelude: {
    ...TS_JSON_PRELUDE,
  },

  extraBindings: [
    {
      // Sole member of a synthesized wrapper for bare array/scalar response
      // bodies -- as a response's sole member, the response IS the payload.
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],

  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : undefined,

  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  // pagination.patch.json: `listUsers` follows `next_page_token`.
  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "users",
    },
  },

  sourceNote: ".generated-specs (specs/spec-mirror-motherduck/specs/openapi.json)",

  operationDecl: {
    contextType: "MotherDuckOpContext",
    commonErrorType: "MotherDuckOpError",
    serviceErrors: "MotherDuckServiceErrors",
    protocol: "MotherDuckProtocol",
    retry: "Retry.Retry",
  },

  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";`,
        )
      : code,
};

const MCP_NAMESPACE = "com.motherduck.mcp";

/** The namespace of a model, read from its first shape id. */
const namespaceOf = (model: { readonly shapes?: Record<string, unknown> }): string =>
  (Object.keys(model.shapes ?? {})[0] ?? "").split("#")[0] ?? "";

const mcpSpec: SdkSpec = {
  ...motherDuckSpec,
  sourceNote: ".generated-specs (specs/spec-mirror-motherduck/specs/mcp-tools.json, mcp-docs.md)",
  operationDecl: {
    contextType: "McpOpContext",
    commonErrorType: "McpOpError",
    serviceErrors: "MotherDuckServiceErrors",
    protocol: "McpProtocol",
    retry: "Retry.Retry",
  },
};

runGeneratorCli({
  description: "Generate the MotherDuck Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  barrelExportName: (slug) => slug.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()),
  spec: (model) => (namespaceOf(model) === MCP_NAMESPACE ? mcpSpec : motherDuckSpec),
});
