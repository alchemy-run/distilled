#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the Docker
 * Effect SDK.
 *
 * Input:  .generated-specs/docker.json  (written by scripts/convert.ts)
 * Output: src/services/docker.ts  +  src/services/index.ts
 *
 * The smithy→SDK compiler and CLI pipeline live in
 * `@distilled.cloud/dev/codegen`; this script is Docker's provider spec.
 * Docker keeps the wire's PascalCase member names on the TS surface, so no
 * member renaming or wire dictionaries appear here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { streamMediaTypeOf, streamsOutput } from "@distilled.cloud/dev/codegen/members";
import * as Arr from "effect/Array";
import * as Match from "effect/Match";
import * as Str from "effect/String";

const NULLABLE_TRAIT = "com.distilled.openapi#nullable";
const ERROR_MATCHERS_TRAIT = "com.distilled.openapi#errorMatchers";
const RAW_RESPONSE_TRAIT = "com.distilled.openapi#rawResponse";
const SENSITIVE_TRAIT = "smithy.api#sensitive";
const PROGRESS_STREAM_TRAIT = "com.docker.engine#progressStream";

/** Docker's provider spec for the shared smithy→SDK compiler. */
const dockerSpec: SdkSpec = {
  streams: true,
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  extraBindings: [
    {
      // Sole member of a synthesized wrapper for bare array/scalar response
      // bodies; as the response's only member, the response IS the payload.
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],

  // Sensitive strings (passwords, API keys): the schema member carries
  // T.SensitiveValue; the protocol wraps decoded values in Redacted and unwraps
  // the Redacted values a caller sends.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  // Unions surface as TS type unions over an opaque schema — the REST
  // protocol passes union content through verbatim (wire names ARE the TS
  // names for Docker), so no runtime case discrimination is needed.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${Arr.join(Arr.map(caseTargets, tsRef), " | ") || "unknown"};`,
    `export const ${name} = S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  operationDecl: {
    contextType: "DockerOpContext",
    commonErrorType: "DockerOpError",
    serviceErrors: "DockerServiceErrors",
    protocol: "DockerProtocol",
    retry: "Retry.Retry",
    extraConfig: ({ op }) => {
      const traits = op.def.traits;
      return Match.value({
        streaming: streamsOutput(traits),
        progress: traits?.[PROGRESS_STREAM_TRAIT] !== undefined,
        mediaType: streamMediaTypeOf(traits),
      }).pipe(
        Match.when({ streaming: false, progress: false }, () => []),
        Match.when({ mediaType: "application/json", progress: true }, () => [
          "framing: T.progressFrames",
        ]),
        Match.when({ mediaType: "application/json", progress: false }, () => [
          "framing: T.statsFrames",
        ]),
        Match.when({ mediaType: "application/x-ndjson", progress: false }, () => [
          "framing: T.eventsFrames",
        ]),
        Match.orElse(() => {
          throw new Error(op.id + ": unsupported Docker stream framing");
        }),
      );
    },
  },

  sourceNote: ".generated-specs (specs/spec-mirror-docker/specs/swagger.json)",

  // Sensitive member types reference Redacted; pull the import in when used.
  postProcess: (code) =>
    Str.includes(code, "Redacted.Redacted<")
      ? Str.replace(
          code,
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,
};

runGeneratorCli({
  description: "Generate the Docker Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  // scripts/convert.ts already applies the Smithy patches.
  patchesDir: false,
  spec: () => dockerSpec,
});
