#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn the ClawHub OpenAPI 3.1 spec into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-clawhub/specs/openapi.json  (spec submodule)
 * Output: .generated-specs/clawhub.json
 *
 * The upstream document omits operationIds on all 34 operations, so every
 * route is given a stable verbNoun name via `operationNames`. `headerParams`
 * exposes `If-None-Match` and `If-Modified-Since` on the templates feed,
 * `responseHeaders` surfaces `ETag`, `Last-Modified`, and `Cache-Control` on
 * those responses, and `binaryTypes` turns `format: binary` downloads into
 * streaming `BinaryStream` outputs.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "clawhub",
      specPath: "specs/spec-mirror-clawhub/specs/openapi.json",
    },
  ],
  options: {
    namespace: "ai.clawhub.api",
    serviceName: "Clawhub",
    skipDeprecated: true,
    headerParams: true,
    binaryTypes: true,
    responseHeaders: ["cache-control", "etag", "last-modified"],
    statusToErrorClass: {
      "400": "BadRequest",
      "403": "Forbidden",
      "404": "NotFound",
      "409": "Conflict",
      "413": "PayloadTooLarge",
      "415": "UnsupportedMediaType",
      "422": "UnprocessableEntity",
    },
    operationNames: {
      "GET /api/v1/bundle-plugins": "listBundlePlugins",
      "GET /api/v1/code-plugins": "listCodePlugins",
      "GET /api/v1/download": "downloadSkill",
      "GET /api/v1/packages": "listPackages",
      "GET /api/v1/packages/search": "searchPackages",
      "GET /api/v1/packages/{name}": "getPackage",
      "GET /api/v1/packages/{name}/download": "downloadPackage",
      "GET /api/v1/packages/{name}/file": "getPackageFile",
      "GET /api/v1/packages/{name}/readiness": "getPackageReadiness",
      "GET /api/v1/packages/{name}/versions": "listPackageVersions",
      "GET /api/v1/packages/{name}/versions/{version}": "getPackageVersion",
      "GET /api/v1/packages/{name}/versions/{version}/artifact": "getPackageArtifact",
      "GET /api/v1/packages/{name}/versions/{version}/artifact/download": "downloadPackageArtifact",
      "GET /api/v1/packages/{name}/versions/{version}/security": "getPackageVersionSecurity",
      "GET /api/v1/plugins": "listPlugins",
      "GET /api/v1/plugins/search": "searchPlugins",
      "GET /api/v1/resolve": "resolveSkillVersion",
      "GET /api/v1/search": "searchSkills",
      "GET /api/v1/skills": "listSkills",
      "POST /api/v1/skills": "publishSkill",
      "GET /api/v1/skills/{slug}": "getSkill",
      "DELETE /api/v1/skills/{slug}": "deleteSkill",
      "GET /api/v1/skills/{slug}/file": "getSkillFile",
      "GET /api/v1/skills/{slug}/moderation": "getSkillModeration",
      "GET /api/v1/skills/{slug}/scan": "getSkillScan",
      "POST /api/v1/skills/{slug}/undelete": "undeleteSkill",
      "GET /api/v1/skills/{slug}/versions": "listSkillVersions",
      "GET /api/v1/skills/{slug}/versions/{version}": "getSkillVersion",
      "GET /api/v1/whoami": "whoami",
      "GET /api/v1/sdk-usage": "listSdkUsage",
      "GET /api/v1/sdk-usage/coverage": "listSdkUsageCoverage",
      "GET /api/v1/sdk-usage/plugin": "getPluginSdkUsage",
      "GET /api/v1/feeds/templates": "getTemplatesFeed",
      "GET /v1/feeds/templates": "getTemplatesFeedV1",
    },
  },
});
