#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the
 * Verified Inc Effect SDK.
 *
 * Input:  .generated-specs/verified-inc.json  (written by scripts/convert.ts)
 * Output: src/services/verified-inc.ts  +  src/services/index.ts
 *
 * One module for the whole API; every operation is on the package root. The
 * RFC-6902 patches in patches/ apply to the Smithy model via finalizeConvert
 * in scripts/convert.ts — never here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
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

  sourceNote: ".generated-specs (specs/spec-mirror-verified-inc)",

  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,

  operationDecl: {
    contextType: "VerifiedIncOpContext",
    commonErrorType: "VerifiedIncOpError",
    serviceErrors: "VerifiedIncServiceErrors",
    protocol: "VerifiedIncProtocol",
    retry: "Retry.Retry",
  },
};

runGeneratorCli({
  description: "Generate the Verified Inc Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  barrelExportName: (slug) => slug.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()),
  spec: () => spec,
});
