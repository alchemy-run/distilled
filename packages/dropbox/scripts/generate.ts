#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON models in .generated-specs into the
 * Dropbox Effect SDK.
 *
 * Input:  .generated-specs/<module>.json  (written by scripts/convert.ts)
 * Output: src/services/<module>.ts  +  src/services/index.ts
 *
 * One module per Dropbox namespace (`files`, `sharing`, `team`, ...), each
 * behind its own subpath. Wire names are the TS surface (snake_case), as in
 * Dropbox's own JSON. The `/continue` operations whose results carry
 * `cursor` and `has_more` paginate (patches/<module>/pagination.json):
 * `.pages({ cursor })` / `.items({ cursor })` follow the cursor while
 * `has_more` is true. The RFC-6902 patches in patches/<module>/ apply to the
 * Smithy models via finalizeConvert in scripts/convert.ts — never here.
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

/** `file-properties` → `fileProperties` (the barrel's export name). */
const camel = (slug: string): string =>
  slug.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

const spec: SdkSpec = {
  paginationProfiles: {
    // patches/<module>/pagination.json gives each trait its items member.
    relay: { strategy: "paginateRelay", itemsFallback: "" },
  },

  // Dropbox unions are tagged by `.tag` (`_tag` on the TS surface): each
  // case is a struct whose `_tag` is one literal, so the schema is the plain
  // union of the cases.
  unionStyle: "untagged",

  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  // Upload bodies (`format: binary`) take the byte forms the REST protocol
  // sends as the raw request body.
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

  sourceNote: ".generated-specs (specs/spec-mirror-dropbox)",

  // Sensitive strings (passwords, tokens): the schema member carries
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
    contextType: "DropboxOpContext",
    commonErrorType: "DropboxOpError",
    serviceErrors: "DropboxServiceErrors",
    protocol: "DropboxProtocol",
    noAuth: { protocol: "DropboxPublicProtocol", contextType: "DropboxPublicOpContext" },
    retry: "Retry.Retry",
  },
};

runGeneratorCli({
  description: "Generate the Dropbox Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  barrelExportName: camel,
  spec: () => spec,
});
