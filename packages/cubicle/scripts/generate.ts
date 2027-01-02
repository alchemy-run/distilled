#!/usr/bin/env -S node --conditions=bun
/** generate — compile the Cubicle Smithy model into src/services/. */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const spec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,
  prelude: {
    ...JSON_PRELUDE,
    Blob: "S.Union([S.instanceOf(Blob), S.instanceOf(Uint8Array), S.instanceOf(ArrayBuffer)])",
  },
  tsPrelude: { ...TS_JSON_PRELUDE, Blob: "Blob | Uint8Array | ArrayBuffer" },
  extraBindings: [
    {
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],
  memberTraitPipes: { "smithy.api#sensitive": "T.SensitiveValue" },
  errors: {
    // Only some conflicts have a `reason`; the other declared fields are what their error matches on.
    field: (name) => `${name}: ${name === "reason" ? "S.optional(S.String)" : "S.String"},`,
  },
  unionStyle: "untagged",
  paginationProfiles: {
    cursor: { strategy: "paginateCursor", itemsFallback: "items" },
  },
  sourceNote: ".generated-specs (specs/spec-mirror-cubicle/specs/openapi.json)",
  operationDecl: {
    contextType: "CubicleOpContext",
    commonErrorType: "CubicleOpError",
    serviceErrors: "CubicleServiceErrors",
    protocol: "CubicleProtocol",
    retry: "Retry.Retry",
    noAuth: { protocol: "CubiclePublicProtocol", contextType: "CubiclePublicOpContext" },
  },
};

runGeneratorCli({
  description: "Generate the Cubicle Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  spec: () => spec,
});
