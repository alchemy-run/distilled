#!/usr/bin/env -S node --conditions=bun
/**
 * generate -- turn the Smithy JSON model in .generated-specs into the
 * X Ads API v12 Effect SDK.
 *
 * Input:  .generated-specs/ads/ads.json  (written by scripts/ads/convert.ts)
 * Output: src/ads/services/ads.ts  +  src/ads/services/index.ts
 *
 * PAGINATION. X Ads list endpoints take `cursor` and `count` query parameters
 * and return `{ data: [...], next_cursor: "..." | null }`. {@link stampPagination}
 * marks every operation whose input has a `cursor` query member and whose
 * output has a `data` list and a `next_cursor` member; core's `paginateCursor`
 * follows `next_cursor` back into `cursor` until it is `null`/absent or repeats.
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
const HTTP_QUERY_TRAIT = "smithy.api#httpQuery";
const COMMA_DELIMITED_TRAIT = "com.x.ads#commaDelimited";

const camel = (slug: string): string =>
  slug.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

const stampPagination = (model: any): string => {
  const shapes = model?.shapes ?? {};
  let paginated = 0;
  for (const shape of Object.values<any>(shapes)) {
    if (shape?.type !== "operation") continue;
    const input = shape.input?.target ? shapes[shape.input.target] : undefined;
    const query = (name: string) =>
      Object.entries<any>(input?.members ?? {}).find(
        ([, m]) => m.traits?.[HTTP_QUERY_TRAIT] === name,
      )?.[0];
    const cursor = query("cursor");
    if (cursor === undefined) continue;
    const output = shape.output?.target ? shapes[shape.output.target] : undefined;
    const data = output?.members?.data;
    if (data === undefined || shapes[data.target]?.type !== "list") continue;
    if (output.members.next_cursor === undefined) continue;
    const count = query("count");
    shape.traits ??= {};
    shape.traits[PAGINATED_TRAIT] = {
      mode: "cursor",
      inputToken: cursor,
      outputToken: "next_cursor",
      items: "data",
      ...(count ? { pageSize: count } : {}),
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

  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
    [COMMA_DELIMITED_TRAIT]: "T.CommaDelimited",
  },

  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "data",
      itemsMayBeAbsent: true,
    },
  },

  operationDecl: {
    contextType: "XAdsOpContext",
    commonErrorType: "XAdsOpError",
    serviceErrors: "XAdsServiceErrors",
    protocol: "XAdsProtocol",
    retry: "Retry.Retry",
  },

  sourceNote: ".generated-specs/ads (specs/spec-mirror-x/specs/ads)",

  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";`,
        )
      : code,
};

runGeneratorCli({
  description: "Generate the X Ads API v12 Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/../..`,
  smithyDir: ".generated-specs/ads",
  outDir: "src/ads/services",
  patchesDir: false,
  transformModel: (model) => stampPagination(model),
  barrelExportName: camel,
  spec: () => spec,
});
