#!/usr/bin/env -S node --conditions=bun
/**
 * generate — compile the Codex Smithy model (converted in-process by
 * scripts/convert.ts) into the Codex Effect SDK.
 *
 * Output: src/services/codex.ts  +  src/services/index.ts
 *
 * Every operation is a JSON-RPC message on the connection `Codex.connect`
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
  sourceNote:
    ".generated-specs (specs/spec-mirror-codex/specs/codex_app_server_protocol.schemas.json)",
  ...messageEmission({
    protocol: "CodexProtocol",
    connection: "CodexConnection",
    commonErrorType: "CodexOpError",
    eventErrorTypes: { invalid: "CodexParseError", connection: "CodexConnectionError" },
    from: "../protocol.ts",
    sourceNote:
      ".generated-specs (specs/spec-mirror-codex/specs/codex_app_server_protocol.schemas.json)",
  }),
};

runGeneratorCli({
  description: "Generate the Codex Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  spec: () => spec,
});
