#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON models in .generated-specs/v2 into the
 * Daytona v2 modules of the Daytona Effect SDK.
 *
 * Input:  .generated-specs/v2/<tag>.json  (one model per tag, written by
 *         scripts/v2/convert.ts)
 * Output: src/v2/services/<tag>.ts  +  src/v2/services/index.ts
 *
 * The smithy→SDK compiler and CLI pipeline live in
 * `@distilled.cloud/dev/codegen`; this script is Daytona's provider spec:
 * the `com.distilled.openapi` trait vocabulary (nullable members, bare-body
 * responses, error matchers), byte inputs for the multipart upload, cursor
 * pagination, and the protocol/retry/error names.
 *
 * Daytona keeps its wire member names verbatim (snake_case on the API,
 * camelCase on the toolbox) on the TS surface, so there is no memberName
 * mapping. Module files are named after the tag slug (`api_keys.ts`) while
 * the barrel exports them camelCased (`apiKeys.listOrgApiKeys`).
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { messageEmission } from "@distilled.cloud/dev/codegen/messages";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** `api_keys` → `apiKeys` (the barrel's export name). */
const camel = (slug: string): string =>
  slug
    .split("_")
    .filter(Boolean)
    .map((s, i) => (i === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1)))
    .join("");

/** Daytona's provider spec for the shared smithy→SDK compiler. */
const spec: SdkSpec = {
  // Wire names ARE the TS surface — no renaming.
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  // The toolbox upload's `file` part takes the byte forms the REST
  // protocol's multipart encoder appends as files.
  prelude: {
    ...JSON_PRELUDE,
    Blob: "S.Union([S.instanceOf(Blob), S.instanceOf(Uint8Array), S.instanceOf(ArrayBuffer)])",
  },
  tsPrelude: {
    ...TS_JSON_PRELUDE,
    Blob: "Blob | Uint8Array | ArrayBuffer",
  },

  extraBindings: [
    {
      // Sole member of a synthesized wrapper for bare array/scalar response
      // bodies — as a response's sole member, the response IS the payload.
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],

  // Sensitive strings (API key tokens, access tokens, passwords, signed
  // URLs) are `Redacted` both ways (the generator types them; the REST
  // protocol unwraps them for the wire).
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  // A code's error class (scripts/convert.ts) holds the error envelope's
  // members. Core always fills `message`; the envelope's other members and a
  // code's extras may be absent or `null` on the wire.
  errors: {
    field: (name, target) => {
      const schema = JSON_PRELUDE[target.split("#")[1] ?? ""] ?? "S.Unknown";
      return name === "message"
        ? `  message: ${schema},`
        : `  ${JSON.stringify(name)}: S.optional(S.NullOr(${schema})),`;
    },
  },

  // Unions surface as TS type unions over an opaque schema — the REST
  // protocol passes union content through verbatim (wire names ARE the TS
  // names), so no runtime case discrimination is needed.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  // Lists take `limit` and an opaque `cursor` and answer `next_cursor`
  // (null on the last page); patches/*/pagination.json stamps the trait.
  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      // Every trait names its items array (each list names it after its
      // resource): no fallback.
      itemsFallback: "",
    },
  },

  sourceNote:
    ".generated-specs/v2 (specs/spec-mirror-daytona/specs/v2/{api-openapi,toolbox-openapi}.json)",

  operationDecl: {
    contextType: "DaytonaOpContext",
    commonErrorType: "DaytonaOpError",
    serviceErrors: "DaytonaServiceErrors",
    protocol: "DaytonaProtocol",
    noAuth: { protocol: "DaytonaPublicProtocol", contextType: "DaytonaPublicOpContext" },
    retry: "Retry.Retry",
    // Every toolbox operation (`server: "toolbox"`) takes an optional
    // `sandboxId` (`SandboxInput`, src/protocol.ts): the sandbox for that one
    // call, over the credentials' (rule 15). The protocol reads it and never
    // sends it, so it stays out of the input schema.
    overrides: (ctx) => {
      if (ctx.op.def.traits?.["smithy.api#http"]?.server !== "toolbox") return undefined;
      if (ctx.pagination !== undefined) {
        throw new Error(`${ctx.opName}: a paginated toolbox operation needs its own SandboxInput`);
      }
      return {
        typeAnnotation:
          `API.OperationMethod<\n` +
          `  ${ctx.inputName} & SandboxInput,\n` +
          `  ${ctx.outputTsType},\n` +
          `  ${ctx.opName}Error,\n` +
          `  DaytonaOpContext\n` +
          `>`,
      };
    },
  },

  postProcess: (code) => {
    // `effect/Redacted` is only referenced by modules with sensitive members,
    // and `SandboxInput` by the toolbox modules: import each exactly there.
    let out = code;
    if (out.includes("Redacted.Redacted<")) {
      out = out.replace(
        `import * as S from "@distilled.cloud/core/schema-lite";`,
        `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";`,
      );
    }
    if (out.includes(" & SandboxInput,")) {
      out = out.replace(
        `  type DaytonaOpContext,\n} from "../protocol.ts";`,
        `  type DaytonaOpContext,\n  type SandboxInput,\n} from "../protocol.ts";`,
      );
    }
    return out;
  },
};

/** The sandbox events socket, whose operations are messages. */
const eventsSpec: SdkSpec = {
  ...spec,
  ...messageEmission({
    protocol: "SandboxEventsProtocol",
    connection: "SandboxEventsConnection",
    commonErrorType: "SandboxEventsError",
    from: "../events-protocol.ts",
    sourceNote:
      ".generated-specs/v2 (specs/spec-mirror-daytona/specs/v2/sandbox-events-protocol.json)",
  }),
};

runGeneratorCli({
  description: "Generate the Daytona v2 modules from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/../..`,
  smithyDir: ".generated-specs/v2",
  outDir: "src/v2/services",
  patchesDir: false,
  barrelExportName: camel,
  spec: (model) => ("com.daytona.sandbox_events#SandboxEvents" in model.shapes ? eventsSpec : spec),
});
