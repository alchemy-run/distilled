#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn Convex's OpenAPI specs into Smithy JSON models.
 *
 * Uses the platform, CLI and dashboard documents in the Convex mirror.
 *
 * Each document becomes one service, because each API has its own base URL and
 * auth scheme (see src/protocol.ts). Patches live in `patches/<model>/` and
 * apply to the Smithy models here, in `finalizeConvert`.
 *
 * Convex documents almost no errors, so failures are dispatched at runtime by
 * the protocol from the status plus the `code` matchers in `patches/`.
 *
 * Management operation ids contain spaces (`create project`), so names come
 * from `operationNames`, looked up by `"METHOD path"`.
 *
 * An operation tagged `beta` is marked `smithy.api#unstable`, so generate
 * writes it to the model's module under `unstable/`.
 */

import { readFileSync } from "node:fs";
import { convertMessagesToSmithy } from "@distilled.cloud/dev/codegen/messages";
import { writeModel } from "@distilled.cloud/dev/codegen/models";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";

/** Convex's `beta` tag on an operation. */
const isBeta = (op: Record<string, any>): boolean =>
  Array.isArray(op.tags) && op.tags.includes("beta");

// The CLI and dashboard use separate API roots. Keep their routes out of the stable API.
const internal = (name: string, file: string, serviceName: string, prefix: string) => ({
  name,
  specPath: `specs/spec-mirror-convex/specs/${file}-openapi.json`,
  options: { namespace: "com.convex." + name, serviceName, unstableOperation: () => true },
  preprocess(spec: { paths: Record<string, unknown> }) {
    spec.paths = Object.fromEntries(
      Object.entries(spec.paths).map(([path, item]) => [prefix + path, item]),
    );
  },
});

const root = `${import.meta.dirname}/..`;
await runOpenApiConvert({
  root,
  specs: [
    internal("cli", "cli-management", "ConvexCli", "/api"),
    internal("dashboard", "dashboard-management", "ConvexDashboard", "/api/dashboard"),
    internal("admin", "dashboard-deployment", "ConvexAdmin", "/api"),
    {
      name: "management",
      specPath: "specs/spec-mirror-convex/specs/management-openapi.json",
      options: {
        namespace: "com.convex.api",
        serviceName: "Convex",
        operationNames: {
          "GET /deployments/{deployment_name}": "getDeployment",
          "GET /projects/{project_id}": "getProject",
          "GET /teams/{team_id_or_slug}/projects/{project_slug}": "getProjectBySlug",
          "GET /projects/{project_id}/deployment": "getProjectDeployment",
          "GET /teams/{team_id_or_slug}/projects/{project_slug}/deployment":
            "getProjectDeploymentBySlug",
          "GET /projects/{project_id}/list_deployments": "listDeployments",
          "GET /teams/{team_id}/list_deployments": "listTeamDeployments",
          "GET /teams/{team_id}/list_local_deployments": "listLocalDeployments",
          "GET /teams/{team_id}/projects": "listProjects",
          "GET /teams/{team_id}/list_project_tags": "listProjectTags",
          "GET /teams/{team_id}/list_pending_invites": "listPendingTeamInvites",
          "GET /teams/{team_id}/list_members": "listTeamMembers",
          "POST /deployments/{deployment_name}/mint_ai_gateway_jwt": "mintAiGatewayJwt",
        },
      },
    },
    {
      name: "deployment",
      specPath: "specs/spec-mirror-convex/specs/deployment-openapi.json",
      options: {
        namespace: "com.convex.deployment",
        serviceName: "ConvexDeployment",
        binaryTypes: true,
        operationNames: {
          "GET /deployment_info": "getDeploymentInfo",
          "POST /data/sync": "startDataSync",
          "GET /data/sync/{sync_id}": "getActiveSync",
          "PATCH /environment_variables": "patchEnvironmentVariables",
          "POST /imports/{id}/confirm": "confirmImportJob",
        },
      },
    },
    {
      name: "functions",
      specPath: "specs/spec-mirror-convex/specs/public-deployment-openapi.json",
      options: {
        namespace: "com.convex.functions",
        serviceName: "ConvexFunctions",
        operationNames: {
          "GET /query": "queryGet",
          "POST /query": "query",
          "POST /query_ts": "getQueryTimestamp",
          "POST /query_at_ts": "queryAtTimestamp",
          "POST /query_batch": "queryBatch",
          "POST /mutation": "mutation",
          "POST /action": "action",
          "POST /function": "runFunction",
          "POST /run/{*functionIdentifier}": "runFunctionByPath",
        },
      },
    },
  ],
  options: {
    namespace: "com.convex.api",
    serviceName: "Convex",
    statusToErrorClass: {},
    defaultErrorStatuses: ["401", "429", "500", "502", "503", "504"],
    skipDeprecated: true,
    unstableOperation: isBeta,
  },
});

// The bundler imports generated services through the package wildcard. Keep the
// message module distinct from the session exported at `unstable/sync`.
const sync = readFileSync(root + "/manual-specs/sync.messages.json", "utf8");
writeModel(
  root + "/.generated-specs/syncMessages.json",
  convertMessagesToSmithy(JSON.parse(sync), {
    namespace: "com.convex.sync",
    serviceName: "ConvexSync",
    unstableOperation: () => true,
  }),
);
await finalizeConvert({ root, include: (resource) => resource === "syncMessages" });
