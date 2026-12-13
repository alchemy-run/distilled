#!/usr/bin/env -S node --conditions=bun
/**
 * generate — compile the Agent37 Smithy models (converted in-process by
 * scripts/convert.ts from the mirrored documentation pages) into the Agent37
 * Effect SDK.
 *
 * Output: src/services/sandbox.ts  +  src/services/agent.ts  +  src/services/index.ts
 *
 * The Sandbox API takes the workspace key as a bearer token, except `signup`,
 * which mints it: patches/sandbox/signup.json gives it an empty
 * `smithy.api#auth` trait, and such operations go through
 * `Agent37PublicProtocol`. The Agent API runs on each instance's own host:
 * every operation takes an optional `instanceId` member that is not sent
 * (AGENTS.md rule 15). The RFC-6902 patches in patches/<model>/*.json apply
 * to the Smithy models via finalizeConvert in scripts/convert.ts — never here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { streamsOutput } from "@distilled.cloud/dev/codegen/members";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";
const AUTH_TRAIT = "smithy.api#auth";

/**
 * `effect/Redacted` is only referenced by modules with sensitive members —
 * import it exactly there.
 */
const importRedacted = (code: string): string =>
  code.includes("Redacted.Redacted<")
    ? code.replace(
        `import * as S from "@distilled.cloud/core/schema-lite";`,
        `import * as S from "@distilled.cloud/core/schema-lite";\nimport * as Redacted from "effect/Redacted";`,
      )
    : code;

const base: SdkSpec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,

  prelude: JSON_PRELUDE,
  tsPrelude: TS_JSON_PRELUDE,

  extraBindings: [
    {
      // Sole member of a synthesized wrapper for bare array/scalar response
      // bodies — as a response's sole member, the response IS the payload.
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],

  // Sensitive strings (the signup key, webhook secrets, registry passwords):
  // Redacted on the way out, `string | Redacted` accepted on the way in.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },
  memberTsType: (m) =>
    SENSITIVE_TRAIT in m.traits
      ? `string | Redacted.Redacted<string>${m.nullable ? " | null" : ""}`
      : undefined,

  // `oneOf` unions (a turn's stream events, an instance's network) get a
  // schema per arm, validated as written.
  unionStyle: "untagged",

  paginationProfiles: {
    cursor: {
      strategy: "paginateCursor",
      itemsFallback: "items",
    },
  },

  sourceNote: ".generated-specs (specs/spec-mirror-agent37/specs)",

  postProcess: (code) => importRedacted(code),
};

const sandbox: SdkSpec = {
  ...base,
  // The payload of a webhook delivery, which no operation reaches
  // (scripts/convert.ts roots it); src/webhooks.ts verifies and parses it.
  extraRoots: () => ["com.agent37.sandbox#WebhookEvent"],
  // `signup`'s protocol and context, which the header does not import.
  postProcess: (code) =>
    importRedacted(code).replace(
      `  Agent37Protocol,\n`,
      `  Agent37Protocol,\n  Agent37PublicProtocol,\n  type Agent37PublicOpContext,\n`,
    ),
  operationDecl: {
    contextType: "Agent37OpContext",
    commonErrorType: "Agent37OpError",
    serviceErrors: "Agent37ServiceErrors",
    protocol: "Agent37Protocol",
    retry: "Retry.Retry",
    overrides: ({ op }) => {
      const auth = op.def.traits?.[AUTH_TRAIT];
      return Array.isArray(auth) && auth.length === 0
        ? { protocol: "Agent37PublicProtocol", contextType: "Agent37PublicOpContext" }
        : undefined;
    },
  },
};

const agent: SdkSpec = {
  ...base,
  // A turn streams as Server-Sent Events: createResponse with `stream: true`
  // and streamResponse (patches/agent/streaming.json) generate as
  // API.makeStreaming with src/sse.ts's framing in their config.
  streams: true,
  operationDecl: {
    extraConfig: (ctx) => (streamsOutput(ctx.op.def.traits) ? ["framing: T.sse"] : []),
    contextType: "Agent37AgentOpContext",
    commonErrorType: "Agent37AgentOpError",
    serviceErrors: "Agent37AgentServiceErrors",
    protocol: "Agent37AgentProtocol",
    retry: "Retry.Retry",
  },
};

const INSTANCE_MEMBER = "instanceId";

/**
 * Every Agent API operation takes an optional `instanceId` member that is
 * not sent: the protocol takes it off the input and uses it as the call's
 * Instance, over the layer.
 */
const addInstanceMember = (model: any): string => {
  const shapes = model?.shapes ?? {};
  const inputs = new Set<string>();
  for (const [opId, shape] of Object.entries<any>(shapes)) {
    if (shape?.type !== "operation") continue;
    let target = shape.input?.target;
    if (target === undefined || target === "smithy.api#Unit") {
      target = `${opId}Request`;
      if (target in shapes) throw new Error(`${opId}: ${target} is taken`);
      shapes[target] = { type: "structure", members: {}, traits: { "smithy.api#input": {} } };
      shape.input = { target };
    }
    if (shapes[target]?.type !== "structure") {
      throw new Error(`${opId}: input ${target} is not a structure`);
    }
    inputs.add(target);
  }
  for (const id of inputs) {
    const members = (shapes[id].members ??= {});
    if (INSTANCE_MEMBER in members) {
      throw new Error(`${id} already has an \`${INSTANCE_MEMBER}\` member`);
    }
    members[INSTANCE_MEMBER] = {
      target: "smithy.api#String",
      traits: {
        "smithy.api#documentation":
          "The instance this call goes to, over the AgentInstance layer. Not sent.",
      },
    };
  }
  return `instanceId member on ${inputs.size} input(s)`;
};

const namespaceOf = (model: any): string => {
  for (const id of Object.keys(model?.shapes ?? {})) {
    const ns = String(id).split("#")[0] ?? "";
    if (ns.startsWith("com.agent37.")) return ns;
  }
  throw new Error("model has no com.agent37.* shapes");
};

const specs: Record<string, SdkSpec> = {
  "com.agent37.sandbox": sandbox,
  "com.agent37.agent": agent,
};

runGeneratorCli({
  description: "Generate the Agent37 Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  transformModel: (model) =>
    namespaceOf(model) === "com.agent37.agent" ? addInstanceMember(model) : undefined,
  spec: (model) => {
    const spec = specs[namespaceOf(model)];
    if (spec === undefined) throw new Error(`no Agent37 spec for ${namespaceOf(model)}`);
    return spec;
  },
});
