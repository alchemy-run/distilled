#!/usr/bin/env -S node --conditions=bun
import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { ERROR_MATCHERS_TRAIT } from "@distilled.cloud/dev/codegen/openapi";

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
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : undefined,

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
    overrides: (ctx) => (isGrpcRouted(ctx.op) ? { protocol: GRPC_PROTOCOL } : undefined),
  },

  postProcess: (code) => {
    let out = code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code;
    // The header imports only the default protocol.
    if (out.includes(`protocol: ${GRPC_PROTOCOL},`)) {
      out = out.replace(
        `  type YandexCloudOpError,\n`,
        `  ${GRPC_PROTOCOL},\n  type YandexCloudOpError,\n`,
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
