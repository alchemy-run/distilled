#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the
 * LinkedIn Effect SDK.
 *
 * Input:  .generated-specs/linkedin.json  (written by scripts/convert.ts)
 * Output: src/services/linkedin.ts  +  src/services/index.ts
 *
 * The SDK keeps the wire's member names on the TS surface (camelCase, as
 * Rest.li sends them; the OAuth form's `grant_type`), so there is no member
 * renaming. An operation whose model carries `com.linkedin#restliMethod`
 * stamps `T.RestliMethod(...)` on its input, and the protocol sends it as
 * `X-RestLi-Method`.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";
const RESTLI_METHOD_TRAIT = "com.linkedin#restliMethod";

const spec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  prelude: JSON_PRELUDE,
  tsPrelude: TS_JSON_PRELUDE,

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

  // Sensitive strings: Redacted on the way out, `string | Redacted`
  // accepted on the way in (the REST protocol unwraps).
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : undefined,

  // The request line, and the Rest.li method where it is not the plain one.
  structPipes: ({ httpTrait, opTraits }) => [
    ...(httpTrait ? [`T.Http(${JSON.stringify(httpTrait)})`] : []),
    ...(typeof opTraits?.[RESTLI_METHOD_TRAIT] === "string"
      ? [`T.RestliMethod(${JSON.stringify(opTraits[RESTLI_METHOD_TRAIT])})`]
      : []),
  ],

  // Unions surface as TS type unions over an opaque schema — wire names ARE
  // the TS names, so no runtime case discrimination is needed.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  operationDecl: {
    contextType: "LinkedInOpContext",
    commonErrorType: "LinkedInOpError",
    serviceErrors: "LinkedInServiceErrors",
    protocol: "LinkedInProtocol",
    retry: "Retry.Retry",
  },

  sourceNote: ".generated-specs (specs/spec-mirror-linkedin/specs)",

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
  description: "Generate the LinkedIn Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  // Smithy-model patches are applied in convert (finalizeConvert).
  patchesDir: false,
  barrelExportName: () => "linkedin",
  spec: () => spec,
});
