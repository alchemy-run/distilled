#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy models from scripts/convert.ts into an Effect SDK.
 *
 * Output: src/services and src/unstable-services
 *
 * Patches apply in convert, so this script only compiles. Each service uses
 * its own protocol (see src/protocol.ts).
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { messageEmission } from "@distilled.cloud/dev/codegen/messages";
import { camel, lowerFirst } from "@distilled.cloud/dev/codegen/naming";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";
const PAGINATED_TRAIT = "smithy.api#paginated";
const KEY_DICTIONARY_TRAIT = "com.convex.protocols#keyDictionary";
const BOOLEAN_LITERAL_TRAIT = "com.convex.sync#booleanLiteral";

/** The protocol each service's operations run on, by Smithy namespace. */
const PROTOCOLS: Record<string, string> = {
  "com.convex.sync": "SyncProtocol",
  "com.convex.cli": "ConvexCliProtocol",
  "com.convex.dashboard": "ConvexCliProtocol",
  "com.convex.admin": "ConvexAdminProtocol",
  "com.convex.api": "ConvexProtocol",
  "com.convex.deployment": "ConvexDeploymentProtocol",
  "com.convex.functions": "ConvexFunctionsProtocol",
};

const protocolFor = (model: { shapes?: Record<string, unknown> }): string => {
  const namespace = Object.keys(model.shapes ?? {})[0]?.split("#")[0] ?? "";
  const protocol = PROTOCOLS[namespace];
  if (protocol === undefined) throw new Error(`No Convex protocol for namespace ${namespace}`);
  return protocol;
};

/**
 * Convex lists by cursor (`cursor`/`limit` in, `pagination.nextCursor` out).
 * The shared OpenAPI converter doesn't detect that shape, so the trait is
 * stamped here. Core's paginateCursor follows it until it comes back null.
 */
const stampPagination = (shapes: Record<string, any>) => {
  for (const shape of Object.values(shapes)) {
    if (shape?.type !== "operation" || shape.traits?.[PAGINATED_TRAIT]) continue;
    const input = shapes[shape.input?.target];
    const output = shapes[shape.output?.target];
    if (!input?.members?.cursor || !output?.members?.pagination) continue;
    shape.traits ??= {};
    shape.traits[PAGINATED_TRAIT] = {
      mode: "cursor",
      inputToken: "cursor",
      outputToken: "pagination.nextCursor",
      items: "items",
      pageSize: "limit",
    };
  }
};

/**
 * Wire names are mixed; the TS surface is camelCase. Leading underscores strip
 * first, or `camel` would capitalize the next letter ("_other" → "Other").
 */
const memberName = (n: string) => lowerFirst(camel(n.replace(/^_+/, "")));

/**
 * Union content decodes opaque (see `union` in `makeSpec`), so the protocol
 * can't rename its keys from the schema. Each member holding such a union gets
 * a key dictionary instead. It sits on the member, not the operation root, so
 * the dictionary never touches user data elsewhere in the payload.
 */
const stampUnionKeys = (shapes: Record<string, any>) => {
  for (const shape of Object.values(shapes)) {
    for (const member of Object.values<any>(shape?.members ?? {})) {
      const union = shapes[member.target];
      if (union?.type !== "union") continue;
      const dict: Record<string, string> = {};
      for (const { target } of Object.values<any>(union.members ?? {})) {
        if (shapes[target]?.type !== "structure") continue;
        for (const wire of Object.keys(shapes[target].members ?? {})) {
          const name = memberName(wire);
          if (name !== wire) dict[name] = wire;
        }
      }
      if (Object.keys(dict).length === 0) continue;
      member.traits = { ...member.traits, [KEY_DICTIONARY_TRAIT]: dict };
    }
  }
};

/** The SDK spec for one Convex service. */
const makeSpec = (protocol: string): SdkSpec => ({
  memberName,
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,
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
      // Sole output member carrying a bare (array/scalar) response body; as
      // a response's sole member, the response IS the payload. Several Convex
      // lists are bare arrays.
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],

  memberTraitPipes: {
    // Sensitive strings: Redacted-wrapped on decode by the REST protocol.
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
    [KEY_DICTIONARY_TRAIT]: "T.KeyDictionary",
  },

  // The spec's oneOf unions are plain value alternatives. Emit the TS union
  // with an opaque schema: the REST protocol passes union content through.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "items",
    },
  },

  sourceNote: ".generated-specs",

  operationDecl: {
    contextType: "ConvexOpContext",
    commonErrorType: "ConvexOpError",
    commonErrorClasses: [],
    serviceErrors: "ConvexServiceErrors",
    protocol,
    noAuth:
      protocol === "ConvexCliProtocol"
        ? { protocol: "ConvexPublicCliProtocol", contextType: "PublicCliContext" }
        : protocol === "ConvexAdminProtocol"
          ? { protocol: "ConvexDiagnosticProtocol", contextType: "DiagnosticContext" }
          : undefined,
    retry: "Retry.Retry",
  },

  // No commonErrorClasses → the default header's errors import is empty;
  // drop it rather than shipping a dead `import {} from "../errors.ts"`.
  // Sensitive member types reference Redacted; pull the import in when used.
  postProcess: (code) => {
    const withoutErrors = code.replace(/import \{\s*\} from "\.\.\/errors\.ts";\n/, "");
    return withoutErrors.includes("Redacted.Redacted<")
      ? withoutErrors.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport type * as Redacted from "effect/Redacted";\n`,
        )
      : withoutErrors;
  },
});

runGeneratorCli({
  description: "Generate the Convex Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  unstableOutDir: "src/unstable-services",
  spec: (model) => {
    const protocol = protocolFor(model);
    const spec = makeSpec(protocol);
    if (protocol === "SyncProtocol") {
      const messages = messageEmission({
        protocol,
        connection: "SyncConnection",
        commonErrorType: "SyncError",
        from: "../sync-protocol.ts",
        sourceNote: ".generated-specs (specs/spec-mirror-convex/specs/sync-protocol.ts)",
      });
      return {
        ...spec,
        ...messages,
        union: undefined,
        unionStyle: "untagged",
        // An unknown tag must not match a union member just because its fields fit.
        memberSchema: ({ target, traits }) => {
          if (BOOLEAN_LITERAL_TRAIT in traits) return `S.Literal(${traits[BOOLEAN_LITERAL_TRAIT]})`;
          const shape = model.shapes[target];
          if (shape?.type !== "enum") return;
          const keys = Object.keys(shape.members);
          if (keys.length !== 1) return;
          const value = shape.members[keys[0]!].traits?.["smithy.api#enumValue"];
          if (typeof value === "string") return `S.Literal(${JSON.stringify(value)})`;
        },
        memberTsType: ({ traits }) =>
          BOOLEAN_LITERAL_TRAIT in traits ? String(traits[BOOLEAN_LITERAL_TRAIT]) : undefined,
        postProcess: (code: string) => spec.postProcess!(messages.postProcess(code)),
      };
    }
    const shapes = (model.shapes ?? {}) as Record<string, any>;
    stampPagination(shapes);
    if (protocol === "ConvexCliProtocol" || protocol === "ConvexAdminProtocol") {
      for (const [id, shape] of Object.entries(shapes)) {
        const server = shape.traits?.["smithy.api#http"]?.server;
        if (server === undefined) continue;
        if (
          protocol !== "ConvexCliProtocol" ||
          shape.traits["smithy.api#auth"]?.length !== 0 ||
          !["auth.convex.dev", "version.convex.dev"].includes(server)
        )
          throw new Error(`${id}: unsupported Convex server ${server}`);
      }
      // Keep the case schemas for validation, including progress and completion logs.
      return { ...spec, union: undefined, unionStyle: "untagged" };
    }
    stampUnionKeys(shapes);
    return spec;
  },
});
