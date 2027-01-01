#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn Grafana's OpenAPI specs into Smithy 2.0 JSON models.
 *
 * Input:  specs/spec-mirror-grafana/specs/openapi3.json  (spec submodule:
 *         the legacy `/api` routes)
 *         specs/spec-mirror-grafana/specs/apis/<group>-<version>.json  (the
 *         `/apis` groups, one document per group version)
 *         patches/<model>/*.patch.json  (RFC-6902 patches to the models)
 * Output: .generated-specs/legacy.json
 *         .generated-specs/<module>[_<version>].json  (`folder`,
 *         `dashboard_v1`, `alerting_rules_v1beta1`)
 *
 * The OpenAPI→Smithy converter lives in
 * `@distilled.cloud/dev/codegen/openapi`; this script is Grafana's pipeline
 * config. `scripts/generate.ts` compiles the models into src/services and
 * src/unstable-services.
 *
 * Grafana serves every version of a group side by side, so each one is its
 * own module, named after its file (see {@link moduleOf}): every document the
 * mirror holds is converted, so a group Grafana adds needs no change here.
 * Alpha and beta versions (`v0alpha1`, `v1beta1`) are marked
 * `smithy.api#unstable` as a whole, as packages/kubernetes does, so they are
 * generated under `unstable/`. Before an `/apis` document is converted
 * ({@link preprocess}):
 *
 *   1. An operation whose body is an alpha or beta type is marked unstable,
 *      so generate writes it to src/unstable-services. The search and trash
 *      routes of stable groups take and return `search.grafana.app/v0alpha1`.
 *   2. Component names lose their Go package (`com.github.grafana…v1.Folder`
 *      → `Folder`), so shapes read `FolderSpec`. Names that would then clash
 *      keep their package (`ProvisioningResourceRef`, `SearchResourceRef`).
 *   3. A response declared as `*\/*` becomes `application/json`, which is what
 *      Grafana sends for it (`folders/{name}/counts`, `dashboards/{name}/dto`).
 *
 * After the conversion, the `namespace` path label becomes optional
 * ({@link relaxNamespace}).
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { readModel, writeModel } from "@distilled.cloud/dev/codegen/models";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { markUnstable } from "@distilled.cloud/dev/codegen/stability";

const root = path.resolve(import.meta.dirname, "..");
const APIS_DIR = "specs/spec-mirror-grafana/specs/apis";
const COMPONENT_PREFIX = "#/components/schemas/";
const HTTP_METHODS = ["get", "post", "put", "patch", "delete"] as const;

/**
 * Operation names for upstream ids that are not a verb and a noun, by module
 * and by the route below `/namespaces/{namespace}/`. Only names: a module
 * this does not list is still generated.
 */
const NAMES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  dashboard_v1: {
    "GET dashboards": "listDashboards",
    "POST dashboards/search": "searchDashboards",
    "POST dashboards/search/hybrid": "hybridSearchDashboards",
    "POST dashboards/trash": "listDashboardTrash",
  },
  dashboard_v2: {
    "GET dashboards": "listDashboards",
    "POST dashboards/search": "searchDashboards",
    "POST dashboards/search/hybrid": "hybridSearchDashboards",
    "POST dashboards/trash": "listDashboardTrash",
    "GET variables": "listVariables",
    "DELETE variables": "deleteVariableCollection",
    "POST variables/search": "searchVariables",
  },
  folder: {
    "GET folders": "listFolders",
    "POST folders/search": "searchFolders",
    "POST folders/search/hybrid": "hybridSearchFolders",
  },
  playlist: {
    "GET playlists": "listPlaylists",
    "DELETE playlists": "deletePlaylistCollection",
    "POST playlists/search": "searchPlaylists",
  },
  preferences: {
    "GET preferences/merged": "getMergedPreferences",
  },
  alerting_notifications_v1beta1: {
    "GET configs": "listConfigs",
    "DELETE configs": "deleteConfigCollection",
    "POST configs/search": "searchConfigs",
    "GET inhibitionrules": "listInhibitionRules",
    "DELETE inhibitionrules": "deleteInhibitionRuleCollection",
    "POST inhibitionrules/search": "searchInhibitionRules",
    "GET receivers": "listReceivers",
    "DELETE receivers": "deleteReceiverCollection",
    "POST receivers/search": "searchReceivers",
    "GET routingtrees": "listRoutingTrees",
    "DELETE routingtrees": "deleteRoutingTreeCollection",
    "POST routingtrees/search": "searchRoutingTrees",
    "GET templategroups": "listTemplateGroups",
    "DELETE templategroups": "deleteTemplateGroupCollection",
    "POST templategroups/search": "searchTemplateGroups",
    "GET timeintervals": "listTimeIntervals",
    "DELETE timeintervals": "deleteTimeIntervalCollection",
    "POST timeintervals/search": "searchTimeIntervals",
    "GET integrationtypeschemas": "listIntegrationTypeSchemas",
  },
  alerting_rules_v1beta1: {
    "GET alertrules": "listAlertRules",
    "DELETE alertrules": "deleteAlertRuleCollection",
    "POST alertrules/search": "searchAlertRules",
    "GET recordingrules": "listRecordingRules",
    "DELETE recordingrules": "deleteRecordingRuleCollection",
    "POST recordingrules/search": "searchRecordingRules",
    "GET rulesequences": "listRuleSequences",
    "DELETE rulesequences": "deleteRuleSequenceCollection",
    "POST rulesequences/search": "searchRuleSequences",
  },
};

/** `<group>-<version>.json`, as the mirror names each document. */
const SPEC_FILE = /^([a-z0-9.-]+)-(v\d+(?:[a-z]+\d+)?)\.json$/;
/** A Kubernetes-style alpha or beta version, `v0alpha1` or `v1beta1`. */
const PREVIEW_VERSION = /^v\d+(?:alpha|beta)\d+$/;

interface Api {
  /** The API group, `rules.alerting.grafana.app`. */
  readonly group: string;
  readonly version: string;
  /** The file in the mirror's `specs/apis`. */
  readonly file: string;
  /** The module of the group, `alerting_rules` (see {@link moduleOf}). */
  readonly module: string;
  /** The model and module name, `folder` or `alerting_rules_v1beta1`. */
  readonly name: string;
  /** The group without `.grafana.app`, `rules.alerting`. */
  readonly short: string;
}

/**
 * The module of a group, from its name without `.grafana.app` and read from
 * the broadest part, so `rules.alerting` is `alerting_rules` and sorts with
 * the other alerting groups.
 */
const moduleOf = (short: string): string =>
  short
    .split(".")
    .reverse()
    .join("_")
    .replace(/[^a-z0-9_]/g, "_");

const apisDir = resolveSpecPath(root, APIS_DIR);
if (!fs.existsSync(apisDir)) {
  throw new Error(
    `${APIS_DIR} is missing: move the mirror pin to a commit that has it (pnpm --filter @distilled.cloud/grafana run specs:update)`,
  );
}

/** Every `/apis` group version the mirror holds. */
const SPEC_FILES = fs
  .readdirSync(apisDir)
  .sort()
  .flatMap((file) => {
    const [, group, version] = SPEC_FILE.exec(file) ?? [];
    return group === undefined || version === undefined ? [] : [{ file, group, version }];
  });

const stableVersions = (group: string): number =>
  SPEC_FILES.filter((f) => f.group === group && !PREVIEW_VERSION.test(f.version)).length;

const APIS: readonly Api[] = SPEC_FILES.map(({ file, group, version }): Api => {
  const short = group.replace(/\.grafana\.app$/, "");
  const module = moduleOf(short);
  const versioned = PREVIEW_VERSION.test(version) || stableVersions(group) > 1;
  return {
    group,
    version,
    file,
    module,
    name: versioned ? `${module}_${version}` : module,
    short: short.replace(/[^a-z0-9.]/g, "_"),
  };
});

const pascal = (name: string): string =>
  name
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

const operationNames = ({ group, version, name }: Api): Record<string, string> =>
  Object.fromEntries(
    Object.entries(NAMES[name] ?? {}).map(([route, opName]) => {
      const [method, resource] = route.split(" ");
      return [`${method} /apis/${group}/${version}/namespaces/{namespace}/${resource}`, opName];
    }),
  );

const walk = (node: unknown, visit: (obj: Record<string, any>) => void): void => {
  if (Array.isArray(node)) {
    for (const item of node) walk(item, visit);
  } else if (node !== null && typeof node === "object") {
    visit(node as Record<string, any>);
    for (const value of Object.values(node)) walk(value, visit);
  }
};

/** Whether a body's own type is alpha or beta (`….search.v0alpha1.SearchQuery`). */
const isPreview = (body: any): boolean =>
  Object.values<any>(body?.content ?? {}).some((media) =>
    PREVIEW_VERSION.test(
      String(media.schema?.$ref ?? "")
        .split(".")
        .at(-2) ?? "",
    ),
  );

/** The Smithy name of each component: its name without its Go package. */
const shortNames = (names: readonly string[], title: string): Map<string, string> => {
  const last = (name: string): string => name.slice(name.lastIndexOf(".") + 1);
  // `….provisioning.v1beta1.ResourceRef` → `ProvisioningResourceRef`
  const withPackage = (name: string): string => {
    const parts = name.split(".");
    return pascal(parts.at(-3) ?? "") + last(name);
  };
  const count = (pick: (name: string) => string) => {
    const counts = new Map<string, number>();
    for (const name of names) counts.set(pick(name), (counts.get(pick(name)) ?? 0) + 1);
    return counts;
  };
  const lastCounts = count(last);
  const result = new Map(
    names.map((name) => [name, lastCounts.get(last(name))! > 1 ? withPackage(name) : last(name)]),
  );
  if (new Set(result.values()).size !== names.length) {
    throw new Error(`${title}: two components have the same name without their package`);
  }
  return result;
};

const preprocess = (spec: any): void => {
  // Marked here, not in `unstableOperation`: the renaming below drops the Go
  // package, and with it the version `isPreview` reads, from every `$ref`
  // before the converter asks `unstableOperation`.
  for (const item of Object.values<any>(spec.paths)) {
    for (const method of HTTP_METHODS) {
      const op = item[method];
      if (op && [op.requestBody, ...Object.values(op.responses ?? {})].some(isPreview)) {
        op["x-unstable"] = true;
      }
    }
  }
  const schemas: Record<string, unknown> = spec.components?.schemas ?? {};
  const names = shortNames(Object.keys(schemas), spec.info?.title);
  spec.components = {
    ...spec.components,
    schemas: Object.fromEntries(
      Object.entries(schemas).map(([name, schema]) => [names.get(name)!, schema]),
    ),
  };
  walk(spec.paths, (obj) => {
    const anyType = obj.content?.["*/*"];
    if (anyType !== undefined) obj.content = { "application/json": anyType };
  });
  walk(spec, (obj) => {
    if (typeof obj.$ref === "string" && obj.$ref.startsWith(COMPONENT_PREFIX)) {
      const name = names.get(obj.$ref.slice(COMPONENT_PREFIX.length));
      if (name !== undefined) obj.$ref = COMPONENT_PREFIX + name;
    }
  });
};

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "legacy",
      specPath: "specs/spec-mirror-grafana/specs/openapi3.json",
      // The Prometheus rule import routes take their data source, folder and
      // pause flags as `X-Grafana-Alerting-*` headers, which are per-call
      // inputs. No other route that convert keeps declares a header.
      options: { headerParams: true },
    },
    ...APIS.map((api) => ({
      name: api.name,
      specPath: `${APIS_DIR}/${api.file}`,
      preprocess,
      options: {
        namespace: `com.grafana.${api.short}.${api.version}`,
        serviceName: `Grafana${pascal(api.module)}${pascal(api.version)}`,
        operationNames: operationNames(api),
        unstableOperation: (op: Record<string, unknown>) => op["x-unstable"] === true,
      },
    })),
  ],
  finalize: false,
  options: {
    namespace: "com.grafana.api",
    serviceName: "Grafana",
    skipDeprecated: true,
  },
});

/** The `namespace` path label → an optional member, as packages/scaleway's `relaxLocality` does. */
const relaxNamespace = (model: any, inputShape: string | undefined): number => {
  const member = inputShape ? model.shapes[inputShape]?.members?.namespace : undefined;
  if (member?.traits?.["smithy.api#httpLabel"] === undefined) return 0;
  if (member.traits["smithy.api#required"] === undefined) return 0;
  delete member.traits["smithy.api#required"];
  return 1;
};

let relaxedLabels = 0;
for (const api of APIS) {
  const modelPath = path.join(root, ".generated-specs", `${api.name}.json`);
  const model = readModel(modelPath);
  for (const shape of Object.values<any>(model.shapes)) {
    if (shape.type !== "operation") continue;
    relaxedLabels += relaxNamespace(model, shape.input?.target);
  }
  if (PREVIEW_VERSION.test(api.version)) markUnstable(model);
  writeModel(modelPath, model);
}
console.log(`🔗 ${relaxedLabels} namespace label(s) made optional`);

await finalizeConvert({ root });
