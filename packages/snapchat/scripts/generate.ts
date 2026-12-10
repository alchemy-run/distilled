#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON models in .generated-specs into the
 * Snapchat Effect SDK.
 *
 * Input:  .generated-specs/<service>.json  (written by scripts/convert.ts)
 * Output: src/services/<service>.ts  +  src/services/index.ts
 *
 * Each service has its own protocol (src/protocol.ts): `ads` and
 * `public-profile` send a bearer token to their hosts, `conversions` sends
 * its token in the query string.
 * The RFC-6902 patches in patches/<service>/*.json apply to the Smithy
 * model via finalizeConvert in scripts/convert.ts — never here.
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

const spec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  // Upload parts (`format: binary`) take the byte forms the REST protocol's
  // multipart encoder appends as files.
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

  // Sensitive strings: Redacted on the way out, `string | Redacted` accepted
  // on the way in.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : undefined,

  // A `oneOf` in the spec is a plain value alternative — the TS type is the
  // case union, the schema stays opaque.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  sourceNote: ".generated-specs (specs/spec-mirror-snapchat/specs/<service>/openapi.yaml)",

  operationDecl: {
    contextType: "SnapchatOpContext",
    commonErrorType: "SnapchatOpError",
    serviceErrors: "SnapchatServiceErrors",
    protocol: "SnapchatConversionsProtocol",
    retry: "Retry.Retry",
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

/** Each service's protocol, by its Smithy service shape. */
const PROTOCOLS: Record<string, string> = {
  "com.snapchat.ads#SnapchatAds": "SnapchatAdsProtocol",
  "com.snapchat.publicprofile#SnapchatPublicProfile": "SnapchatPublicProfileProtocol",
  "com.snapchat.conversions#SnapchatConversions": "SnapchatConversionsProtocol",
};

const specFor = (model: { shapes?: Record<string, { type?: string }> }): SdkSpec => {
  const service = Object.keys(model.shapes ?? {}).find((k) => model.shapes![k]?.type === "service");
  const protocol = service === undefined ? undefined : PROTOCOLS[service];
  if (protocol === undefined) throw new Error(`no protocol for the service ${service}`);
  return { ...spec, operationDecl: { ...spec.operationDecl!, protocol } };
};

/** `public-profile` → `publicProfile` (the barrel's export name). */
const camel = (name: string): string =>
  name
    .split(/[-_]/)
    .filter(Boolean)
    .map((s, i) => (i === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1)))
    .join("");

runGeneratorCli({
  description: "Generate the Snapchat Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  barrelExportName: camel,
  spec: specFor,
});
