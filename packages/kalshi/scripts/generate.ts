#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON models in .generated-specs into the Kalshi
 * Effect SDK.
 *
 * Input:  .generated-specs/{trade,perps}.json  (written by scripts/convert.ts)
 * Output: src/services/{trade,perps,index}.ts, and
 *         src/unstable-services/ for the operations Kalshi has not launched
 *
 * Both modules call the one `KalshiProtocol` (src/protocol.ts): the two
 * documents share a host. Wire member names are kept verbatim
 * (`event_ticker`, `cursor`), the spelling Kalshi's docs use.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

const kalshiSpec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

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

  // Sensitive strings: Redacted both ways: decoded values arrive Redacted, and
  // a caller sends Redacted (the REST protocol unwraps).
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  // Unions surface as TS type unions over an opaque schema: the protocol
  // passes union content through verbatim.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  // `patches/<model>/pagination.json` stamps cursor pagination on every
  // list: the response's `cursor` goes back as the `cursor` query parameter
  // until it is empty. Each patch names its items list, so the fallback is
  // never read. Core's paginateCursor follows it.
  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "items",
    },
  },

  sourceNote: ".generated-specs (specs/spec-mirror-kalshi/specs/)",

  operationDecl: {
    contextType: "KalshiOpContext",
    commonErrorType: "KalshiOpError",
    serviceErrors: "KalshiServiceErrors",
    protocol: "KalshiProtocol",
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
  description: "Generate the Kalshi Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  unstableOutDir: "src/unstable-services",
  spec: () => kalshiSpec,
});
