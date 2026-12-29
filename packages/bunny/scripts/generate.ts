#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON models in .generated-specs into the
 * bunny.net Effect SDK.
 *
 * Input:  .generated-specs/<api>.json  (one model per API, written by
 *         scripts/convert.ts)
 * Output: src/services/<api>.ts  +  src/services/index.ts
 *
 * The APIs differ only in the protocol (host and key) and the context their
 * operations need (see src/protocol.ts). Wire member names are kept
 * verbatim (`StorageZoneId`, `videoLibraryId`), the spelling bunny.net's
 * docs use. Module files are named after the API (`origin-errors.ts`) while
 * the barrel exports them camelCased (`originErrors`).
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** `origin-errors` → `originErrors` (the barrel's export name). */
const camel = (name: string): string =>
  name
    .split(/[-_]/)
    .filter(Boolean)
    .map((s, i) => (i === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1)))
    .join("");

const STORAGE_NAMESPACE = "net.bunny.storage";

/** Model namespace → protocol const. */
const PROTOCOLS: Readonly<Record<string, string>> = {
  "net.bunny.core": "BunnyProtocol",
  "net.bunny.scripting": "BunnyProtocol",
  "net.bunny.shield": "BunnyShieldProtocol",
  "net.bunny.containers": "BunnyContainersProtocol",
  "net.bunny.database": "BunnyDatabaseProtocol",
  "net.bunny.stream": "BunnyStreamProtocol",
  "net.bunny.logging": "BunnyLoggingProtocol",
  "net.bunny.originerrors": "BunnyOriginErrorsProtocol",
  [STORAGE_NAMESPACE]: "BunnyStorageProtocol",
};

const PUBLIC_PROTOCOLS: Readonly<Record<string, string>> = {
  "net.bunny.containers": "BunnyContainersPublicProtocol",
};

const namespaceOf = (model: any): string => {
  for (const id of Object.keys(model?.shapes ?? {})) {
    const namespace = String(id).split("#")[0] ?? "";
    if (namespace in PROTOCOLS) return namespace;
  }
  throw new Error("bunny.net model with no known namespace — add it to PROTOCOLS");
};

const REGION_MEMBER = "region";

/**
 * Every Edge Storage operation takes an optional `region` member that is
 * not sent: the protocol takes it off the input and uses it as the call's
 * region, over the StorageCredentials layer (AGENTS.md rule 15).
 */
const addRegionMember = (model: any): string => {
  const shapes = model?.shapes ?? {};
  const inputs = new Set<string>();
  for (const [opId, shape] of Object.entries<any>(shapes)) {
    if (shape?.type !== "operation") continue;
    let target = shape.input?.target;
    if (target === undefined || target === "smithy.api#Unit") {
      target = `${opId}Request`;
      if (target in shapes) throw new Error(`${opId}: ${target} is taken`);
      shapes[target] = { type: "structure", members: {}, traits: { "smithy.api#input": {} } };
      shape.input = { target };
    }
    if (shapes[target]?.type !== "structure") {
      throw new Error(`${opId}: input ${target} is not a structure`);
    }
    inputs.add(target);
  }
  for (const id of inputs) {
    const members = (shapes[id].members ??= {});
    if (REGION_MEMBER in members) {
      throw new Error(`${id} already has a \`${REGION_MEMBER}\` member`);
    }
    members[REGION_MEMBER] = {
      target: "smithy.api#String",
      traits: {
        "smithy.api#documentation":
          "The storage zone's region (`de`, `uk`, `ny`, `la`, `sg`, `se`, `br`, `jh`, `syd`), which picks the host this call goes to, over the StorageCredentials layer. Not sent.",
      },
    };
  }
  return `region member on ${inputs.size} input(s)`;
};

const specFor = (model: any): SdkSpec => {
  const namespace = namespaceOf(model);
  const storage = namespace === STORAGE_NAMESPACE;
  const protocol = PROTOCOLS[namespace]!;
  const contextType = storage ? "BunnyStorageOpContext" : "BunnyOpContext";
  const publicProtocol = PUBLIC_PROTOCOLS[namespace];
  return {
    nullableTrait: NULLABLE_TRAIT,
    errorMatchersTrait: ERROR_MATCHERS_TRAIT,

    // `format: binary` members (multipart file parts) take the byte forms
    // the REST protocol's multipart encoder appends as files.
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
        // bodies; as the response's only member, the response IS the payload.
        trait: RAW_RESPONSE_TRAIT,
        binding: "rawResponse",
        pipe: "T.RawResponse()",
        rootPipe: "T.RawResponseRoot()",
      },
    ],

    // Sensitive strings (API keys, storage zone passwords): Redacted both
    // ways: decoded values arrive Redacted, and a caller sends Redacted (the
    // REST protocol unwraps).
    memberTraitPipes: {
      [SENSITIVE_TRAIT]: "T.SensitiveValue",
    },

    // Unions surface as TS type unions over an opaque schema: the protocol
    // passes union content through verbatim.
    union: ({ name, caseTargets, tsRef }) => [
      `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
      `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
    ],

    // Lists page by number (`page`; most APIs) or by cursor (Magic
    // Containers). The `smithy.api#paginated` traits in patches/*/pagination.json
    // say which, and core's default strategy follows the trait's `mode`.
    paginationProfiles: { list: { itemsFallback: "Items" } },

    sourceNote: ".generated-specs (specs/spec-mirror-bunny/specs/)",

    operationDecl: {
      contextType,
      commonErrorType: "BunnyOpError",
      serviceErrors: "BunnyServiceErrors",
      protocol,
      ...(publicProtocol === undefined
        ? {}
        : { noAuth: { protocol: publicProtocol, contextType: "BunnyPublicOpContext" } }),
      retry: "Retry.Retry",
    },

    postProcess: (code) =>
      code.includes("Redacted.Redacted<")
        ? code.replace(
            `import * as S from "@distilled.cloud/core/schema-lite";`,
            `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";`,
          )
        : code,
  };
};

runGeneratorCli({
  description: "Generate the bunny.net Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  barrelExportName: camel,
  transformModel: (model) =>
    namespaceOf(model) === STORAGE_NAMESPACE ? addRegionMember(model) : undefined,
  spec: specFor,
});
