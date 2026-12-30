#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the
 * OpenRouter Effect SDK.
 *
 * Input:  .generated-specs/openrouter.json  (written by scripts/convert.ts)
 * Output: src/services/openrouter.ts
 *         src/unstable-services/openrouter.ts  the alpha operations
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { streamsOutput } from "@distilled.cloud/dev/codegen/members";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

const spec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  prelude: {
    ...JSON_PRELUDE,
    Blob: "S.Union([S.instanceOf(Blob), S.instanceOf(Uint8Array), S.instanceOf(ArrayBuffer)])",
  },
  tsPrelude: {
    ...TS_JSON_PRELUDE,
    Blob: "Blob | Uint8Array | ArrayBuffer",
  },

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

  unionStyle: "untagged",

  paginationProfiles: {
    offset: {
      strategy: "paginateOffset",
      requires: () => ["inputToken", "items"],
      itemsFallback: "data",
    },
    relay: { strategy: "paginateRelay", itemsFallback: "data" },
    cursor: { strategy: "paginateCursor", itemsFallback: "data" },
  },
  paginationProfileFor: (trait) => trait.mode ?? "offset",

  sourceNote: ".generated-specs (specs/spec-mirror-openrouter/specs/openapi.json)",

  streams: true,
  operationDecl: {
    extraConfig: ({ op }) => (streamsOutput(op.def.traits) ? ["framing: T.sse"] : []),
    noAuth: { protocol: "OpenRouterPublicProtocol", contextType: "OpenRouterPublicOpContext" },
    contextType: "OpenRouterOpContext",
    commonErrorType: "OpenRouterOpError",
    serviceErrors: "OpenRouterServiceErrors",
    protocol: "OpenRouterProtocol",
    retry: "Retry.Retry",
  },

  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,
};

runGeneratorCli({
  description: "Generate the OpenRouter Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  unstableOutDir: "src/unstable-services",
  spec: () => spec,
});
