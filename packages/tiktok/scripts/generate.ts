#!/usr/bin/env -S node --conditions=bun
/**
 * generate -- turn the Smithy JSON model in .generated-specs into the TikTok
 * Open API v2 Effect SDK.
 *
 * Input:  .generated-specs/tiktok.json  (written by scripts/convert.ts)
 * Output: src/services/tiktok.ts  +  src/services/index.ts
 *
 * The SDK keeps the wire's snake_case member names on the TS surface, so
 * there is no member renaming.
 *
 * PAGINATION. Paginated TikTok v2 endpoints take `cursor` (and optional
 * `max_count`) in the request body and return
 * `{ data: { <items>: [...], cursor, has_more }, error }`.
 * {@link stampPagination} marks every such operation; `src/pagination.ts`'s
 * `paginateTiktok` follows `data.cursor` while `data.has_more === true`.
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
const PAGINATED_TRAIT = "smithy.api#paginated";

const stampPagination = (model: any): string => {
  const shapes = model?.shapes ?? {};
  let paginated = 0;
  for (const shape of Object.values<any>(shapes)) {
    if (shape?.type !== "operation") continue;
    const input = shape.input?.target ? shapes[shape.input.target] : undefined;
    if (input?.members?.cursor === undefined) continue;
    const output = shape.output?.target ? shapes[shape.output.target] : undefined;
    const dataTarget = output?.members?.data?.target;
    const dataShape = dataTarget ? shapes[dataTarget] : undefined;
    if (dataShape?.type !== "structure") continue;
    if (dataShape.members?.cursor === undefined || dataShape.members?.has_more === undefined) {
      continue;
    }
    const itemsMember = Object.entries<any>(dataShape.members).find(
      ([, m]) => shapes[m.target]?.type === "list",
    )?.[0];
    if (itemsMember === undefined) continue;
    shape.traits ??= {};
    shape.traits[PAGINATED_TRAIT] = {
      mode: "cursor",
      inputToken: "cursor",
      outputToken: "data.cursor",
      hasNextPage: "data.has_more",
      items: `data.${itemsMember}`,
      ...(input.members?.max_count !== undefined ? { pageSize: "max_count" } : {}),
    };
    paginated++;
  }
  return `paginated ${paginated} operation(s)`;
};

const spec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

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

  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  paginationProfiles: {
    cursor: {
      strategy: "paginateTiktok",
      requires: () => ["inputToken", "outputToken"],
      itemsFallback: "data.videos",
    },
  },

  operationDecl: {
    contextType: "TiktokOpContext",
    commonErrorType: "TiktokOpError",
    serviceErrors: "TiktokServiceErrors",
    protocol: "TiktokProtocol",
    retry: "Retry.Retry",
    noAuth: { protocol: "TiktokPublicProtocol", contextType: "TiktokPublicOpContext" },
  },

  sourceNote: ".generated-specs (specs/spec-mirror-tiktok/specs)",

  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";`,
        )
      : code,
};

runGeneratorCli({
  description: "Generate the TikTok Open API v2 Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  // Smithy-model patches are applied in convert (finalizeConvert).
  patchesDir: false,
  transformModel: (model) => stampPagination(model),
  barrelExportName: () => "tiktok",
  spec: () => spec,
});
