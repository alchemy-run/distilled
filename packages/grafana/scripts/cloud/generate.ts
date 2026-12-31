#!/usr/bin/env -S node --conditions=bun
/**
 * generate -- turn the Smithy JSON model in .generated-specs into the
 * Grafana Cloud Effect SDK.
 *
 * Input:  .generated-specs/cloud/cloud.json  (written by scripts/convert.ts)
 * Output: src/cloud/services/cloud.ts  +  src/cloud/services/index.ts
 *
 * The RFC-6902 patches in patches/cloud/*.json apply to the Smithy model via
 * finalizeConvert in scripts/cloud/convert.ts -- never here.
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

const grafanaCloudSpec: SdkSpec = {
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

  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  // pagination.patch.json: `listStacks`/`listInstances` page by number,
  // `listAccessPolicies`/`listTokens` by cursor.
  paginationProfileFor: (trait) => (trait.mode === "page" ? "page" : "cursor"),
  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "items",
    },
    page: {
      strategy: "paginatePageNumber",
      itemsFallback: "items",
    },
  },

  sourceNote: ".generated-specs/cloud (specs/spec-mirror-grafana-cloud/specs/openapi.json)",

  operationDecl: {
    contextType: "GrafanaCloudOpContext",
    commonErrorType: "GrafanaCloudOpError",
    serviceErrors: "GrafanaCloudServiceErrors",
    protocol: "GrafanaCloudProtocol",
    noAuth: { protocol: "GrafanaCloudPublicProtocol", contextType: "GrafanaCloudPublicOpContext" },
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
  description: "Generate the Grafana Cloud Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/../..`,
  smithyDir: ".generated-specs/cloud",
  outDir: "src/cloud/services",
  patchesDir: false,
  spec: () => grafanaCloudSpec,
});
