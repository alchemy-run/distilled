#!/usr/bin/env -S node --conditions=bun
/**
 * generate -- turn the Smithy JSON model in .generated-specs/money into the
 * X Money Effect SDK.
 *
 * Input:  .generated-specs/money/money.json  (written by scripts/money/convert.ts)
 * Output: src/money/services/money.ts  +  src/money/services/index.ts
 *
 * X Money is bearer-token REST JSON with keyset pagination (`starting_after`
 * takes the last item's `id`), stamped by patches/money/pagination.json.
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
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],

  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  paginationProfiles: {
    keyset: {
      strategy: "paginateKeyset",
      itemsFallback: "data",
      itemsMayBeAbsent: true,
    },
  },
  paginationProfileFor: (trait) => trait?.mode,

  sourceNote: ".generated-specs/money (specs/spec-mirror-x/specs/money/openapi.yaml)",

  operationDecl: {
    contextType: "XMoneyOpContext",
    commonErrorType: "XMoneyOpError",
    serviceErrors: "XMoneyServiceErrors",
    protocol: "XMoneyProtocol",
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

runGeneratorCli({
  description: "Generate the X Money Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/../..`,
  smithyDir: ".generated-specs/money",
  outDir: "src/money/services",
  patchesDir: false,
  spec: () => spec,
});
