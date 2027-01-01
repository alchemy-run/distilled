#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn Smithy JSON models in .generated-specs into Effect SDKs.
 *
 *   machines.json    → src/services/machines.ts    FlyIoProtocol (Machines REST)
 *   sprites.json     → src/services/sprites.ts     SpritesProtocol (SpritesCredentials token)
 *   sprites-v2.json  → src/services/sprites-v2.ts  SpritesV2Protocol (Sprites 2.0 + NDJSON)
 *   mpg.json         → src/services/mpg.ts         FlyApiProtocol (api.fly.io REST)
 *
 * Patches and model stamps apply in scripts/convert.ts. Generate only
 * compiles the already-patched Smithy models. The GraphQL Query SDK
 * (src/graphql.ts) comes from scripts/generate-graphql.ts, which runs first.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { errorCategories, type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { streamMediaTypeOf } from "@distilled.cloud/dev/codegen/members";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import * as Effect from "effect/Effect";
import { generateGraphQL } from "./generate-graphql.ts";

const CORE_ERROR_CLASSES = [
  "BadRequest",
  "Conflict",
  "Forbidden",
  "GatewayTimeout",
  "NotFound",
  "SpritesNotEnabled",
  "UnprocessableEntity",
];

/** The errors declared on the service: the list `src/errors.ts` exports. */
const SERVICE_ERRORS = "FlyIoServiceErrors";

/** Every name a generated module can import from `../errors.ts`, sorted. */
const ERROR_IMPORTS = [...CORE_ERROR_CLASSES, SERVICE_ERRORS].sort();

const namespaceOf = (model: any): string => {
  for (const id of Object.keys(model.shapes ?? {})) {
    const ns = String(id).split("#")[0] ?? "";
    if (ns.startsWith("com.flyio.")) return ns;
  }
  return "com.flyio.machines";
};

const pruneCoreErrorImport = (code: string): string => {
  const importLine = `import { ${ERROR_IMPORTS.join(", ")} } from "../errors.ts";`;
  const rest = code.replace(importLine, "");
  const used = ERROR_IMPORTS.filter((n) => new RegExp(`\\b${n}\\b`).test(rest));
  return code.replace(
    importLine,
    used.length
      ? `import { ${used.join(", ")} } from "../errors.ts";`
      : `// (no status-mapped error classes referenced)`,
  );
};

const hasNoAuthOperation = (model: any): boolean =>
  Object.values(model.shapes ?? {}).some((shape: any) => {
    const auth = shape?.type === "operation" ? shape.traits?.["smithy.api#auth"] : undefined;
    return Array.isArray(auth) && auth.length === 0;
  });

const hasCategorizedError = (model: any): boolean =>
  Object.entries(model.shapes ?? {}).some(
    ([id, shape]: [string, any]) =>
      shape?.traits?.["smithy.api#error"] !== undefined &&
      !CORE_ERROR_CLASSES.includes(id.split("#")[1] ?? "") &&
      errorCategories(shape.traits).length > 0,
  );

const restSpec = (opts: {
  protocol: string;
  contextType: string;
  errorType: string;
  sourceNote: string;
  pagination?: boolean;
  /** Sprites error bodies are `oneOf` object unions; the rest are primitive. */
  unionStyle?: SdkSpec["unionStyle"];
  /** Enable core server-streaming (`API.makeStreaming`) with Sprites NDJSON framing. */
  streams?: boolean;
  traitProtocol?: { trait: string; protocol: string; framing: string };
  noAuth?: { protocol: string; contextType: string };
}): SdkSpec => ({
  unionStyle: opts.unionStyle ?? "primitive",
  ...(opts.streams || opts.traitProtocol ? { streams: true } : {}),
  nullableTrait: NULLABLE_TRAIT,
  sourceNote: opts.sourceNote,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,
  extraBindings: [
    {
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],
  memberTraitPipes: {
    "smithy.api#sensitive": "T.SensitiveValue",
  },
  errors: {
    override: ({ name }) => (CORE_ERROR_CLASSES.includes(name) ? [] : undefined),
  },
  ...(opts.pagination
    ? {
        paginationProfiles: {
          cursor: {
            strategy: "paginateCursor",
            itemsFallback: "sprites",
          },
        },
      }
    : {}),
  operationDecl: {
    contextType: opts.contextType,
    commonErrorType: opts.errorType,
    commonErrorClasses: [],
    serviceErrors: SERVICE_ERRORS,
    protocol: opts.protocol,
    retry: "Retry.Retry",
    ...(opts.noAuth ? { noAuth: opts.noAuth } : {}),
    ...(opts.traitProtocol
      ? {
          overrides: ({ op }) =>
            op.def.traits?.[opts.traitProtocol!.trait] !== undefined
              ? { protocol: opts.traitProtocol!.protocol }
              : undefined,
        }
      : {}),
    ...(opts.traitProtocol || opts.streams
      ? {
          extraConfig: (ctx) => {
            const extra: string[] = [];
            if (opts.traitProtocol && ctx.op.def.traits?.[opts.traitProtocol.trait] !== undefined) {
              extra.push(`framing: ${opts.traitProtocol.framing}`);
            }
            if (opts.streams && streamMediaTypeOf(ctx.op.def.traits) === "application/x-ndjson") {
              extra.push("framing: T.spritesNdjson");
            }
            return extra;
          },
        }
      : {}),
  },
  header: ({ hasPaginated, model }) =>
    `// AUTO-GENERATED by scripts/generate.ts from .generated-specs. Do not edit.\n` +
    `import * as S from "@distilled.cloud/core/schema-lite";\n` +
    `import * as API from "@distilled.cloud/core/api";\n` +
    (hasCategorizedError(model) ? `import * as C from "@distilled.cloud/core/category";\n` : "") +
    `import * as T from "../traits.ts";\n` +
    `import {\n` +
    `  ${opts.protocol},\n` +
    (opts.traitProtocol ? `  ${opts.traitProtocol.protocol},\n` : "") +
    (opts.noAuth && hasNoAuthOperation(model)
      ? `  ${opts.noAuth.protocol},\n  type ${opts.noAuth.contextType},\n`
      : "") +
    `  type ${opts.errorType},\n` +
    `  type ${opts.contextType},\n` +
    `} from "../protocol.ts";\n` +
    (hasPaginated && opts.pagination
      ? `import { paginateCursor } from "../pagination.ts";\n`
      : "") +
    `import { ${ERROR_IMPORTS.join(", ")} } from "../errors.ts";\n` +
    `import * as Retry from "../retry.ts";\n\n` +
    `export type { ${opts.errorType}, ${opts.contextType} };\n\n`,
  postProcess: (code) => {
    let next = pruneCoreErrorImport(code);
    if (next.includes("Redacted.Redacted<") && !next.includes('from "effect/Redacted"')) {
      next = next.replace(
        `import * as S from "@distilled.cloud/core/schema-lite";\n`,
        `import * as S from "@distilled.cloud/core/schema-lite";\n` +
          `import type * as Redacted from "effect/Redacted";\n`,
      );
    }
    return next;
  },
});

const machinesSpec = restSpec({
  protocol: "FlyIoProtocol",
  contextType: "FlyIoOpContext",
  errorType: "FlyIoOpError",
  sourceNote: ".generated-specs",
  pagination: true,
  noAuth: { protocol: "FlyIoPublicProtocol", contextType: "FlyIoPublicOpContext" },
});

runGeneratorCli({
  description: "Generate the Fly.io Effect SDK from Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  prepare: () => Effect.promise(generateGraphQL),
  barrelExportName: (resource) =>
    resource.replace(/-([a-z0-9])/gi, (_, c: string) => c.toUpperCase()),
  spec: (model) => {
    const ns = namespaceOf(model);
    if (ns === "com.flyio.sprites") {
      return restSpec({
        protocol: "SpritesProtocol",
        contextType: "SpritesOpContext",
        errorType: "SpritesOpError",
        sourceNote: ".generated-specs (sprites OpenAPI)",
        pagination: true,
        unionStyle: "untagged",
        traitProtocol: {
          trait: "com.distilled.flyio#execFrames",
          protocol: "SpritesExecProtocol",
          framing: "T.execFrames",
        },
      });
    }
    if (ns === "com.flyio.spritesV2") {
      return restSpec({
        protocol: "SpritesV2Protocol",
        contextType: "SpritesOpContext",
        errorType: "SpritesV2OpError",
        sourceNote: ".generated-specs (sprites 2.0 OpenAPI)",
        pagination: true,
        unionStyle: "untagged",
        streams: true,
      });
    }
    if (ns === "com.flyio.mpg") {
      return restSpec({
        protocol: "FlyApiProtocol",
        contextType: "FlyIoOpContext",
        errorType: "FlyIoOpError",
        sourceNote: ".generated-specs (mpg UI-EX OpenAPI)",
      });
    }
    return machinesSpec;
  },
});
