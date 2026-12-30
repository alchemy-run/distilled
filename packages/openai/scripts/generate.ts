#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON models in .generated-specs into the OpenAI
 * Effect SDK.
 *
 * Input:  .generated-specs/<model>.json  (written by scripts/convert.ts)
 * Output: src/services/{openai,admin}.ts
 *         src/unstable-services/{openai,agents,chatkit,beta_responses}.ts
 *
 * Wire member names are kept (`max_output_tokens`), the spelling of OpenAI's
 * docs. The RFC-6902 patches in patches/<model>/ apply in scripts/convert.ts.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { streamsOutput } from "@distilled.cloud/dev/codegen/members";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";
import { BETA_HEADER_TRAIT } from "./operations.ts";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** The protocol that sends each `OpenAI-Beta` header (src/protocol.ts). */
const BETA_PROTOCOLS: Readonly<Record<string, string>> = {
  "agents=v1": "OpenAIAgentsProtocol",
  "chatkit_beta=v1": "OpenAIChatKitProtocol",
  "assistants=v2": "OpenAIVectorStoresProtocol",
};

const betaProtocol = (traits: Record<string, any> | undefined): string | undefined => {
  const header = traits?.[BETA_HEADER_TRAIT];
  if (header === undefined) return undefined;
  const protocol = BETA_PROTOCOLS[header];
  if (protocol === undefined) throw new Error(`no protocol sends OpenAI-Beta: ${header}`);
  return protocol;
};

const postProcess = (code: string): string => {
  const imports: string[] = [];
  if (code.includes("Redacted.Redacted<")) {
    imports.push(`import * as Redacted from "effect/Redacted";`);
  }
  const protocols = Object.values(BETA_PROTOCOLS).filter((name) =>
    code.includes(`protocol: ${name}`),
  );
  if (protocols.length > 0) {
    imports.push(`import { ${protocols.join(", ")} } from "../protocol.ts";`);
  }
  const anchor = `import * as S from "@distilled.cloud/core/schema-lite";\n`;
  return imports.length === 0 ? code : code.replace(anchor, `${anchor}${imports.join("\n")}\n`);
};

const base: SdkSpec = {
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
  },

  unionStyle: "untagged",

  paginationProfiles: {
    relay: { strategy: "paginateRelay", itemsFallback: "data" },
    cursor: { strategy: "paginateCursor", itemsFallback: "data" },
  },
  paginationProfileFor: (trait) => trait.mode,

  sourceNote: ".generated-specs (specs/spec-mirror-openai/specs/openapi.json)",

  streams: true,
  operationDecl: {
    extraConfig: ({ op }) => {
      if (!streamsOutput(op.def.traits)) return [];
      return [
        `framing: ${op.def.traits[BETA_HEADER_TRAIT] === "agents=v1" ? "T.agentSse" : "T.sse"}`,
      ];
    },
    overrides: ({ op }) => {
      const protocol = betaProtocol(op.def.traits);
      return protocol === undefined ? undefined : { protocol };
    },
    contextType: "OpenAIOpContext",
    commonErrorType: "OpenAIOpError",
    serviceErrors: "OpenAIServiceErrors",
    protocol: "OpenAIProtocol",
    retry: "Retry.Retry",
  },

  postProcess,
};

const admin: SdkSpec = {
  ...base,
  operationDecl: {
    ...base.operationDecl!,
    contextType: "OpenAIAdminOpContext",
    commonErrorType: "OpenAIAdminOpError",
    protocol: "OpenAIAdminProtocol",
  },
};

const isAdmin = (model: any): boolean =>
  Object.keys(model?.shapes ?? {}).some((id) => id.startsWith("com.openai.admin#"));

runGeneratorCli({
  description: "Generate the OpenAI Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  unstableOutDir: "src/unstable-services",
  spec: (model) => (isAdmin(model) ? admin : base),
});
