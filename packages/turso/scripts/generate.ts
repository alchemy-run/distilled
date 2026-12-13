#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into an Effect SDK.
 *
 * Input:  .generated-specs/turso.json  (written by scripts/convert.ts)
 * Output: src/services/turso.ts  +  src/services/index.ts
 *
 * The smithy→SDK compiler and CLI pipeline live in
 * `@distilled.cloud/dev/codegen`; this script is Turso's provider spec: the
 * openapi-converter trait vocabulary (nullable / raw-response / sensitive /
 * error matchers) and the protocol/retry names. Turso is plain bearer-REST —
 * no envelope, no pagination profiles (the API exposes raw `page`/`page_size`
 * fields on its one pageable endpoint; v0 emitted no paginated ops either).
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** Turso's provider spec for the shared smithy→SDK compiler. */
const spec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  extraBindings: [
    {
      // Sole output member carrying a bare (array/scalar) response body; as
      // a response's sole member, the response IS the payload.
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],

  memberTraitPipes: {
    // Sensitive strings: Redacted-wrapped on decode by the REST protocol.
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  // ...so their TS type is the Redacted the protocol actually delivers.
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : undefined,

  // The spec's few oneOf unions (e.g. `Extensions` = "all" | extension list)
  // are plain value alternatives, not key-discriminated object cases — emit
  // the TS union with an opaque schema (the REST protocol passes union
  // content through verbatim).
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  sourceNote: ".generated-specs",

  operationDecl: {
    contextType: "TursoOpContext",
    commonErrorType: "TursoOpError",
    commonErrorClasses: [],
    serviceErrors: "TursoServiceErrors",
    protocol: "TursoProtocol",
    retry: "Retry.Retry",
  },

  // No commonErrorClasses → the default header's errors import is empty;
  // drop it rather than shipping a dead `import {} from "../errors.ts"`.
  // Sensitive member types reference Redacted; pull the import in when used.
  postProcess: (code) => {
    const withoutErrors = code.replace(/import \{\s*\} from "\.\.\/errors\.ts";\n/, "");
    return withoutErrors.includes("Redacted.Redacted<")
      ? withoutErrors.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport type * as Redacted from "effect/Redacted";\n`,
        )
      : withoutErrors;
  },
};

runGeneratorCli({
  description: "Generate the Turso Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  // The RFC-6902 patch chain applies to the OpenAPI document in
  // scripts/convert.ts, not to the Smithy model.
  patchesDir: false,
  spec: () => spec,
});
