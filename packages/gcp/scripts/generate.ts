#!/usr/bin/env -S node --conditions=bun
/**
 * generate — run scripts/convert.ts in memory and compile its Smithy models
 * into an Effect SDK.
 *
 * Input:  the models convert.ts converts (in memory)
 * Output: src/services/<service>.ts + index.ts            (stable)
 *         src/unstable-services/<service>.ts + index.ts   (marked smithy.api#unstable)
 *
 * The smithy→SDK compiler and CLI pipeline live in
 * `@distilled.cloud/dev/codegen`; this script is GCP's provider spec: the
 * per-service base URL baked into each op's `T.Http` trait, the GCP error
 * envelope fields on the standard 4xx error classes, simple-shape aliases
 * (discovery primitive/any schemas), the token pagination profile, and the
 * protocol/retry names.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { PURE } from "@distilled.cloud/dev/codegen/emit";
import { flattenStructurePayloads } from "@distilled.cloud/dev/codegen/flatten-payload";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { lowerFirst } from "@distilled.cloud/dev/codegen/naming";

const ERROR_MATCHERS_TRAIT = "com.gcp.protocols#errorMatchers";
const SENSITIVE_TRAIT = "smithy.api#sensitive";
// Media upload (see scripts/convert.ts): the op trait goes into `T.Http`,
// the two members it adds bind to `T.Media()` and `T.MediaContentType()`.
const MEDIA_UPLOAD_TRAIT = "com.gcp.protocols#mediaUpload";
const MEDIA_TRAIT = "com.gcp.protocols#media";
const MEDIA_CONTENT_TYPE_TRAIT = "com.gcp.protocols#mediaContentType";

/** Discovery simple shapes → TS type / schema expression. */
const SIMPLE_SHAPES: Record<string, readonly [string, string]> = {
  string: ["string", "S.String"],
  boolean: ["boolean", "S.Boolean"],
  integer: ["number", "S.Number"],
  long: ["number", "S.Number"],
  float: ["number", "S.Number"],
  double: ["number", "S.Number"],
  document: ["unknown", "S.Unknown"],
};

/** GCP's provider spec for the shared smithy→SDK compiler. */
const makeGcpSpec = (metadata: { baseUrl?: string }): SdkSpec => ({
  // Op shapes carry a trailing-underscore suffix when a schema owns their
  // name (see scripts/convert.ts allocOp); strip it so the exported const
  // matches the v0 function name (`Tokeninfo_` → `tokeninfo`).
  opExportName: (name) => lowerFirst(name.replace(/_+$/, "")),
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,
  sourceNote: ".generated-specs (converted Google Discovery documents)",

  // Sensitive strings (passwords, keys, tokens): the schema member carries
  // T.SensitiveValue; the protocol delivers Redacted values and accepts
  // string | Redacted on input.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : undefined,
  // Sensitive member types reference Redacted; pull the import in when used.
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,

  // A media upload's file is core's `RawBody` (bytes, a string, a Blob or a
  // stream), and its content type a plain string; GcpProtocol reads both.
  extraBindings: [
    { trait: MEDIA_TRAIT, binding: "media", pipe: "T.Media()", tsType: "RawBody" },
    { trait: MEDIA_CONTENT_TYPE_TRAIT, binding: "mediaContentType", pipe: "T.MediaContentType()" },
  ],
  memberSchema: (m) => (m.binding === "media" ? "RawBody" : undefined),

  // Each Google service has its own host: bake `rootUrl + servicePath` from
  // the model metadata into the op's Http trait (read by GcpProtocol), and
  // the upload URL of a method that takes a file.
  structPipes: ({ httpTrait, opTraits }) =>
    httpTrait
      ? [
          `T.Http(${JSON.stringify({
            ...(httpTrait as Record<string, unknown>),
            baseUrl: (httpTrait as Record<string, unknown>).baseUrl ?? metadata.baseUrl ?? "",
            ...(opTraits?.[MEDIA_UPLOAD_TRAIT] !== undefined
              ? { media: opTraits[MEDIA_UPLOAD_TRAIT] }
              : {}),
          })})`,
        ]
      : [],

  // Discovery primitive / bare-object / `any` schemas arrive as smithy
  // simple shapes — emit them as plain aliases (v0 emitted the same).
  shapeOverride: ({ def, name }) => {
    const simple = SIMPLE_SHAPES[def.type as string];
    if (!simple) return undefined;
    return [`export type ${name} = ${simple[0]};`, `export const ${name} = ${PURE}${simple[1]};\n`];
  },

  // The standard GCP error envelope fields, declared on every generated 4xx
  // error class so catch-site narrowing sees the envelope's gRPC-style
  // `status` and typed `details[]` (core reads them under the body's `error`).
  errors: {
    defaultFields: () => [
      `  code: S.optional(S.Number),`,
      `  message: S.String,`,
      `  status: S.optional(S.String),`,
      `  details: S.optional(S.Array(S.Unknown)),`,
    ],
  },

  // Token pagination (pageToken → nextPageToken), decoded by the regular
  // protocol and traversed by core's default token strategy. Most GCP list
  // responses use resource-specific array names, so the `items` entry is
  // often absent — the empty-string fallback (accepted via
  // syntheticOutputs) keeps those ops paginated with `.items()` degrading
  // to a page passthrough, exactly like v0.
  paginationProfiles: {
    token: {
      itemsFallback: "",
      syntheticOutputs: [""],
    },
  },

  operationDecl: {
    contextType: "GcpOpContext",
    commonErrorType: "GcpOpError",
    serviceErrors: "GcpServiceErrors",
    protocol: "GcpProtocol",
    retry: "Retry.Retry",
  },
});

runGeneratorCli({
  description: "Generate the GCP Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  // A request body schema becomes top-level input fields, as in every other
  // SDK, after convert has applied the patches to it.
  transformModel: (model) => flattenStructurePayloads(model),
  unstableOutDir: "src/unstable-services",
  spec: (model) => makeGcpSpec(model.metadata ?? {}),
});
