#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the Radar
 * Effect SDK.
 *
 * Input:  .generated-specs/radar.json  (written by scripts/convert.ts)
 * Output: src/services/radar.ts  +  src/services/index.ts
 *
 * One module for the whole REST API; every operation is on the package
 * root. List operations paginate (convert.ts stamps the trait):
 * `.pages(input)` / `.items(input)` pass the last item's `updatedAt` or
 * `createdAt` back as `updatedBefore` / `createdBefore` until a page comes
 * back short or empty. The RFC-6902 patches in patches/ apply to the Smithy
 * model via finalizeConvert in scripts/convert.ts — never here.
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
  paginationProfiles: {
    // convert.ts stamps `items` on every list operation.
    keyset: { strategy: "paginateKeyset", itemsFallback: "" },
  },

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

  sourceNote: ".generated-specs (specs/spec-mirror-radar)",

  // Sensitive strings: the schema member carries T.SensitiveValue; the
  // protocol wraps decoded values in Redacted and unwraps the Redacted
  // values a caller sends.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  // Sensitive member types reference Redacted; pull the import in when used.
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,

  operationDecl: {
    contextType: "RadarOpContext",
    commonErrorType: "RadarOpError",
    serviceErrors: "RadarServiceErrors",
    protocol: "RadarProtocol",
    retry: "Retry.Retry",
  },
};

runGeneratorCli({
  description: "Generate the Radar Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  spec: () => spec,
});
