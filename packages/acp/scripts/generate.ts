#!/usr/bin/env -S node --conditions=bun
/**
 * generate — compile the ACP Smithy models (converted in-process by
 * scripts/convert.ts) into the ACP Effect SDK.
 *
 * Output: src/services/acp.ts (v1)  +  src/unstable-services/v2.ts
 *
 * Every operation is a JSON-RPC message on the connection `Acp.connect`
 * opens (src/connection.ts, src/v2/connection.ts). The RFC-6902 patches in
 * patches/<model>/*.json apply to the Smithy models via finalizeConvert in
 * scripts/convert.ts — never here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { messageEmission } from "@distilled.cloud/dev/codegen/messages";
import { ERROR_MATCHERS_TRAIT, NULLABLE_TRAIT } from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

const isV2 = (model: any): boolean =>
  Object.keys(model.shapes).some((id) => id.startsWith("com.agentclientprotocol.v2#"));

const spec = (model: any): SdkSpec => {
  const v2 = isV2(model);
  const sourceNote = `.generated-specs (specs/spec-mirror-acp/specs/${v2 ? "v2/" : ""}schema.json)`;
  return {
    nullableTrait: NULLABLE_TRAIT,
    errorMatchersTrait: ERROR_MATCHERS_TRAIT,
    prelude: JSON_PRELUDE,
    tsPrelude: TS_JSON_PRELUDE,
    unionStyle: "untagged",
    memberTraitPipes: {
      [SENSITIVE_TRAIT]: "T.SensitiveValue",
    },
    sourceNote,
    ...messageEmission({
      protocol: "AcpProtocol",
      connection: "AcpConnection",
      commonErrorType: "AcpOpError",
      eventErrorTypes: { invalid: "AcpParseError", connection: "AcpConnectionError" },
      from: v2 ? "../v2/protocol.ts" : "../protocol.ts",
      sourceNote,
    }),
  };
};

runGeneratorCli({
  description: "Generate the ACP Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  unstableOutDir: "src/unstable-services",
  patchesDir: false,
  spec,
  append: (resource) =>
    resource === "v2"
      ? [
          'export * from "../v2/connection.ts";',
          'export * from "../errors.ts";',
          'export { AcpProtocol } from "../v2/protocol.ts";',
        ].join("\n")
      : undefined,
});
