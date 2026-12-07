import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { SERVER_STREAMING_TRAIT } from "@distilled.cloud/dev/codegen/members";

const sensitive = "smithy.api#sensitive";

const spec: SdkSpec = {
  streams: true,
  paginationProfiles: {
    token: { itemsFallback: "" },
    registry: {
      itemsFallback: "",
      strategy: "paginateRegistry",
      requires: () => ["inputToken", "items"],
    },
  },
  paginationProfileFor: (pagination) => (pagination.mode === "page" ? "registry" : "token"),
  sourceNote: "Depot protobuf definitions from the API and CLI repositories",
  errorMatchersTrait: "com.distilled.openapi#errorMatchers",
  memberTraitPipes: {
    [sensitive]: "T.SensitiveValue",
    "smithy.api#default": "T.JsonResponseDefault",
  },
  memberTsType: (member) =>
    sensitive in member.traits ? "string | Redacted.Redacted<string>" : undefined,
  operationDecl: {
    contextType: "DepotOpContext",
    commonErrorType: "DepotOpError",
    serviceErrors: "DepotServiceErrors",
    protocol: "DepotProtocol",
    // A collected server stream may already have started work when it fails.
    extraConfig: ({ op }) =>
      SERVER_STREAMING_TRAIT in (op.def.traits ?? {})
        ? ["framing: connectStream"]
        : ["retry: Retry.Retry"],
  },
  postProcess: (source) => {
    let code = source;
    if (code.includes("retry: Retry.Retry")) {
      code = code.replace(
        'import * as S from "@distilled.cloud/core/schema-lite";\n',
        'import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Retry from "../retry.ts";\n',
      );
    }
    if (code.includes("Redacted.Redacted<")) {
      code = code.replace(
        'import * as S from "@distilled.cloud/core/schema-lite";\n',
        'import * as S from "@distilled.cloud/core/schema-lite";\nimport type * as Redacted from "effect/Redacted";\n',
      );
    }
    if (code.includes("framing: connectStream")) {
      code = code.replace(
        'import * as S from "@distilled.cloud/core/schema-lite";\n',
        'import * as S from "@distilled.cloud/core/schema-lite";\nimport { connectStream } from "../connect-stream.ts";\n',
      );
    }
    return code;
  },
};

runGeneratorCli({
  description: "Generate the Depot SDK from the mirrored protobuf definitions",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  barrelExportName: (name) =>
    name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()),
  spec: () => spec,
});
