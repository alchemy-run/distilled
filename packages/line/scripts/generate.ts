#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON models in .generated-specs into the LINE
 * Effect SDK, one service module per API:
 *
 *   messaging.json             → src/services/messaging.ts             LineProtocol
 *   channel_access_token.json  → src/services/channel_access_token.ts  ChannelAccessTokenProtocol
 *   insight.json               → src/services/insight.ts               LineProtocol
 *   audience.json              → src/services/audience.ts              LineProtocol
 *   liff.json                  → src/services/liff.ts                  LineProtocol
 *   module.json                → src/services/module.ts                LineProtocol
 *   shop.json                  → src/services/shop.ts                  LineProtocol
 *
 * Every API but the Channel Access Token API sends a channel access token
 * (src/protocol.ts, src/credentials.ts). The RFC-6902 patches in
 * patches/<name>/*.json apply to the Smithy models via finalizeConvert in
 * scripts/convert.ts — never here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  CONTENT_TYPE_TRAIT,
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** Per-API protocol and context names; everything else is shared. */
interface Api {
  readonly protocol: string;
  readonly contextType: string;
  readonly sourceNote: string;
}

const bearer = (file: string): Api => ({
  protocol: "LineProtocol",
  contextType: "LineOpContext",
  sourceNote: `.generated-specs (specs/spec-mirror-line/specs/${file})`,
});

const APIS: Record<string, Api> = {
  "com.line.messaging": bearer("messaging-api.yml"),
  "com.line.channelaccesstoken": {
    protocol: "ChannelAccessTokenProtocol",
    contextType: "ChannelAccessTokenOpContext",
    sourceNote: ".generated-specs (specs/spec-mirror-line/specs/channel-access-token.yml)",
  },
  "com.line.insight": bearer("insight.yml"),
  "com.line.audience": bearer("manage-audience.yml"),
  "com.line.liff": bearer("liff.yml"),
  "com.line.module": bearer("module.yml"),
  "com.line.shop": bearer("shop.yml"),
};

const namespaceOf = (model: any): string => {
  for (const id of Object.keys(model.shapes ?? {})) {
    const ns = id.split("#")[0] ?? "";
    if (ns in APIS) return ns;
  }
  throw new Error("model has no shape in a known com.line.* namespace");
};

/** LINE's provider spec for the shared smithy→SDK compiler. */
const lineSpec = (api: Api): SdkSpec => ({
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  // The audience uploads' `file` parts (`format: binary`) take the byte
  // forms the REST protocol's multipart encoder appends as files.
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
      // bodies; as the response's only member, the response IS the payload.
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],

  // Sensitive strings (channel secrets, access tokens, JWTs): Redacted on
  // the way out, `string | Redacted` accepted on the way in.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : undefined,

  // Unions (the discriminated message, action and template hierarchies)
  // surface as TS type unions over an opaque schema: the REST protocol
  // passes union content through verbatim (wire names ARE the TS names).
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  // `patches/<name>/pagination.json` stamps cursor pagination: the `next`
  // token in a list's response goes back as the `start` query parameter
  // until it is absent. Core's paginateCursor follows it.
  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "items",
    },
  },

  operationDecl: {
    contextType: api.contextType,
    commonErrorType: "LineOpError",
    serviceErrors: "LineServiceErrors",
    protocol: api.protocol,
    retry: "Retry.Retry",
  },

  sourceNote: api.sourceNote,

  // `effect/Redacted` is only referenced by modules with sensitive members —
  // import it exactly there.
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";`,
        )
      : code,
});

runGeneratorCli({
  description: "Generate the LINE Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  // Smithy patches apply in scripts/convert.ts (finalizeConvert).
  patchesDir: false,
  spec: (model) => {
    // The converter records form-urlencoded bodies (the Channel Access Token
    // API) in its contentType trait; carry it into the http trait so the
    // emitted `T.Http({ … })` makes the protocol send a form body.
    for (const shape of Object.values<any>(model.shapes ?? {})) {
      if (shape?.type !== "operation") continue;
      const ct = shape.traits?.[CONTENT_TYPE_TRAIT];
      const http = shape.traits?.["smithy.api#http"];
      if (ct && http && http.contentType === undefined) http.contentType = ct;
    }
    return lineSpec(APIS[namespaceOf(model)]!);
  },
});
