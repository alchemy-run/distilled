#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the
 * X Effect SDK.
 *
 * Input:  .generated-specs/x.json  (written by scripts/convert.ts)
 * Output: src/services/x.ts  +  src/services/index.ts
 *
 * X API v2 is bearer-token REST JSON with cursor pagination (a list
 * answers `meta.next_token`) and newline-delimited JSON streams. The RFC-6902 patches in patches/*.json apply
 * to the Smithy model via finalizeConvert in scripts/convert.ts — never here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { streamsOutput } from "@distilled.cloud/dev/codegen/members";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

const spec: SdkSpec = {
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

  // Sensitive strings (bot tokens, stream keys): Redacted on
  // the way out, `string | Redacted` accepted on the way in.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : undefined,

  // A `oneOf` in the spec is a plain value alternative — the TS type is the
  // case union, the schema stays opaque.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  // `patches/pagination.json` stamps cursor pagination: the token in
  // `meta.next_token` goes back as `pagination_token` (or `next_token`)
  // until it is absent. Core's paginateCursor follows it.
  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "data",
      // A list with nothing in it answers `meta.result_count: 0` and no
      // `data` (https://docs.x.com/x-api/posts/timelines/integrate: "a
      // successful response with no data"; X's Python SDK quickstart checks
      // `if page.data` on a search page).
      itemsMayBeAbsent: true,
    },
  },

  // X's streaming endpoints (patched in `patches/streams.json`) write one
  // JSON object per line: they emit as API.makeStreaming with core/ndjson's
  // framing in their config, so only programs that call one bundle it.
  streams: true,

  sourceNote: ".generated-specs (specs/spec-mirror-x/specs/openapi.json)",

  operationDecl: {
    extraConfig: (ctx) => (streamsOutput(ctx.op.def.traits) ? ["framing: T.ndjson"] : []),
    contextType: "XOpContext",
    commonErrorType: "XOpError",
    serviceErrors: "XServiceErrors",
    protocol: "XProtocol",
    retry: "Retry.Retry",
  },

  // `effect/Redacted` is only referenced by modules with sensitive members —
  // import it exactly there.
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";`,
        )
      : code,
};

runGeneratorCli({
  description: "Generate the X Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  spec: () => spec,
});
