#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the six Smithy JSON models in .generated-specs into the
 * Microsoft Advertising v13 Effect SDK.
 *
 * Input:  .generated-specs/<service>.json  (written by scripts/convert.ts)
 * Output: src/services/<service>.ts  +  src/services/index.ts
 *
 * Wire member names are preserved verbatim (PascalCase, as Microsoft
 * Advertising documents them on the JSON wire: `AccountId`, `Campaigns`,
 * `DailyBudget`, ...). Module files are named after the service slug
 * (`campaign_management.ts`) while the barrel exports them camelCased
 * (`campaignManagement.addCampaigns`, `reporting.submitGenerateReport`, ...).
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

/** `campaign_management` → `campaignManagement` (the barrel's export name). */
const camel = (slug: string): string =>
  slug
    .split("_")
    .filter(Boolean)
    .map((s, i) => (i === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1)))
    .join("");

const spec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,
  // Microsoft Advertising's .NET JSON serializer emits `null` for unset
  // optional properties across responses. Response-side only.
  optionalsNullable: true,

  prelude: JSON_PRELUDE,
  tsPrelude: TS_JSON_PRELUDE,

  extraBindings: [
    {
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],

  // Sensitive strings (e.g. `User.Password`, `User.SecretAnswer`,
  // `User.AuthenticationToken`): Redacted both ways via the REST protocol.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  // Polymorphic Bing Ads hierarchies (`BiddingScheme`, `Ad`, `Criterion`,
  // `Setting`, `ReportRequest`, ...) surface as TS type unions over their
  // concrete variants with an opaque runtime schema (matching sibling REST
  // SDKs; wire names equal TS names, so no runtime case renaming is needed).
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  sourceNote: ".generated-specs (specs/spec-mirror-microsoft-ads)",

  operationDecl: {
    contextType: "MicrosoftAdsOpContext",
    commonErrorType: "MicrosoftAdsOpError",
    serviceErrors: "MicrosoftAdsServiceErrors",
    protocol: "MicrosoftAdsProtocol",
    retry: "Retry.Retry",
  },
};

runGeneratorCli({
  description: "Generate the Microsoft Advertising v13 Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  // RFC-6902 patches in patches/<service>/*.json apply via finalizeConvert in
  // scripts/convert.ts — never here.
  patchesDir: false,
  barrelExportName: camel,
  spec: () => spec,
});
