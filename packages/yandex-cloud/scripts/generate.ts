#!/usr/bin/env -S node --conditions=bun
import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { ERROR_MATCHERS_TRAIT } from "@distilled.cloud/dev/codegen/openapi";
import { PROTO_PRELUDE, TS_PROTO_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** convert routes a gRPC-only RPC at its method path, `/yandex.cloud.<pkg>.<Service>/<Method>`. */
const isGrpcRouted = (op: { def: any }): boolean =>
  String(op.def?.traits?.["smithy.api#http"]?.uri ?? "").startsWith("/yandex.cloud.");

const GRPC_PROTOCOL = "YandexCloudGrpcProtocol";

const camel = (slug: string): string =>
  slug
    .split("_")
    .filter(Boolean)
    .map((s, i) => (i === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1)))
    .join("");

const spec: SdkSpec = {
  prelude: PROTO_PRELUDE,
  tsPrelude: TS_PROTO_PRELUDE,
  sourceNote: ".generated-specs (yandex-cloud/cloudapi → smithy)",
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "items",
    },
  },

  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  operationDecl: {
    contextType: "YandexCloudOpContext",
    commonErrorType: "YandexCloudOpError",
    serviceErrors: "YandexCloudServiceErrors",
    protocol: "YandexCloudProtocol",
    retry: "Retry.Retry",
    noAuth: { protocol: "YandexCloudPublicProtocol", contextType: "YandexCloudPublicOpContext" },
    overrides: (ctx) => (isGrpcRouted(ctx.op) ? { protocol: GRPC_PROTOCOL } : undefined),
  },

  postProcess: (code) => {
    let out = code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code;
    // Only modules with a gRPC operation import the gRPC protocol, so REST-only
    // modules don't bundle the protobuf codec and the descriptor table.
    if (out.includes(`protocol: ${GRPC_PROTOCOL},`)) {
      out = out.replace(
        `import * as Retry from "../retry.ts";\n`,
        `import { ${GRPC_PROTOCOL} } from "../protocol-grpc.ts";\nimport * as Retry from "../retry.ts";\n`,
      );
    }
    return out;
  },
};

runGeneratorCli({
  description: "Generate the Yandex Cloud Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  unstableOutDir: "src/unstable-services",
  barrelExportName: camel,
  spec: () => spec,
});
