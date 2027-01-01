#!/usr/bin/env -S node --conditions=bun
/**
 * generate -- turn the Smithy JSON models in .generated-specs into the
 * Seqera Platform Effect SDK.
 *
 * Input:  .generated-specs/<tag>.json  (written by scripts/convert.ts)
 * Output: src/services/<tag>.ts  +  src/services/index.ts
 *
 * One module per tag of the spec (`workflows`, `compute_envs`). Wire names are
 * the TS surface. The RFC-6902 patches in patches/<tag>/ apply to the Smithy
 * models via finalizeConvert in scripts/convert.ts -- never here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** `compute_envs` → `computeEnvs` (the barrel's export name). */
const camel = (slug: string): string =>
  slug
    .split("_")
    .filter(Boolean)
    .map((s, i) => (i === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1)))
    .join("");

const spec: SdkSpec = {
  paginationProfiles: {
    // convert.ts stamps both kinds; `paginateOffset` is src/pagination.ts.
    offset: {
      strategy: "paginateOffset",
      requires: () => ["inputToken", "items"],
      itemsFallback: "",
    },
    // `nextPageToken`: core's token strategy.
    token: { itemsFallback: "" },
  },
  paginationProfileFor: (trait) => (trait.inputToken === "offset" ? "offset" : "token"),

  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,
  // Seqera answers an unset optional field with `null` (`Label.value`,
  // `ForgeConfig.vpcId`, most of `Task`), and the spec marks few of them
  // `nullable`. Response-side only.
  optionalsNullable: true,

  // File parameters (`format: binary`: avatars, dataset uploads) take
  // the byte forms the REST protocol's multipart encoder appends as files.
  prelude: {
    ...JSON_PRELUDE,
    Blob: "S.Union([S.instanceOf(Blob), S.instanceOf(Uint8Array), S.instanceOf(ArrayBuffer)])",
  },
  tsPrelude: {
    ...TS_JSON_PRELUDE,
    Blob: "Blob | Uint8Array | ArrayBuffer",
  },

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

  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  sourceNote: ".generated-specs (specs/spec-mirror-seqera)",

  // Sensitive strings (passwords, keys, tokens): the schema member carries
  // T.SensitiveValue; the protocol wraps decoded values in Redacted and unwraps
  // the Redacted values a caller sends.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  // Sensitive member types reference Redacted; pull the import in when used.
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,

  operationDecl: {
    contextType: "SeqeraOpContext",
    commonErrorType: "SeqeraOpError",
    serviceErrors: "SeqeraServiceErrors",
    protocol: "SeqeraProtocol",
    retry: "Retry.Retry",
  },
};

runGeneratorCli({
  description: "Generate the Seqera Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  barrelExportName: camel,
  spec: () => spec,
});
