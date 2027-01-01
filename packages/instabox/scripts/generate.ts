#!/usr/bin/env -S node --conditions=bun
import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { streamsOutput } from "@distilled.cloud/dev/codegen/members";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";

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
    extraConfig: ({ op }) =>
      op.def.traits?.["com.instabox.sse#stopEvent"] === "end"
        ? ["framing: T.desktopWatchSse"]
        : streamsOutput(op.def.traits)
          ? ["framing: T.execSse"]
          : [],
  },
};

runGeneratorCli({
  description: "Generate the Instabox Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  spec: () => spec,
});
