#!/usr/bin/env -S node --conditions=bun
/** generate — compile the Instabox Smithy models into src/services/. */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { streamsOutput } from "@distilled.cloud/dev/codegen/members";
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
  unionStyle: "untagged",
  streams: true,
  paginationProfiles: {
    cursor: { strategy: "paginateCursor", itemsFallback: "items" },
  },
  sourceNote: ".generated-specs (specs/spec-mirror-instabox/specs/openapi.json)",
  operationDecl: {
    contextType: "InstaboxOpContext",
    commonErrorType: "InstaboxOpError",
    serviceErrors: "InstaboxServiceErrors",
    protocol: "InstaboxProtocol",
    retry: "Retry.Retry",
    noAuth: { protocol: "InstaboxPublicProtocol", contextType: "InstaboxPublicOpContext" },
    extraConfig: ({ op }) => (streamsOutput(op.def.traits) ? ["framing: T.sse"] : []),
  },
};

runGeneratorCli({
  description: "Generate the Instabox Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  spec: () => spec,
});
