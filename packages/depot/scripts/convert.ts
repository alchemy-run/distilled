import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import { convertProtoToSmithy, parseProto } from "@distilled.cloud/dev/codegen/proto";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";

const root = join(import.meta.dirname, "..");
const out = join(root, ".generated-specs");
const manifestPath = resolveSpecPath(root, "specs/spec-mirror-depot/specs/sources.json");
const manifest: { proto: string[] } = JSON.parse(readFileSync(manifestPath, "utf8"));
const files = manifest.proto.map((name) =>
  parseProto(readFileSync(join(dirname(manifestPath), name), "utf8"), name),
);

const modules: Record<string, string> = {
  "depot.agent.v1.ClaudeService": "claude",
  "depot.agent.v1.DepotAgentLaunchService": "agent-launch",
  "depot.agent.v1.DepotAgentService": "agents",
  "depot.agent.v1.SandboxService": "managed-sandbox",
  "depot.agent.v1.SessionService": "agent-sessions",
  "depot.build.v1.BuildService": "container-builds",
  "depot.build.v1.RegistryService": "build-images",
  "depot.buildkit.v1.BuildKitService": "buildkit",
  "depot.cache.v1.CacheService": "cache",
  "depot.checks.v1.CheckService": "reviews",
  "depot.checks.v1.ReviewAgentService": "review-agents",
  "depot.ci.v1.CIService": "ci",
  "depot.ci.v1.DepotComputeService": "ci-compute",
  "depot.ci.v3beta2.SecretService": "ci-secrets",
  "depot.ci.v3beta2.VariableService": "ci-variables",
  "depot.code.apps.v1beta1.AppRuntimeService": "code-apps",
  "depot.code.v1beta1.CodeService": "code-legacy",
  "depot.code.v1beta2.CheckService": "code-checks",
  "depot.code.v1beta2.CodeService": "code",
  "depot.code.v1beta2.MergeRequestReviewService": "code-reviews",
  "depot.code.v1beta2.MergeRequestService": "code-merge-requests",
  "depot.code.v1beta2.RulesetService": "code-rulesets",
  "depot.core.v1.BillingService": "billing",
  "depot.core.v1.BuildService": "builds",
  "depot.core.v1.CreditService": "credits",
  "depot.core.v1.GithubActionsAnalyticsService": "github-actions-analytics",
  "depot.core.v1.GithubActionsService": "github-actions",
  "depot.core.v1.OrganizationService": "organizations",
  "depot.core.v1.ProjectService": "projects",
  "depot.core.v1.UsageAnalyticsService": "usage-analytics",
  "depot.core.v1.UsageService": "usage",
  "depot.logs.v1.LogsService": "logs",
  "depot.network.v1.NetworkActivityService": "network-activity",
  "depot.network.v1.NetworkPolicyService": "network-policies",
  "depot.registry.v1beta1.RegistryService": "registry",
  "depot.sandbox.v1.SandboxService": "sandboxes",
  "depot.testresults.v1.TestResultsService": "test-results",
};

/** Refused by the public CI API. The upstream proto marks these INTERNAL. */
const internalCiMethods = new Set([
  "GetWorkflowDispatchTrigger",
  "SearchLogs",
  "CountLogs",
  "ListLogFacetValues",
]);
const paginationItems: Record<string, string> = {
  ListProfiles: "profiles",
  ListProfileRevisions: "revisions",
  ListAssignments: "assignments",
};

clearModels(out);
for (const { services } of files) {
  for (const service of services) {
    const slug = modules[service.fullName];
    if (!slug) continue;
    const { model, converted } = convertProtoToSmithy({
      files,
      namespace: `com.depot.${slug.replaceAll("-", ".")}`,
      serviceName: service.name,
      serviceTitle: `Depot ${slug}`,
      protoService: service.fullName,
      collectServerStreams: true,
      rpcNames: new Set(
        service.rpcs
          .filter((rpc) => slug !== "ci" || !internalCiMethods.has(rpc.name))
          .map((rpc) => rpc.name),
      ),
    });
    if (converted === 0) continue;
    for (const [id, shape] of Object.entries(model.shapes)) {
      if (shape.type === "operation") {
        const input = model.shapes[shape.input.target]?.members;
        const output = model.shapes[shape.output.target]?.members;
        if (slug === "registry" && input?.page && input.pageSize && output?.page) {
          const items = Object.keys(output).find(
            (key) => model.shapes[output[key].target]?.type === "list",
          );
          if (items)
            shape.traits["smithy.api#paginated"] = {
              mode: "page",
              inputToken: "page",
              pageSize: "pageSize",
              items,
            };
        }
        if (input?.pageToken && output?.nextPageToken) {
          const lists = Object.keys(output).filter(
            (key) => model.shapes[output[key].target]?.type === "list",
          );
          const items =
            paginationItems[id.split("#")[1]] ?? (lists.length === 1 ? lists[0] : undefined);
          shape.traits["smithy.api#paginated"] = {
            inputToken: "pageToken",
            outputToken: "nextPageToken",
            ...(input.pageSize && { pageSize: "pageSize" }),
            ...(items && output[items] && { items }),
          };
        }
      }
      if (shape.type === "structure") {
        for (const [name, member] of Object.entries<{
          target: string;
          traits?: Record<string, unknown>;
        }>(shape.members ?? {})) {
          if (member.target !== "smithy.api#String" && member.traits) {
            delete member.traits["smithy.api#sensitive"];
          }
          // These API members hold the actual secret value.
          if (
            (slug === "ci-secrets" &&
              /ValueGroup|VariantValue|SetSecretVariantRequest|CreateSecretVariantRequest/.test(
                id,
              ) &&
              name === "value") ||
            (slug === "builds" && name === "token") ||
            (slug === "cache" && name === "url") ||
            (slug === "code-apps" &&
              ["clientSecret", "webhookSecret", "token", "code", "setupUrl"].includes(name) &&
              !id.endsWith("#RegisterAppRequest") &&
              !id.endsWith("#UpdateAppManifestRequest"))
          ) {
            if (member.target === "smithy.api#String") {
              member.traits = { ...member.traits, "smithy.api#sensitive": {} };
            }
          }
        }
      }
    }
    writeModel(join(out, `${slug}.json`), model);
  }
}
