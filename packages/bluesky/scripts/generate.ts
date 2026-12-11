#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON models in .generated-specs into the
 * Bluesky Effect SDK.
 *
 * Input:  .generated-specs/<service>.json  (written by scripts/convert.ts)
 * Output: src/services/<service>.ts  +  src/services/index.ts
 *
 * One service module per NSID group (`bsky-feed` for `app.bsky.feed.*`,
 * `atproto-repo` for `com.atproto.repo.*`, ...). The `chat-*` services use
 * `BlueskyChatProtocol`, which forwards calls to Bluesky's chat service;
 * every other service uses `BlueskyProtocol`.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** Barrel export name of a service: `bsky-feed` -> `bskyFeed`. */
const camel = (slug: string): string =>
  slug.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());

const specFor = (protocol: string): SdkSpec => ({
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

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

  // Sensitive strings (session tokens, passwords): Redacted on the way
  // out, `string | Redacted` accepted on the way in.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : undefined,

  // A Lexicon union is told apart by the `$type` each value carries; the
  // TS type is the case union and the value passes through as sent (its
  // keys are already the TS names), so an open union's unknown types
  // arrive too.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  // An XRPC error is `{ error: "<Name>", message? }`: the name is the
  // class's tag, and the generator's default would also declare a numeric
  // `code` the API never sends.
  errors: {
    defaultFields: () => [`  message: S.String,`],
  },

  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "",
    },
  },

  sourceNote: ".generated-specs (specs/spec-mirror-bluesky/specs, Lexicon documents)",

  operationDecl: {
    contextType: "BlueskyOpContext",
    commonErrorType: "BlueskyOpError",
    serviceErrors: "BlueskyServiceErrors",
    protocol,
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
});

runGeneratorCli({
  description: "Generate the Bluesky Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  barrelExportName: camel,
  spec: (model) =>
    specFor(
      Object.keys(model.shapes).some((id) => id.startsWith("bluesky.chat_"))
        ? "BlueskyChatProtocol"
        : "BlueskyProtocol",
    ),
});
