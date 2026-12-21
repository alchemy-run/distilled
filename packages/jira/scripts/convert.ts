#!/usr/bin/env -S node --conditions=bun
/**
 * convert — Atlassian's Jira Cloud OpenAPI descriptions → Smithy JSON models
 * in .generated-specs.
 *
 * Two documents, both mirrored in `specs/spec-mirror-jira/specs/`:
 *
 * - `openapi.json`, the Jira Cloud platform REST API v3 (`/rest/api/3/...`).
 *   Its tags split the API into reference pages, not services, so it is one
 *   model and one service module, re-exported at the package root
 *   (`Jira.getIssue`).
 * - `software.json`, the Jira Software Cloud REST API (`/rest/agile/1.0/...`
 *   boards, sprints, backlogs and epics, plus the development-information
 *   routes). It is the `software` model, imported from
 *   `@distilled.cloud/jira/software`.
 *
 * Both are served from the same site and share one auth scheme and one error
 * format, so both use `JiraProtocol` and the same credentials.
 *
 * Operations the spec marks `deprecated` are left out. The Atlassian Connect
 * routes, whose `operationId`s are Java resource methods, are named in
 * `scripts/operation-names.ts`.
 *
 * Operations the spec marks `x-experimental: true` are marked
 * `smithy.api#unstable`, so generate writes them to
 * `src/unstable-services/jira.ts` (`@distilled.cloud/jira/unstable/jira`).
 *
 * Pagination and sensitive members are patches in `patches/`.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { operationNames, softwareOperationNames } from "./operation-names.ts";

/** Atlassian's experimental flag: not generally available. */
const isExperimental = (op: Record<string, any>): boolean => op["x-experimental"] === true;

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "jira",
      specPath: "specs/spec-mirror-jira/specs/openapi.json",
    },
    {
      name: "software",
      specPath: "specs/spec-mirror-jira/specs/software.json",
      options: {
        namespace: "com.atlassian.jira.software",
        serviceName: "JiraSoftware",
        operationNames: softwareOperationNames,
      },
    },
  ],
  options: {
    namespace: "com.atlassian.jira",
    serviceName: "Jira",
    skipDeprecated: true,
    operationNames,
    unstableOperation: isExperimental,
  },
});
