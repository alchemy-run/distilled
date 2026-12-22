#!/usr/bin/env -S node --conditions=bun
/**
 * generate — the push Smithy model in .generated-specs → src/services/push.ts
 * (ExpoPushProtocol). The EAS Query SDK (src/graphql.ts) comes from
 * scripts/generate-graphql.ts, which runs first.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import * as Effect from "effect/Effect";
import { generateGraphQL } from "./generate-graphql.ts";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

const expoPushSpec: SdkSpec = {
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
    `export const ${name} = S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  errors: {
    defaultFields: () => [`  message: S.String,`],
  },

  operationDecl: {
    contextType: "ExpoPushOpContext",
    commonErrorType: "ExpoPushOpError",
    serviceErrors: "ExpoPushServiceErrors",
    protocol: "ExpoPushProtocol",
    retry: "Retry.Retry",
  },

  sourceNote: ".generated-specs (specs/spec-mirror-expo-eas/specs/push)",

  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport type * as Redacted from "effect/Redacted";\n`,
        )
      : code,
};

runGeneratorCli({
  description: "Generate the Expo Effect SDK: the EAS Query SDK and the push service",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  prepare: () => Effect.promise(generateGraphQL),
  spec: () => expoPushSpec,
});
