#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON model in .generated-specs into the Discord
 * Effect SDK.
 *
 * Input:  .generated-specs/discord.json  (written by scripts/convert.ts,
 *         already patched)
 * Output: src/services/discord.ts  +  src/services/index.ts
 *
 * The smithy→SDK compiler and CLI pipeline live in
 * `@distilled.cloud/dev/codegen`; this script is Discord's provider spec.
 *
 * Surface choices:
 *   • Wire names are the spec's own (snake_case) names — `channel_id`,
 *     `guild_id`, `message_reference` — matching Discord's docs verbatim, so
 *     no memberName mapping.
 *   • Operations export under lowerCamel of their `operationId`
 *     (`create_message` → `createMessage`), the compiler default.
 *   • No pagination profiles: Discord's list endpoints page with
 *     `before`/`after`/`limit` snowflake cursors but answer with a bare JSON
 *     array — there is no next-token in the response body to drive an
 *     auto-paginator, so the cursor params stay raw input fields.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";
/** Stamped by patches/discord/001-form-data-files.json — see that file and `memberTsType`. */
const FORM_DATA_FILE_TRAIT = "com.distilled.discord#formDataFile";

/** Discord's provider spec for the shared smithy→SDK compiler. */
const spec: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,
  // `Blob` members (multipart `files[n]` parts) take bytes; the REST
  // protocol sends each as a binary form part under its wire name.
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
      // Sole member of a synthesized wrapper for a bare array/scalar response
      // body — Discord answers most list endpoints with a naked JSON array
      // (`GET /channels/{id}/messages` → `MessageResponse[]`), so as the
      // response's only member, the response IS the payload.
      trait: RAW_RESPONSE_TRAIT,
      binding: "payload",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],

  // Sensitive strings (OAuth access/refresh tokens, lobby + partner-SDK client
  // secrets): the schema member carries T.SensitiveValue; the protocol wraps
  // decoded values in Redacted and unwraps the Redacted values a caller sends.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  // Binary multipart members (sticker/attachment/target-user uploads) stay
  // plain body members typed `File | Blob`: the REST protocol sends a binary
  // body member as a part named after the member (`file`), which is what
  // Discord reads. `T.FormDataFile()` names the part after the file instead
  // (Cloudflare's convention), and Discord answers 400 code 50046 "Invalid
  // Asset" (observed live 2026-12-17 on POST /guilds/{guild_id}/stickers).
  memberTsType: (m) => (FORM_DATA_FILE_TRAIT in m.traits ? "File | Blob" : undefined),

  // Discord's `oneOf`/`anyOf` schemas both mean "exactly one of these" (the
  // spec marks them `x-discord-union`) and the response carries only the
  // active case's keys, so the TS type is the case union and the schema
  // discriminates by key set at decode time — wire names equal the TS names
  // here, so an unmatched key set degrades to a safe passthrough.
  unionStyle: "opaque-cases",

  operationDecl: {
    contextType: "DiscordOpContext",
    commonErrorType: "DiscordOpError",
    serviceErrors: "DiscordServiceErrors",
    protocol: "DiscordProtocol",
    retry: "Retry.Retry",
  },

  sourceNote: ".generated-specs (specs/discord-api-spec)",

  // Sensitive member types reference Redacted; pull the import in when used.
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,
};

runGeneratorCli({
  description: "Generate the Discord Effect SDK from the Smithy model",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  spec: () => spec,
});
