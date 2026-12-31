#!/usr/bin/env -S node --conditions=bun
/**
 * generate — compile the ACP Smithy model (converted in-process by
 * scripts/convert.ts) into the ACP Effect SDK.
 *
 * Output: src/services/acp.ts  +  src/services/index.ts
 *
 * Every operation is a JSON-RPC message on the connection `Acp.connect`
 * opens (src/connection.ts). The RFC-6902 patches in patches/*.json apply to
 * the Smithy model via finalizeConvert in scripts/convert.ts — never here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { messageEmission } from "@distilled.cloud/dev/codegen/messages";
import { ERROR_MATCHERS_TRAIT, NULLABLE_TRAIT } from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

const spec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,
  prelude: JSON_PRELUDE,
  tsPrelude: TS_JSON_PRELUDE,
  unionStyle: "untagged",
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  sourceNote: ".generated-specs (specs/spec-mirror-acp/specs/schema.json)",
  ...messageEmission({
    protocol: "AcpProtocol",
    connection: "AcpConnection",
    commonErrorType: "AcpOpError",
    eventErrorTypes: { invalid: "AcpParseError", connection: "AcpConnectionError" },
    from: "../protocol.ts",
    sourceNote: ".generated-specs (specs/spec-mirror-acp/specs/schema.json)",
  }),
};

runGeneratorCli({
  description: "Generate the ACP Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  spec: () => spec,
});
