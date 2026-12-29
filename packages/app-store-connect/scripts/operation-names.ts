/**
 * Operation names. Apple's ids are regular, `<resource>_<verb>` or
 * `<resource>_<relationship>_<verb>`, so one rule per verb names them all:
 *
 * | Apple                                   | SDK                       |
 * | --------------------------------------- | ------------------------- |
 * | `apps_getCollection`                    | `listApps`                |
 * | `apps_getInstance`                      | `getApp`                  |
 * | `apps_builds_getToManyRelated`          | `listAppBuilds`           |
 * | `apps_builds_getToManyRelationship`     | `listAppBuildLinkages`    |
 * | `builds_app_getToOneRelationship`       | `getBuildAppLinkage`      |
 * | `betaGroups_builds_createToManyRelationship`  | `addBetaGroupBuilds`     |
 * | `betaGroups_builds_deleteToManyRelationship`  | `removeBetaGroupBuilds`  |
 *
 * "Linkage" is JSON:API's (and Apple's schemas') word for a `{ type, id }`
 * reference to a related resource.
 */

import { singularize } from "@distilled.cloud/dev/codegen/rewrite-operation-ids";

const upperFirst = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Plurals that Distilled's cautious `singularize` leaves alone or cuts short. */
const SINGULARS: Readonly<Record<string, string>> = {
  Deltas: "Delta",
  Ids: "Id",
  Infos: "Info",
  Sizes: "Size",
  Videos: "Video",
};

/** `appCategories` → `AppCategory`, `bundleIds` → `BundleId`, `inAppPurchasesV2` → `InAppPurchaseV2`. */
export const singular = (resource: string): string => {
  const [, name, version] = /^(.*?)(V\d+)?$/.exec(resource)!;
  const [, head, last] = /^(.*?)([A-Z]?[a-z]+)$/.exec(name!) ?? [undefined, "", name!];
  const word = SINGULARS[upperFirst(last!)] ?? singularize(last!);
  return upperFirst(`${head}${word}${version ?? ""}`);
};

const ONE: Readonly<Record<string, (resource: string) => string>> = {
  getCollection: (r) => `list${upperFirst(r)}`,
  getInstance: (r) => `get${singular(r)}`,
  createInstance: (r) => `create${singular(r)}`,
  updateInstance: (r) => `update${singular(r)}`,
  deleteInstance: (r) => `delete${singular(r)}`,
};

const RELATED: Readonly<Record<string, (resource: string, relationship: string) => string>> = {
  getToManyRelated: (r, x) => `list${singular(r)}${upperFirst(x)}`,
  getToOneRelated: (r, x) => `get${singular(r)}${upperFirst(x)}`,
  getToManyRelationship: (r, x) => `list${singular(r)}${singular(x)}Linkages`,
  getToOneRelationship: (r, x) => `get${singular(r)}${upperFirst(x)}Linkage`,
  createToManyRelationship: (r, x) => `add${singular(r)}${upperFirst(x)}`,
  deleteToManyRelationship: (r, x) => `remove${singular(r)}${upperFirst(x)}`,
  replaceToManyRelationship: (r, x) => `replace${singular(r)}${upperFirst(x)}`,
  updateToOneRelationship: (r, x) => `set${singular(r)}${upperFirst(x)}`,
  getMetrics: (r, x) => `get${singular(r)}${upperFirst(x)}Metrics`,
};

/** The SDK name of an upstream operation id. Throws on an id the rules don't cover. */
export const operationName = (operationId: string): string => {
  const parts = operationId.split("_");
  const verb = parts.at(-1)!;
  const name =
    parts.length === 2
      ? ONE[verb]?.(parts[0]!)
      : parts.length === 3
        ? RELATED[verb]?.(parts[0]!, parts[1]!)
        : undefined;
  if (name === undefined) {
    throw new Error(
      `no naming rule for operation id "${operationId}": add one to scripts/operation-names.ts`,
    );
  }
  return name;
};
