#!/usr/bin/env -S node --conditions=bun
/**
 * generate — compile the Limrun Smithy model (converted in-process by
 * scripts/convert.ts) into the Limrun Effect SDK.
 *
 * Output: src/services/{limrun,macos,signaling,sts,tunnel}.ts  +  src/services/index.ts
 *
 * `limrun` is the control plane (LimrunProtocol, the API key). `macos` is the
 * guest API inside one macOS instance (GuestProtocol, the instance's
 * connection); its event stream is hand-written in `src/exec-events.ts` and
 * re-exported from the module.
 *
 * Limrun is bearer-key REST JSON. Instance lists page after the last item's
 * id (`paginateAfterLastItem`), snapshot lists by `offset`/`nextOffset`
 * (`paginateCursor`). The RFC-6902 patches in patches/*.json apply to the
 * Smithy model via finalizeConvert in scripts/convert.ts — never here.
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

const spec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  prelude: JSON_PRELUDE,
  tsPrelude: TS_JSON_PRELUDE,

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

  // Sensitive strings (instance tokens, signed URLs, access tokens): Redacted
  // both ways: decoded values arrive Redacted, and a caller sends Redacted.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  // A `oneOf` in the spec is a plain value alternative — the TS type is the
  // case union, the schema stays opaque.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  paginationProfiles: {
    keyset: {
      strategy: "paginateAfterLastItem",
      requires: () => ["inputToken", "outputToken", "items"],
      itemsFallback: "",
    },
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "",
    },
  },
  // `patches/pagination.json` stamps `mode: "keyset"` on instance lists and
  // `mode: "cursor"` on snapshot lists.
  paginationProfileFor: (trait) => (trait.mode === "keyset" ? "keyset" : "cursor"),

  sourceNote: ".generated-specs (specs/spec-mirror-limrun/specs/openapi.yaml)",

  operationDecl: {
    contextType: "LimrunOpContext",
    commonErrorType: "LimrunOpError",
    serviceErrors: "LimrunServiceErrors",
    protocol: "LimrunProtocol",
    retry: "Retry.Retry",
  },

  // `effect/Redacted` is only referenced by modules with sensitive members —
  // import it exactly there.
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";`,
        )
      : code,
};

const GUEST_NAMESPACE = "com.limrun.macos";

/** The namespace of a model, read from its first shape id. */
const namespaceOf = (model: { readonly shapes?: Record<string, unknown> }): string =>
  (Object.keys(model.shapes ?? {})[0] ?? "").split("#")[0] ?? "";

const GUEST_STREAMING_EXPORTS = [
  "export {",
  "  streamExecEvents,",
  "  type ExecEvent,",
  "  type StreamExecEventsError,",
  '} from "../exec-events.ts";',
].join("\n");

const guestSpec: SdkSpec = {
  ...spec,
  sourceNote: ".generated-specs (manual-specs/macos.openapi.json)",
  operationDecl: {
    contextType: "GuestOpContext",
    commonErrorType: "GuestOpError",
    serviceErrors: "GuestServiceErrors",
    protocol: "GuestProtocol",
    retry: "Retry.Retry",
  },
  postProcess: (code) => `${spec.postProcess!(code).trimEnd()}\n\n${GUEST_STREAMING_EXPORTS}\n`,
};

const STS_NAMESPACE = "com.limrun.sts";

const stsSpec: SdkSpec = {
  ...spec,
  sourceNote: ".generated-specs (manual-specs/sts.openapi.json)",
  operationDecl: {
    contextType: "StsOpContext",
    commonErrorType: "StsOpError",
    serviceErrors: "TokenServiceErrors",
    protocol: "StsProtocol",
    retry: "Retry.Retry",
  },
};

const SIGNALING_NAMESPACE = "com.limrun.signaling";

const signalingSpec: SdkSpec = {
  ...spec,
  ...messageEmission({
    protocol: "SignalingProtocol",
    connection: "SignalingSession",
    commonErrorType: "SignalingOpError",
    from: "../signaling-protocol.ts",
    sourceNote: ".generated-specs (manual-specs/signaling.messages.json)",
  }),
};

const TUNNEL_NAMESPACE = "com.limrun.tunnel";

const tunnelSpec: SdkSpec = {
  ...spec,
  prelude: { ...JSON_PRELUDE, Blob: "S.Unknown" },
  tsPrelude: { ...TS_JSON_PRELUDE, Blob: "Uint8Array" },
  ...messageEmission({
    protocol: "TunnelProtocol",
    connection: "TunnelConnection",
    commonErrorType: "DestinationTunnelError",
    from: "../tunnel-protocol.ts",
    sourceNote: ".generated-specs (manual-specs/tunnel.messages.json)",
  }),
};

const specFor: Record<string, SdkSpec> = {
  [TUNNEL_NAMESPACE]: tunnelSpec,
  [SIGNALING_NAMESPACE]: signalingSpec,
  [GUEST_NAMESPACE]: guestSpec,
  [STS_NAMESPACE]: stsSpec,
};

runGeneratorCli({
  description: "Generate the Limrun Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  spec: (model) => specFor[namespaceOf(model)] ?? spec,
});
