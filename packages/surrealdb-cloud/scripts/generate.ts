#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the
 * SurrealDB Cloud Effect SDK.
 *
 * Input:  .generated-specs/cloud.json  (written by scripts/convert.ts)
 * Output: src/services/cloud.ts  +  src/services/index.ts
 *
 * The smithy→SDK compiler and CLI pipeline live in
 * `@distilled.cloud/dev/codegen`; this script is SurrealDB Cloud's provider
 * spec. Member names stay as the wire sends them (snake_case, and `orgID` /
 * `clusterID` in paths), so there is no member renaming.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** SurrealDB Cloud's provider spec for the shared smithy→SDK compiler. */
const surrealdbCloudSpec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  // The API's error codes are strings, and some errors have none, so a class
  // for a status declares its message only; the code is on the typed `body`.
  errors: { defaultFields: () => [`  message: S.String,`] },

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

  // Minted database tokens, session and refresh tokens, and the model
  // providers' keys: Redacted both ways.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  // The Agent Memory backends are unions, and the arm for an HTTP service
  // holds a key, so each arm gets a schema.
  unionStyle: "untagged",

  // `listProducts` and `listClusters` page by number (patches/pagination.json).
  paginationProfiles: {
    page: {
      strategy: "paginatePageNumber",
      requires: () => ["inputToken", "items"],
      itemsFallback: "items",
    },
  },

  operationDecl: {
    contextType: "SurrealdbCloudOpContext",
    commonErrorType: "SurrealdbCloudOpError",
    serviceErrors: "SurrealdbCloudServiceErrors",
    protocol: "SurrealdbCloudProtocol",
    retry: "Retry.Retry",
  },

  sourceNote: ".generated-specs (specs/spec-mirror-surrealdb-cloud/specs/public.yaml)",

  // Sensitive member types reference Redacted; pull the import in when used.
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,
};

runGeneratorCli({
  description: "Generate the SurrealDB Cloud Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  // Patches are Smithy ops applied by finalizeConvert in scripts/convert.ts;
  // generate only compiles the patched model.
  patchesDir: false,
  spec: () => surrealdbCloudSpec,
});
