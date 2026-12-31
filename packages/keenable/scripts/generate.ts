#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the Keenable
 * Effect SDK.
 *
 * Input:  .generated-specs/keenable.json  (written by scripts/convert.ts)
 * Output: src/services/keenable.ts  +  src/services/index.ts
 *
 * Operations with an empty `smithy.api#auth` trait (the keyless `/public`
 * routes, and the pay-per-request ones through patches/x402.json) go through
 * `KeenablePublicProtocol`, which sends no key and needs no `Credentials`.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

const keenableSpec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  // Keenable's `code` is a string and is on the typed `body`.
  errors: { defaultFields: () => [`  message: S.String,`] },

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

  // `createMonitor` answers one monitor or a list, and both hold a webhook
  // secret, so each arm gets a schema.
  unionStyle: "untagged",

  paginationProfiles: {
    cursor: { strategy: "paginateCursor", itemsFallback: "" },
    keyset: { strategy: "paginateKeyset", itemsFallback: "" },
  },
  paginationProfileFor: (trait) => (trait.mode === "keyset" ? "keyset" : "cursor"),

  operationDecl: {
    contextType: "KeenableOpContext",
    commonErrorType: "KeenableOpError",
    serviceErrors: "KeenableServiceErrors",
    protocol: "KeenableProtocol",
    retry: "Retry.Retry",
    noAuth: { protocol: "KeenablePublicProtocol", contextType: "KeenablePublicOpContext" },
  },

  sourceNote: ".generated-specs (specs/spec-mirror-keenable/specs/openapi.json)",

  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,
};

runGeneratorCli({
  description: "Generate the Keenable Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  spec: () => keenableSpec,
});
