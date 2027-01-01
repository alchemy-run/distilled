#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn the SurrealDB platform API's OpenAPI document into a Smithy
 * 2.0 JSON model of the SurrealDB Cloud management API.
 *
 * Input:  specs/spec-mirror-surrealdb-cloud/specs/public.yaml  (spec
 *         submodule: the document `api.surrealdb.com` serves at
 *         `/openapi/public.yaml`, YAML, mirrored verbatim)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/cloud.json
 *
 * SCOPE. The document describes every public API of `api.surrealdb.com`. The
 * SDK holds the part that manages infrastructure:
 *
 *   1. Tags: `Cloud` and `Cloud v2` are the SurrealDB Cloud API. The other
 *      tags are separate products ({@link OTHER_PRODUCTS}). A tag this script
 *      does not know fails the conversion, so a new product is never dropped
 *      in silence.
 *   2. Within Cloud, whole areas are left out, each with its reason
 *      ({@link OUT_OF_SCOPE}): billing, Agent Memory contexts, enterprise
 *      administration and the dashboard's own routes. Everything else is
 *      generated, so an operation SurrealDB adds to clusters, instances or
 *      organizations joins the SDK without an edit here.
 *
 * The two Cloud tags are one API on one path prefix, and they split the
 * resources between them: `Cloud` has dedicated instances and organizations,
 * `Cloud v2` has clusters (Earth and other products). They are one service
 * here. Both read an instance; see the README for how the two reads differ.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { parse } from "yaml";

const CLOUD_TAGS = new Set(["Cloud", "Cloud v2"]);

/** Tags of the other products `api.surrealdb.com` serves. */
const OTHER_PRODUCTS = new Set([
  "Accounts",
  "Experience",
  "University",
  "Cloud Support",
  "Cloud Support Tickets",
  "Support Help Center",
  "Licensing",
  "User Content CDN Management",
]);

/** Cloud areas that are not generated: a `METHOD /path` pattern and the reason. */
const OUT_OF_SCOPE: ReadonlyArray<{ readonly reason: string; readonly routes: RegExp }> = [
  {
    reason: "billing, plans, spend and marketplace terms",
    routes:
      /\/(billing|billing\/invoices|billing\/coupons|coupon|payment|payment\/url|plan|spend|support_plans|billingcountries|instance_cost|tc-pp)$|^(POST|DELETE) .*\/earth\/subscription$|\/organizations\/\{orgID\}\/usage$/,
  },
  {
    reason: "Agent Memory (Spectron) contexts, an application API on top of a cluster",
    routes: /\/(spectron_|context_regions$)|\/clusters\/\{clusterID\}\/contexts$/,
  },
  {
    reason: "enterprise administration (teams, SSO, SCIM, grants)",
    routes: /\/(enterprises|enterprise_grants|enterprise_members)(\/|$)/,
  },
  {
    reason: "the dashboard's onboarding, notices, avatars and the signed-in user's own account",
    routes:
      /\/(message|avatar)$|\/user\/(form|referrals|invitations|terms-accepted)(\/|$)|^PATCH .*\/user\/profile$/,
  },
];

const METHODS = ["get", "post", "put", "patch", "delete"] as const;

/** Keep the operations in scope, and report what was left out. */
const selectScope = (spec: any): void => {
  const left = new Map(OUT_OF_SCOPE.map(({ reason }) => [reason, 0]));
  let otherProducts = 0;
  for (const [route, item] of Object.entries<any>(spec.paths ?? {})) {
    for (const method of METHODS) {
      const op = item[method];
      if (op === undefined) continue;
      const tag: string | undefined = op.tags?.[0];
      if (tag === undefined || !(CLOUD_TAGS.has(tag) || OTHER_PRODUCTS.has(tag))) {
        throw new Error(
          `${method.toUpperCase()} ${route}: unknown tag "${tag}" — add it to CLOUD_TAGS or OTHER_PRODUCTS`,
        );
      }
      if (!CLOUD_TAGS.has(tag)) {
        otherProducts++;
        delete item[method];
        continue;
      }
      const area = OUT_OF_SCOPE.find(({ routes }) =>
        routes.test(`${method.toUpperCase()} ${route}`),
      );
      if (area !== undefined) {
        left.set(area.reason, left.get(area.reason)! + 1);
        delete item[method];
      }
    }
    if (!METHODS.some((method) => item[method] !== undefined)) delete spec.paths[route];
  }
  for (const [reason, count] of left) {
    if (count === 0) throw new Error(`OUT_OF_SCOPE matches no route any more: ${reason}`);
    console.log(`   left out ${count}: ${reason}`);
  }
  console.log(`   left out ${otherProducts}: other products of api.surrealdb.com`);
};

/**
 * Every Cloud operationId is `cloud` + a verb-first name. The prefix goes,
 * and the ids that read a collection with `Get` become `list*`, the name the
 * SDKs give a list.
 */
const NAMES: Readonly<Record<string, string>> = {
  cloudGetRegions: "listRegions",
  cloudGetInstanceVersions: "listInstanceVersions",
  cloudGetInstanceTypes: "listInstanceTypes",
  cloudGetStorageInstanceTypes: "listStorageInstanceTypes",
  cloudGetOrganizations: "listOrganizations",
  cloudGetOrganizationRoles: "listOrganizationRoles",
  cloudGetMyOrganizationPermissions: "listMyOrganizationPermissions",
  cloudGetOrganizationMembers: "listOrganizationMembers",
  cloudGetOrganizationInvitations: "listOrganizationInvitations",
  cloudGetInstances: "listInstances",
  // Trades a refresh token for a new session; `refresh` alone does not say so.
  cloudRefresh: "refreshSession",
};

const operationName = (operationId: string): string | undefined => {
  if (NAMES[operationId] !== undefined) return NAMES[operationId];
  const name = /^cloud([A-Z]\w*)$/.exec(operationId)?.[1];
  return name === undefined ? undefined : name.charAt(0).toLowerCase() + name.slice(1);
};

/** A rename whose operationId is gone stops applying; fail so the table is pruned. */
const checkNames = (spec: any): void => {
  const ids = new Set(
    Object.values<any>(spec.paths).flatMap((item) =>
      METHODS.map((method) => item[method]?.operationId),
    ),
  );
  const stale = Object.keys(NAMES).filter((id) => !ids.has(id));
  if (stale.length > 0) throw new Error(`NAMES names operations not in the spec: ${stale.join()}`);
};

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  parse: (text) => parse(text),
  specs: [
    {
      name: "cloud",
      specPath: "specs/spec-mirror-surrealdb-cloud/specs/public.yaml",
      preprocess: (spec: any) => {
        selectScope(spec);
        checkNames(spec);
      },
    },
  ],
  options: {
    namespace: "com.surrealdb.cloud",
    serviceName: "SurrealdbCloud",
    skipDeprecated: true,
    operationNames: operationName,
    // A change to an instance is asynchronous: it answers `202` with the
    // instance, and a delete answers `202` too.
    successStatuses: ["200", "201", "202", "204"],
    statusToErrorClass: {
      "400": "BadRequest",
      "403": "Forbidden",
      "404": "NotFound",
      "409": "Conflict",
      "422": "UnprocessableEntity",
    },
    // `core`'s status classes cover these on every operation.
    defaultErrorStatuses: ["401", "429", "500", "502", "503"],
  },
});
