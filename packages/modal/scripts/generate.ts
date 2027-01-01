#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON models in .generated-specs into the Modal
 * Effect SDK.
 *
 * Input:  .generated-specs/<group>.json  (written by scripts/convert.ts)
 * Output: src/services/<group>.ts  +  src/services/index.ts
 *
 * The smithy→SDK compiler and CLI pipeline live in
 * `@distilled.cloud/dev/codegen`; this script is Modal's provider spec.
 * Wire names are proto3 JSON camelCase, which convert.ts already uses as
 * Smithy member names, so no renaming.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { messageEmission } from "@distilled.cloud/dev/codegen/messages";
import { PROTO_PRELUDE, TS_PROTO_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

/**
 * Error matchers on patched error shapes. The gRPC protocol hands the REST
 * decoder `{ code, status, message }` for a non-zero `grpc-status` (`{ code:
 * 5, status: "NOT_FOUND", ... }`, HTTP 404), so matchers key on the numeric
 * gRPC `code` and the `message`.
 */
const ERROR_MATCHERS_TRAIT = "com.modal.protocols#errorMatchers";

const camel = (slug: string): string =>
  slug
    .split("_")
    .filter(Boolean)
    .map((s, i) => (i === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1)))
    .join("");

const spec: SdkSpec = {
  prelude: PROTO_PRELUDE,
  tsPrelude: TS_PROTO_PRELUDE,

  sourceNote: ".generated-specs (modal_proto → smithy)",

  errorMatchersTrait: ERROR_MATCHERS_TRAIT,
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  // `smithy.api#paginated` comes from patches (proto has no pagination):
  // keyset `List*` calls and `pageToken` calls.
  paginationProfiles: { grpc: { itemsFallback: "items" } },

  // ModalProtocol is core's gRPC protocol, which implements `stream`.
  streams: true,

  operationDecl: {
    contextType: "ModalOpContext",
    commonErrorType: "ModalOpError",
    serviceErrors: "ModalServiceErrors",
    protocol: "ModalProtocol",
    noAuth: { protocol: "ModalPublicProtocol", contextType: "ModalPublicOpContext" },
    retry: "Retry.Retry",
    // Every call takes an optional `maxMessageBytes` (core max-message-bytes.ts).
    callInput: {
      type: "MaxMessageBytesInput",
      from: "@distilled.cloud/core/max-message-bytes",
      member: "maxMessageBytes",
    },
  },

  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,
};

const CONNECTION_NAMESPACE = "com.modal.connection.";

/** An RPC that streams its request: its connection is in src/connections.ts. */
const connectionSpec = (model: string): SdkSpec => {
  const name = model.replace(/(?:^|_)([a-z])/g, (_, letter: string) => letter.toUpperCase());
  return {
    ...spec,
    ...messageEmission({
      protocol: `${name}Protocol`,
      connection: `${name}Connection`,
      commonErrorType: "ModalOpError",
      eventErrorTypes: { invalid: "ModalParseError", connection: "ModalOpError" },
      from: "../connections.ts",
      sourceNote: ".generated-specs (modal_proto → smithy)",
    }),
  };
};

const namespaceOf = (model: { readonly shapes?: Record<string, unknown> }): string =>
  Object.keys(model.shapes ?? {})[0]!.split("#")[0]!;

runGeneratorCli({
  description: "Generate the Modal Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  barrelExportName: camel,
  spec: (model) => {
    const namespace = namespaceOf(model);
    return namespace.startsWith(CONNECTION_NAMESPACE)
      ? connectionSpec(namespace.slice(CONNECTION_NAMESPACE.length))
      : spec;
  },
});
