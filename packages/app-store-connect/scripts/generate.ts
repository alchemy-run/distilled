#!/usr/bin/env -S node --conditions=bun
/**
 * generate: Smithy models -> the Effect SDK.
 *
 * Input:  the models scripts/convert.ts makes, in memory
 * Output: src/services/<resource>.ts and src/services/index.ts
 *
 * The compiler is `@distilled.cloud/dev`; this file only says how App Store
 * Connect maps onto it.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";

const spec: SdkSpec = {
  nullableTrait: "com.distilled.openapi#nullable",
  // Apple sends an attribute without a value as an explicit null, and the
  // document only says `nullable` in requests.
  optionalsNullable: true,
  errorMatchersTrait: "com.distilled.openapi#errorMatchers",

  extraBindings: [
    {
      trait: "com.distilled.openapi#rawResponse",
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],

  memberTraitPipes: {
    "smithy.api#sensitive": "T.SensitiveValue",
  },

  // `included` holds resources of several types, which `type` tells apart.
  // Their schemas are part of the union, so a secret in one is `Redacted`.
  unionStyle: "untagged",

  paginationProfiles: {
    cursor: {
      strategy: "paginateNextLink",
      requires: () => ["inputToken", "outputToken"],
      itemsFallback: "data",
    },
  },

  operationDecl: {
    contextType: "AppStoreConnectOpContext",
    commonErrorType: "AppStoreConnectOpError",
    commonErrorClasses: [],
    serviceErrors: "AppStoreConnectServiceErrors",
    protocol: "AppStoreConnectProtocol",
    retry: "Retry.Retry",
  },

  sourceNote: "specs/spec-mirror-app-store-connect/specs/openapi.json",

  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,
};

runGeneratorCli({
  description: "Generate the App Store Connect Effect SDK",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  spec: () => spec,
});
