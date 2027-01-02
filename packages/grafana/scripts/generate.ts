#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON models in .generated-specs into the Grafana
 * Effect SDK.
 *
 * Input:  .generated-specs/*.json  (written by scripts/convert.ts)
 * Output: src/services/legacy.ts (the legacy `/api` routes), one
 *         src/services/<module>_<version>.ts per stable `/apis` group version,
 *         and src/services/index.ts. What convert marks unstable (alpha and
 *         beta group versions, and the alpha search and trash operations of
 *         stable ones) goes to src/unstable-services/<module>_<version>.ts.
 *
 * The smithy→SDK compiler and CLI pipeline live in
 * `@distilled.cloud/dev/codegen`; this script is Grafana's provider spec.
 * Grafana keeps the wire's camelCase / snake_case member names on the TS
 * surface, so no member renaming or wire dictionaries appear here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const NULLABLE_TRAIT = "com.distilled.openapi#nullable";
const ERROR_MATCHERS_TRAIT = "com.distilled.openapi#errorMatchers";
const RAW_RESPONSE_TRAIT = "com.distilled.openapi#rawResponse";
const SENSITIVE_TRAIT = "smithy.api#sensitive";
/** A resource field added to a patch operation's input (see mergePatchFields). */
const MERGE_PATCH_TRAIT = "com.distilled.grafana#mergePatch";

/**
 * The `/apis` update operations take the resource's own fields, as create and
 * replace do: `updateFolder({ name, contentType, spec: { title: "New" } })`.
 * The fields come from the operation's output (the patched resource), all
 * optional and typed `T.MergePatch<…>`, so a partial object type-checks.
 * patches/<model>/patch-body-and-type.patch.json marks these operations (a
 * `contentType` of type `PatchType`) and adds the `patch` member a JSON patch
 * goes in. A path or query parameter wins a name clash. The same as
 * packages/kubernetes/scripts/generate.ts.
 */
const mergePatchFields = (model: { shapes: Record<string, any> }): string | void => {
  const shapes = model.shapes;
  let ops = 0;
  for (const def of Object.values(shapes)) {
    if (def?.type !== "operation") continue;
    const input = shapes[def.input?.target];
    const output = shapes[def.output?.target];
    if (!String(input?.members?.contentType?.target).endsWith("#PatchType")) continue;
    if (output?.type !== "structure") {
      throw new Error(`patch operation output ${def.output?.target} is not a structure`);
    }
    for (const [name, m] of Object.entries<any>(output.members ?? {})) {
      if (name in input.members) continue;
      const { "smithy.api#required": _required, ...traits } = m.traits ?? {};
      input.members[name] = { ...m, traits: { ...traits, [MERGE_PATCH_TRAIT]: {} } };
    }
    ops++;
  }
  return ops ? `added resource fields to ${ops} patch operations` : undefined;
};

/**
 * Whether a model is an `/apis` group version: its routes start with `/apis/`.
 * The legacy model's paths are relative to `/api`.
 */
const isApisModel = (model: { shapes: Record<string, any> }): boolean =>
  Object.values(model.shapes).some(
    (def) =>
      def?.type === "operation" &&
      String(def.traits?.["smithy.api#http"]?.uri).startsWith("/apis/"),
  );

/**
 * Grafana's provider spec for the shared smithy→SDK compiler. The `/apis`
 * modules use `GrafanaApisProtocol`, which fills in the namespace, so only
 * their operations need `Namespace` and can fail with
 * `NamespaceLookupFailed`.
 */
const grafanaSpec = (apis: boolean): SdkSpec => ({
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

  // Sensitive strings (tokens, passwords, API keys): the schema member carries
  // T.SensitiveValue; the protocol wraps decoded values in Redacted and unwraps
  // the Redacted values a caller sends.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  memberTsType: (m, tsRef) =>
    MERGE_PATCH_TRAIT in m.traits && !m.target.startsWith("smithy.api#")
      ? `T.MergePatch<${tsRef(m.target)}>`
      : undefined,

  // An error's member that holds one of the model's shapes has that shape's
  // type (`QueryFailed.results`); core copies the value from the body as is.
  errors: {
    field: (name, target) => {
      const type = target.split("#")[1] ?? "";
      return `  ${name}: ${JSON_PRELUDE[type] ?? `S.Unknown as any as S.Schema<${type}>`},`;
    },
  },

  // Unions surface as TS type unions over an opaque schema — the REST
  // protocol passes union content through verbatim (wire names ARE the TS
  // names for Grafana), so no runtime case discrimination is needed.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  // patches/<model>/pagination.patch.json: the `/apis` lists page by
  // `metadata.continue`.
  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "items",
    },
  },

  operationDecl: {
    contextType: apis ? "GrafanaApisOpContext" : "GrafanaOpContext",
    commonErrorType: apis ? "GrafanaApisOpError" : "GrafanaOpError",
    serviceErrors: "GrafanaServiceErrors",
    protocol: apis ? "GrafanaApisProtocol" : "GrafanaProtocol",
    retry: "Retry.Retry",
  },

  sourceNote: ".generated-specs (specs/spec-mirror-grafana)",

  // Sensitive member types reference Redacted; pull the import in when used.
  postProcess: (code) =>
    code.includes("Redacted.Redacted<")
      ? code.replace(
          `import * as S from "@distilled.cloud/core/schema-lite";\n`,
          `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";\n`,
        )
      : code,
});

runGeneratorCli({
  description: "Generate the Grafana Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  unstableOutDir: "src/unstable-services",
  // scripts/convert.ts applies patches/<model>/*.patch.json.
  patchesDir: false,
  transformModel: (model) => mergePatchFields(model),
  spec: (model) => grafanaSpec(isApisModel(model)),
});
