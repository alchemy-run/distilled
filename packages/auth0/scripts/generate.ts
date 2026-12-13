#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the Auth0
 * Effect SDK.
 *
 * Input:  .generated-specs/auth0.json  (written by scripts/convert.ts)
 * Output: src/services/auth0.ts  +  src/services/index.ts, and the
 *         operations convert marks unstable in src/unstable-services/auth0.ts
 *
 * The smithy→SDK compiler and CLI pipeline live in
 * `@distilled.cloud/dev/codegen`; this script is Auth0's provider spec.
 * Auth0 keeps the wire's camelCase member names on the TS surface, so no
 * member renaming or wire dictionaries appear here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";

const NULLABLE_TRAIT = "com.distilled.openapi#nullable";
const ERROR_MATCHERS_TRAIT = "com.distilled.openapi#errorMatchers";
const RAW_RESPONSE_TRAIT = "com.distilled.openapi#rawResponse";
const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** Auth0's provider spec for the shared smithy→SDK compiler. */
const auth0Spec: SdkSpec = {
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

  // Sensitive strings (client secrets, API keys, tokens): the schema member
  // carries T.SensitiveValue; the REST protocol delivers Redacted values
  // and accepts string | Redacted on input.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  // A body-bound Blob is a binary multipart part (the users-import file):
  // core's multipart encoder sends a Blob or File as a file part.
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : m.target === "smithy.api#Blob"
        ? "string | File | Blob"
        : undefined,

  // Unions surface as TS type unions over an opaque schema — the REST
  // protocol passes union content through verbatim (wire names ARE the TS
  // names for Auth0), so no runtime case discrimination is needed.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  // Auth0 lists page by offset (`page`/`per_page`, 0-based, src/pagination.ts
  // `paginateOffset`) or by checkpoint (`from`/`take` in, `next` out, core's
  // `paginateCursor`). patches/pagination.patch.json stamps the trait; its
  // `mode` picks the profile.
  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "items",
    },
    page: {
      strategy: "paginateOffset",
      requires: () => ["inputToken", "items"],
      itemsFallback: "",
    },
  },
  paginationProfileFor: (trait) => (trait.mode === "cursor" ? "cursor" : "page"),

  operationDecl: {
    contextType: "Auth0OpContext",
    commonErrorType: "Auth0OpError",
    serviceErrors: "Auth0ServiceErrors",
    protocol: "Auth0Protocol",
    retry: "Retry.Retry",
  },

  sourceNote: ".generated-specs (specs/spec-mirror-auth0/specs/openapi.json)",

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
  description: "Generate the Auth0 Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  // patches/ holds OpenAPI-document patches consumed by scripts/convert.ts;
  // there is no smithy-model patch chain.
  patchesDir: false,
  unstableOutDir: "src/unstable-services",
  spec: () => auth0Spec,
});
