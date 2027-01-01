#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Agent37 documentation → Smithy JSON models in
 * .generated-specs.
 *
 * Input:  specs/spec-mirror-agent37/specs/_manifest.json  (+ the pages beside
 *         it)
 *         patches/<model>/*.json  (RFC-6902 patches to the Smithy models)
 * Output: .generated-specs/sandbox.json  the Sandbox API (control plane),
 *                                        https://api.agent37.com
 *         .generated-specs/agent.json    the Agent API,
 *                                        https://{instanceId}.agent37.app
 *
 * Agent37 publishes no OpenAPI document. The spec mirror saves the Markdown
 * twin of every documentation page, and `docs-to-openapi.ts` reads them into
 * one OpenAPI document per plane (see that file for how each page is read);
 * the shared OpenAPI → Smithy conversion takes it from there.
 *
 * This file holds what no page gives. First the names: {@link OPERATIONS}
 * names every operation by its method and route, {@link SCHEMAS} names the
 * schemas that deserve one by where the pages describe them, and
 * {@link STREAMS} names the union of an event table. An operation of the
 * pages with no name here, or a name here with no operation or schema behind
 * it, fails the run.
 *
 * Then the roots. The converter keeps only the schemas an operation reaches.
 * Schemas the SDK still needs, {@link TYPE_ROOTS}, convert as synthetic POST
 * operations whose request body is the schema, as in packages/resend and
 * packages/github; the operations are then dropped and `<Name>Request` is
 * renamed `<Name>`. One root is a schema written here and not read from a
 * page: `AgentStreamEvents`, the list of events that
 * patches/agent/streaming.json makes the output of the streaming operations.
 *
 * What the pages state in prose alone, and where they are wrong, is a patch
 * on the converted models under `patches/<model>/`, applied by the
 * finalizeConvert at the end. An operation the pages show no answer for
 * needs one from a patch: the run fails if it still has none after them.
 */

import * as path from "node:path";
import { clearModels, readModel, writeModel } from "@distilled.cloud/dev/codegen/models";
import {
  convertOpenApiToSmithy,
  type OpenApiConvertOptions,
} from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { docsToOpenApi, type DocsNames, type Plane } from "./docs-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = "specs/spec-mirror-agent37/specs/_manifest.json";
const outDir = path.join(root, ".generated-specs");

/** Every operation, by method and route. The route's labels name its path members. */
const OPERATIONS: DocsNames["operations"] = {
  "POST /v1/signup": "signup",
  "GET /v1/billing": "getBilling",
  "POST /v1/billing/top-up": "createBillingTopUp",
  "GET /v1/usage": "getUsage",
  "GET /v1/members": "listMembers",
  "POST /v1/members": "inviteMember",
  "DELETE /v1/members/{id}": "removeMember",
  "POST /v1/feedback": "sendFeedback",
  "POST /v1/responses": "createResponse",
  "GET /v1/responses/{id}/stream": "streamResponse",
  "POST /v1/responses/{id}/cancel": "cancelResponse",
  "GET /v1/sessions": "listSessions",
  "GET /v1/sessions/{id}": "getSession",
  "PATCH /v1/sessions/{id}": "renameSession",
  "DELETE /v1/sessions/{id}": "deleteSession",
  "GET /v1/models": "listModels",
  "GET /v1/files": "listFiles",
  "DELETE /v1/files": "deleteFile",
  "PATCH /v1/files": "moveFile",
  "GET /v1/files/content": "readFile",
  "PUT /v1/files/content": "writeFile",
  "GET /v1/files/archive": "downloadArchive",
  "POST /v1/files/dir": "createDirectory",
  "GET /v1/health": "getHealth",
  "GET /v1/version": "getVersion",
  "GET /v1/instances/{id}/crons": "listInstanceCrons",
  "POST /v1/instances/{id}/crons": "createInstanceCron",
  "GET /v1/instances/{id}/crons/{cronId}": "getInstanceCron",
  "PATCH /v1/instances/{id}/crons/{cronId}": "editInstanceCron",
  "DELETE /v1/instances/{id}/crons/{cronId}": "deleteInstanceCron",
  "POST /v1/instances/{id}/crons/{cronId}/run": "runInstanceCron",
  "GET /v1/instances/{id}/crons/{cronId}/runs": "listInstanceCronRuns",
  "GET /v1/instances/{id}/integrations/toolkits": "listInstanceIntegrationToolkits",
  "POST /v1/instances/{id}/integrations/connect": "connectInstanceIntegration",
  "GET /v1/instances/{id}/integrations/connections": "listInstanceIntegrationConnections",
  "DELETE /v1/instances/{id}/integrations/connections/{connectedAccountId}":
    "deleteInstanceIntegrationConnection",
  "POST /v1/instances/{id}/exec": "execInstance",
  "GET /v1/instances/{id}/logs": "getInstanceLogs",
  "GET /v1/instances/{id}/metrics": "getInstanceMetrics",
  "GET /v1/instances/{id}/events": "listInstanceEvents",
  "POST /v1/instances/{id}/signed-url": "createInstanceSignedUrl",
  "POST /v1/instances/{id}/signed-url/revoke": "revokeInstanceSignedUrl",
  "GET /v1/instances/{id}/public-ports": "listInstancePublicPorts",
  "POST /v1/instances/{id}/public-ports": "createInstancePublicPort",
  "DELETE /v1/instances/{id}/public-ports/{port}": "deleteInstancePublicPort",
  "GET /v1/instances/{id}/budget": "getInstanceBudget",
  "PATCH /v1/instances/{id}/budget": "setInstanceBudget",
  "POST /v1/instances/{id}/budget/top-up": "topUpInstanceBudget",
  "GET /v1/instances/{id}/usage": "getInstanceUsage",
  "POST /v1/instances": "createInstance",
  "GET /v1/instances": "listInstances",
  "GET /v1/instances/{id}": "getInstance",
  "PATCH /v1/instances/{id}": "editInstance",
  "DELETE /v1/instances/{id}": "deleteInstance",
  "POST /v1/instances/{id}/stop": "stopInstance",
  "POST /v1/instances/{id}/start": "startInstance",
  "POST /v1/instances/{id}/sleep": "sleepInstance",
  "POST /v1/instances/{id}/restart": "restartInstance",
  "POST /v1/instances/{id}/update": "updateInstance",
  "POST /v1/instances/{id}/resize": "resizeInstance",
  "POST /v1/instances/{id}/fork": "forkInstance",
  "POST /v1/instances/{id}/snapshot": "snapshotInstance",
  "GET /v1/instances/{id}/backups": "listInstanceBackups",
  "POST /v1/instances/{id}/backups": "createInstanceBackup",
  "POST /v1/instances/{id}/restore": "restoreInstance",
  "GET /v1/templates": "listTemplates",
  "POST /v1/templates": "createTemplate",
  "GET /v1/templates/{name}": "getTemplate",
  "PATCH /v1/templates/{name}": "updateTemplate",
  "DELETE /v1/templates/{name}": "deleteTemplate",
  "POST /v1/template-builds": "createTemplateBuild",
  "POST /v1/template-builds/{id}/start": "startTemplateBuild",
  "GET /v1/template-builds/{id}": "getTemplateBuild",
  "GET /v1/template-builds/{id}/logs": "getTemplateBuildLogs",
  "POST /v1/domains": "createDomain",
  "GET /v1/domains": "listDomains",
  "POST /v1/domains/{domain}/verify": "verifyDomain",
  "GET /v1/domains/{domain}": "getDomain",
  "DELETE /v1/domains/{domain}": "deleteDomain",
  "POST /v1/ssh-keys": "createSshKey",
  "GET /v1/ssh-keys": "listSshKeys",
  "DELETE /v1/ssh-keys/{id}": "deleteSshKey",
  "POST /v1/webhooks": "createWebhook",
  "GET /v1/webhooks": "listWebhooks",
  "DELETE /v1/webhooks/{id}": "deleteWebhook",
};

/**
 * The schemas with a name of their own, by where the pages describe them: an
 * object section (`page` or `page#section`) or an operation's request or
 * response, then the way down from it (`.member`, `[]` for a list's items,
 * `{}` for a map's values, `|n` for the nth arm of a union). Places given one
 * name are one schema.
 */
const SCHEMAS: DocsNames["schemas"] = {
  "budgets#the-budget-object": "InstanceBudget",
  "crons#the-cron-object": "Cron",
  "files#the-file-entry": "AgentFileEntry",
  "instances/object": "Instance",
  "instances/object.network": "InstanceNetwork",
  "instances/object.network|1": "InstanceNetworkAllowList",
  "instances/object.public_ports[]": "InstancePublicPort",
  "instances/object.resources": "InstanceResources",
  "instances/object.status_reason": "InstanceStatusReason",
  "sessions#the-session-object": "AgentSession",
  "streaming#events response.completed.context": "AgentContext",
  "streaming#events response.completed.usage": "AgentUsage",
  "streaming#events response.failed.error": "AgentResponseError",
  "templates#the-template-object": "Template",
  "templates#the-template-object.revisions[]": "TemplateRevision",
  "webhooks#the-event": "WebhookEvent",
  "webhooks#the-event.data.status_reason": "InstanceStatusReason",
  "GET /v1/billing response": "Billing",
  "GET /v1/billing response.auto_top_up": "BillingAutoTopUp",
  "POST /v1/domains response": "Domain",
  "POST /v1/domains response.dns": "DomainDns",
  "GET /v1/health response": "AgentHealth",
  "POST /v1/instances request.budget": "CreateInstanceBudget",
  "POST /v1/instances request.network": "InstanceNetwork",
  "POST /v1/instances request.network|1": "InstanceNetworkAllowList",
  "POST /v1/instances request.public_ports[]": "InstancePublicPortSpec",
  "POST /v1/instances request.resources": "InstanceResourcesRequest",
  "PATCH /v1/instances/{id} request.network": "InstanceNetwork",
  "PATCH /v1/instances/{id} request.network|1": "InstanceNetworkAllowList",
  "GET /v1/instances/{id}/backups response.data[]": "InstanceBackup",
  "POST /v1/instances/{id}/backups response": "InstanceBackup",
  "GET /v1/instances/{id}/crons response.data[]": "Cron",
  "POST /v1/instances/{id}/crons response": "Cron",
  "GET /v1/instances/{id}/crons/{cronId}/runs response.data[]": "CronRun",
  "GET /v1/instances/{id}/events response.events[]": "InstanceEvent",
  "POST /v1/instances/{id}/fork request.resources": "InstanceResourcesRequest",
  "GET /v1/instances/{id}/integrations/connections response.connections[]": "IntegrationConnection",
  "GET /v1/instances/{id}/integrations/toolkits response.items[]": "IntegrationToolkit",
  "GET /v1/instances/{id}/logs response.health": "InstanceHealth",
  "GET /v1/instances/{id}/logs response.health.resource_verdict": "InstanceResourceVerdict",
  "GET /v1/instances/{id}/logs response.health.resource_verdict.cpu": "InstanceResourcePressure",
  "GET /v1/instances/{id}/logs response.health.resource_verdict.disk": "InstanceResourcePressure",
  "GET /v1/instances/{id}/logs response.health.resource_verdict.memory": "InstanceResourcePressure",
  "GET /v1/instances/{id}/logs response.health.resource_verdict.overall":
    "InstanceResourcePressure",
  "GET /v1/instances/{id}/metrics response.limits": "InstanceMetricsLimits",
  "GET /v1/instances/{id}/metrics response.series": "InstanceMetricsSeries",
  "GET /v1/instances/{id}/metrics response.series.cpu_cores[]": "InstanceMetricsPoint",
  "GET /v1/instances/{id}/metrics response.series.disk_bytes[]": "InstanceMetricsPoint",
  "GET /v1/instances/{id}/metrics response.series.memory_bytes[]": "InstanceMetricsPoint",
  "POST /v1/instances/{id}/public-ports response": "InstancePublicPort",
  "POST /v1/instances/{id}/resize response.resources": "InstanceResources",
  "POST /v1/instances/{id}/restart response": "InstanceAck",
  "POST /v1/instances/{id}/restore response": "InstanceAck",
  "POST /v1/instances/{id}/start response": "InstanceAck",
  "POST /v1/instances/{id}/stop response": "InstanceAck",
  "GET /v1/instances/{id}/usage response.by_integration": "InstanceUsageByIntegration",
  "GET /v1/instances/{id}/usage response.by_integration.brave": "InstanceUsageService",
  "GET /v1/instances/{id}/usage response.by_integration.composio": "InstanceUsageService",
  "GET /v1/instances/{id}/usage response.by_integration.llm": "InstanceUsageLlm",
  "GET /v1/instances/{id}/usage response.by_integration.perflo": "InstanceUsageService",
  "GET /v1/members response.invitations[]": "Member",
  "GET /v1/members response.members[]": "Member",
  "GET /v1/models response.data[]": "AgentModel",
  "POST /v1/responses response": "AgentResponse",
  "POST /v1/responses response.context": "AgentContext",
  "POST /v1/responses response.error": "AgentResponseError",
  "POST /v1/responses response.usage": "AgentUsage",
  "GET /v1/sessions/{id} response.context": "AgentContext",
  "GET /v1/sessions/{id} response.history[]": "AgentSessionMessage",
  "GET /v1/ssh-keys response.data[]": "SshKey",
  "POST /v1/ssh-keys response": "SshKey",
  "GET /v1/template-builds/{id}/logs response.error": "TemplateBuildError",
  "GET /v1/template-builds/{id}/logs response.template": "TemplateBuildResult",
  "POST /v1/template-builds/{id}/start request.registry_auth{}": "TemplateBuildRegistryAuth",
  "GET /v1/templates response.data[]": "Template",
  "POST /v1/templates request.registry_auth": "TemplateRegistryAuth",
  "PATCH /v1/templates/{name} request.registry_auth": "TemplateRegistryAuth",
  "GET /v1/usage response": "Usage",
  "GET /v1/usage response.by_integration": "UsageByIntegration",
  "GET /v1/usage response.by_model[]": "UsageModel",
  "GET /v1/usage response.days[]": "UsageDay",
  "GET /v1/usage response.instances[]": "UsageInstance",
  "GET /v1/version response": "AgentVersion",
  "GET /v1/webhooks response.data[]": "Webhook",
  "GET /v1/webhooks response.data[].last_failure": "WebhookFailure",
  "POST /v1/webhooks response.last_failure": "WebhookFailure",
};

/** The Server-Sent Events of a turn, from the event table of streaming.md. */
const STREAMS: DocsNames["streams"] = {
  "streaming#events": { plane: "agent", name: "AgentStreamEvent" },
};

const shared: Partial<OpenApiConvertOptions> = {
  deferNaming: true,
  skipDeprecated: true,
  // `2XX` is the answer of an operation whose page names no status.
  successStatuses: ["200", "201", "202", "204", "2XX"],
};

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

/**
 * Schemas no operation reaches, by model: the payload of a webhook delivery,
 * and the Server-Sent Events of a turn (patches/agent/streaming.json makes
 * them the frames of the streaming operations).
 */
const TYPE_ROOTS: Readonly<Record<Plane, Readonly<Record<string, unknown>>>> = {
  sandbox: { WebhookEvent: ref("WebhookEvent") },
  agent: {
    AgentStreamEvents: {
      type: "object",
      required: ["items"],
      properties: { items: { type: "array", items: ref("AgentStreamEvent") } },
    },
  },
};

const TYPE_ROOT_PREFIX = "/__types/";

/** `doc` with one synthetic operation per root, its request body the schema. */
const withTypeRoots = (doc: any, roots: Readonly<Record<string, unknown>>): any => {
  const paths = { ...doc.paths };
  for (const [name, schema] of Object.entries(roots)) {
    paths[`${TYPE_ROOT_PREFIX}${name}`] = {
      post: {
        operationId: name,
        requestBody: { required: true, content: { "application/json": { schema } } },
        responses: { "200": { description: "Delivered" } },
      },
    };
  }
  return { ...doc, paths };
};

/** Drop the synthetic operations and name each root's shapes after its schema. */
const dropTypeRoots = (model: any, roots: ReadonlyArray<string>): any => {
  const synthetic = new Set<string>();
  const kept: Record<string, any> = {};
  for (const [id, shape] of Object.entries<any>(model.shapes)) {
    const uri: unknown = shape.traits?.["smithy.api#http"]?.uri;
    if (shape.type === "operation" && typeof uri === "string" && uri.startsWith(TYPE_ROOT_PREFIX)) {
      synthetic.add(id);
    } else {
      kept[id] = shape;
    }
  }
  for (const shape of Object.values<any>(kept)) {
    if (shape.type === "service") {
      shape.operations = shape.operations.filter((op: any) => !synthetic.has(op.target));
    }
  }
  let json = JSON.stringify(kept);
  for (const name of roots) {
    json = json.replace(new RegExp(`#${name}Request(?=["A-Z])`, "g"), `#${name}`);
  }
  const shapes: Record<string, any> = JSON.parse(json);
  for (const name of roots) {
    const id = Object.keys(shapes).find((k) => k.endsWith(`#${name}`));
    if (id === undefined) throw new Error(`type root ${name} did not convert`);
    const { "smithy.api#input": _, ...traits } = shapes[id].traits ?? {};
    shapes[id].traits = traits;
  }
  return { ...model, shapes };
};

const models: ReadonlyArray<{ name: Plane; options: OpenApiConvertOptions }> = [
  {
    name: "sandbox",
    options: { ...shared, namespace: "com.agent37.sandbox", serviceName: "Agent37Sandbox" },
  },
  {
    name: "agent",
    options: {
      ...shared,
      namespace: "com.agent37.agent",
      serviceName: "Agent37Agent",
      // `writeFile` takes the `X-Expected-Mtime` guard as a header.
      headerParams: true,
      // `readFile` and `downloadArchive` answer the file's bytes.
      binaryTypes: true,
    },
  },
];

const docs = docsToOpenApi(path.dirname(resolveSpecPath(root, MANIFEST)), {
  operations: OPERATIONS,
  schemas: SCHEMAS,
  streams: STREAMS,
});
for (const warning of docs.warnings) console.log(`   ⚠️  ${warning}`);

clearModels(outDir);
for (const { name, options } of models) {
  const roots = TYPE_ROOTS[name];
  const model = dropTypeRoots(
    convertOpenApiToSmithy(withTypeRoots(docs.specs[name], roots), options),
    Object.keys(roots),
  );
  const ops = Object.values<any>(model.shapes).filter((s) => s.type === "operation").length;
  writeModel(path.join(outDir, `${name}.json`), model);
  console.log(`   ✅ ${name}: ${ops} operations, ${Object.keys(model.shapes).length} shapes`);
}

await finalizeConvert({ root });

// An operation the pages show no answer for needs a patch that gives it one.
const silent = models.flatMap(({ name }) =>
  Object.values<any>(readModel(path.join(outDir, `${name}.json`)).shapes)
    .filter((shape) => shape.type === "operation" && shape.output.target === "smithy.api#Unit")
    .map((shape) => shape.traits["smithy.api#http"])
    .map((http) => `${http.method} ${http.uri}`)
    .filter((key) => docs.unanswered.includes(key)),
);
if (silent.length > 0) {
  throw new Error(`the pages show no answer for ${silent.join(", ")}, and no patch gives one`);
}
