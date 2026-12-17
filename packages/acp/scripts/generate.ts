#!/usr/bin/env -S node --conditions=bun
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { runJsonRpcGeneratorCli } from "@distilled.cloud/dev/codegen/jsonrpc-cli";
import { isUnstable } from "@distilled.cloud/dev/codegen/stability";

const NULLABLE_TRAIT = "com.distilled.openapi#nullable";
const SENSITIVE_TRAIT = "smithy.api#sensitive";
const SOURCE = ".generated-specs (specs/spec-mirror-acp)";

const protocolVersion = (model: any): string => {
  const service = Object.values<any>(model.shapes).find((s) => s.type === "service");
  if (typeof service?.version !== "string") throw new Error("the model has no service version");
  return `v${service.version}`;
};

const shapes: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  unionStyle: "untagged",
  memberTraitPipes: { [SENSITIVE_TRAIT]: "SensitiveValue" },
  postProcess: (code) =>
    code.includes("SensitiveValue(")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import { SensitiveValue } from "@distilled.cloud/core/protocol-rest";\n` +
            `import * as S from "@distilled.cloud/core/schema-lite";\n` +
            `import type * as Redacted from "effect/Redacted";\n`,
        )
      : code,
};

runJsonRpcGeneratorCli({
  description: "Generate the ACP Effect SDK from the protocol's JSON Schema",
  root: `${import.meta.dirname}/..`,
  convert: () => import("./convert.ts"),
  unstableOutDir: "src/unstable-services",
  resourceName: ({ model }) => protocolVersion(model),
  spec: (model, version) => {
    const v = `${version.toUpperCase()}${isUnstable(model) ? "Unstable" : ""}`;
    return {
      shapes,
      shapesModule: `../${version}.ts`,
      sourceNote: SOURCE,
      runtime: {
        protocolModule: "../../protocol.ts",
        protocol: "AcpProtocol",
        connection: "AcpConnection",
        requestError: `Acp${v}OpError`,
        notificationError: "AcpNotificationError",
        handlerError: `Acp${v}HandlerError`,
        errorsModule: "../../errors.ts",
        serviceErrors: `Acp${v}ServiceErrors`,
      },
    };
  },
});
