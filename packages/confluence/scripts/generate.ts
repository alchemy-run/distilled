#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the
 * Confluence Cloud Effect SDK.
 *
 * Input:  .generated-specs/confluence.json  (written by scripts/convert.ts)
 * Output: src/services/confluence.ts  +  src/services/index.ts, and the
 *         operations convert marks unstable in
 *         src/unstable-services/confluence.ts
 *
 * Confluence is REST JSON. Lists page by `cursor`: most return the next
 * cursor inside the `_links.next` URL, one returns it as `cursor`;
 * `patches/pagination.json` marks which, and src/pagination.ts walks them.
 * The RFC-6902 patches in patches/*.json apply to the Smithy model via
 * finalizeConvert in scripts/convert.ts — never here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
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

  // Sensitive strings: Redacted both ways: decoded values arrive Redacted,
  // and a caller sends Redacted.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  // A `oneOf` in the spec is a plain value alternative — the TS type is the
  // case union, the schema stays opaque.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  paginationProfiles: {
    next: {
      strategy: "paginateNextUrl",
      requires: () => ["inputToken", "outputToken", "items"],
      itemsFallback: "",
    },
    token: {
      strategy: "paginateToken",
      requires: () => ["inputToken", "outputToken", "items"],
      itemsFallback: "",
    },
  },
  // `patches/pagination.json` stamps `mode: "token"` on the one list that
  // returns a bare cursor and no mode on the `_links.next` lists.
  paginationProfileFor: (trait) => (trait.mode === "token" ? "token" : "next"),

  sourceNote: ".generated-specs (specs/spec-mirror-confluence/specs/openapi.json)",

  operationDecl: {
    contextType: "ConfluenceOpContext",
    commonErrorType: "ConfluenceOpError",
    serviceErrors: "ConfluenceServiceErrors",
    protocol: "ConfluenceProtocol",
    retry: "Retry.Retry",
    noAuth: { protocol: "ConfluencePublicProtocol", contextType: "ConfluencePublicOpContext" },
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
  description: "Generate the Confluence Cloud Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  unstableOutDir: "src/unstable-services",
  spec: () => spec,
});
