#!/usr/bin/env -S node --conditions=bun
/**
 * generate — turn the Smithy JSON models in .generated-specs into the UniFi
 * Effect SDK.
 *
 * Input:  .generated-specs/<model>.json  (written by scripts/convert.ts)
 * Output: src/services/<model>.ts  +  src/services/index.ts
 *         for network, protect, innerspace (console-hosted apps, reached
 *         locally or through the cloud connector) and mobility, site_manager
 *         (served by api.ui.com alone).
 *
 * The smithy→SDK compiler and CLI pipeline live in
 * `@distilled.cloud/dev/codegen`; this script is UniFi's provider spec. UniFi
 * keeps the wire's camelCase member names on the TS surface, so no member
 * renaming or wire dictionaries appear here. The services differ only in the
 * protocol (base URL and credentials) and the context their operations need.
 *
 * PAGINATION. Network and Mobility lists take `offset` and `limit` and answer
 * `{ data: [...] }` (Network adds `totalCount`). There is no next-page token,
 * so the converter's `detectPagination` never fires and
 * {@link stampPagination} marks those operations directly. Site Manager
 * (`nextToken`) pages by token and is left to the converter.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { MESSAGE_TRAIT, messageEmission } from "@distilled.cloud/dev/codegen/messages";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";

const PAGINATED_TRAIT = "smithy.api#paginated";
const SENSITIVE_TRAIT = "smithy.api#sensitive";

/** `site_manager` → `siteManager` (the barrel's export name). */
const camel = (slug: string): string =>
  slug
    .split("_")
    .filter(Boolean)
    .map((s, i) => (i === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1)))
    .join("");

/**
 * Stamp `smithy.api#paginated` on the lists the converter's detection misses:
 * `offset` + `limit` in, a `data` list out (Network, Mobility). `totalCount`,
 * when the output has it, ends the traversal; otherwise a short page does.
 */
const stampPagination = (model: any): string => {
  const shapes = model?.shapes ?? {};
  const paginated: string[] = [];
  const skipped: string[] = [];

  for (const [id, shape] of Object.entries<any>(shapes)) {
    if (shape?.type !== "operation") continue;

    const input = shape.input?.target ? shapes[shape.input.target] : undefined;
    if (!input?.members?.offset || !input?.members?.limit) continue;

    const output = shape.output?.target ? shapes[shape.output.target] : undefined;
    const members: Record<string, any> = output?.members ?? {};
    const name = id.split("#").pop()!;
    if (shapes[members.data?.target]?.type !== "list") {
      skipped.push(name);
      continue;
    }

    shape.traits ??= {};
    shape.traits[PAGINATED_TRAIT] = {
      inputToken: "offset",
      // Not a token: the collection's size. `paginateOffset` stops once the
      // offset reaches it.
      outputToken: members.totalCount ? "totalCount" : undefined,
      items: "data",
      pageSize: "limit",
    };
    paginated.push(name);
  }

  return `paginated ${paginated.length} operation(s); ${skipped.length} with offset/limit left unpaginated (${skipped.join(", ")})`;
};

const namespaceOf = (model: any): string => {
  for (const id of Object.keys(model?.shapes ?? {})) {
    const ns = String(id).split("#")[0] ?? "";
    if (ns.startsWith("com.ui.")) return ns;
  }
  throw new Error("model has no com.ui.* shapes");
};

const base: SdkSpec = {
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

  // Sensitive strings (Wi-Fi passphrases): the schema member carries
  // T.SensitiveValue; the protocol wraps decoded values in Redacted and unwraps
  // the Redacted values a caller sends.
  memberTraitPipes: {
    [SENSITIVE_TRAIT]: "T.SensitiveValue",
  },

  // Unions surface as TS type unions over an opaque schema — the REST
  // protocol passes union content through verbatim (wire names ARE the TS
  // names), so no runtime case discrimination is needed.
  union: ({ name, caseTargets, tsRef }) => [
    `export type ${name} = ${caseTargets.map(tsRef).join(" | ") || "unknown"};`,
    `export const ${name} = /*@__PURE__*/ S.Unknown as any as S.Schema<${name}>;\n`,
  ],

  paginationProfiles: {
    offset: {
      strategy: "paginateOffset",
      // `outputToken` (`totalCount`) is absent on Mobility, where a short
      // page ends the traversal.
      requires: () => ["inputToken", "items"],
      itemsFallback: "data",
    },
    // Token and cursor pages: core's strategies.
    token: { itemsFallback: "data" },
  },
  paginationProfileFor: (trait) => (trait.inputToken === "offset" ? "offset" : "token"),

  sourceNote: ".generated-specs (specs/spec-mirror-unifi)",

  // `effect/Redacted` is only referenced by modules with sensitive members,
  // and `ConsoleLocation` by the console-hosted services — import each
  // exactly there.
  postProcess: (code) => {
    const imports = [
      ...(code.includes("Redacted.Redacted<")
        ? [`import * as Redacted from "effect/Redacted";`]
        : []),
      ...(code.includes("ConsoleLocation")
        ? [`import type { ConsoleLocation } from "../credentials.ts";`]
        : []),
    ];
    const anchor = `import * as S from "@distilled.cloud/core/schema-lite";`;
    return imports.length === 0 ? code : code.replace(anchor, [anchor, ...imports].join("\n"));
  },
};

/**
 * Every console-hosted operation takes an optional `console` member that is
 * not sent: the protocol takes it off the input and uses it as the call's
 * Console, over the layer (AGENTS.md rule 15). The member is added to the
 * model, marked {@link CONSOLE_TRAIT}, and emitted as a `ConsoleLocation`.
 */
const CONSOLE_TRAIT = "com.ui#console";
const CONSOLE_MEMBER = "console";

const addConsoleMember = (model: any): string => {
  const shapes = model?.shapes ?? {};
  const inputs = new Set<string>();
  for (const [opId, shape] of Object.entries<any>(shapes)) {
    if (shape?.type !== "operation") continue;
    let target = shape.input?.target;
    if (target === undefined || target === "smithy.api#Unit") {
      // An operation without input gets one, so the call can still name a console.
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
    if (CONSOLE_MEMBER in members) {
      throw new Error(`${id} already has a \`${CONSOLE_MEMBER}\` member`);
    }
    members[CONSOLE_MEMBER] = {
      target: "smithy.api#Document",
      traits: {
        [CONSOLE_TRAIT]: {},
        "smithy.api#documentation":
          "The console this call goes to, over the Console layer: `ConsoleLocation.local(host)` or `ConsoleLocation.remote(consoleId)`. Not sent.",
      },
    };
  }
  return `console member on ${inputs.size} input(s)`;
};

const CONSOLE_NAMESPACES: Readonly<Record<string, true>> = {
  "com.ui.network": true,
  "com.ui.protect": true,
  "com.ui.innerspace": true,
};

const operationDecl = (contextType: string, protocol: string): SdkSpec["operationDecl"] => ({
  contextType,
  commonErrorType: "UniFiOpError",
  serviceErrors: "UniFiServiceErrors",
  protocol,
  retry: "Retry.Retry",
});

const consoleSpec = (protocol: string): SdkSpec => ({
  ...base,
  memberSchema: (m) => (CONSOLE_TRAIT in m.traits ? "S.Unknown" : undefined),
  memberTsType: (m, tsRef) =>
    CONSOLE_TRAIT in m.traits ? "ConsoleLocation" : base.memberTsType?.(m, tsRef),
  operationDecl: operationDecl("UniFiConsoleOpContext", protocol),
});

const cloud: SdkSpec = {
  ...base,
  operationDecl: operationDecl("UniFiCloudOpContext", "UniFiCloudProtocol"),
};

const specs: Record<string, SdkSpec> = {
  "com.ui.network": consoleSpec("UniFiNetworkProtocol"),
  "com.ui.protect": consoleSpec("UniFiProtectProtocol"),
  "com.ui.innerspace": consoleSpec("UniFiInnerSpaceProtocol"),
  "com.ui.mobility": cloud,
  "com.ui.sitemanager": cloud,
};

/** A subscription model's message; its protocol and connection are named after it. */
const messageOf = (model: any): string | undefined =>
  Object.entries<any>(model?.shapes ?? {})
    .find(([, shape]) => shape?.traits?.[MESSAGE_TRAIT] !== undefined)?.[0]
    .split("#")[1];

const subscriptionSpec = (message: string): SdkSpec => {
  const emission = messageEmission({
    protocol: `${message}Protocol`,
    connection: `${message}Connection`,
    commonErrorType: "ProtectSubscriptionError",
    from: "../protect-subscriptions-protocol.ts",
    sourceNote: ".generated-specs (specs/spec-mirror-unifi/specs/protect.json)",
  });
  return {
    ...base,
    ...emission,
    postProcess: (code) => emission.postProcess(base.postProcess!(code)),
  };
};

runGeneratorCli({
  description: "Generate the UniFi Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  // Smithy-model patches are applied in convert (finalizeConvert).
  patchesDir: false,
  barrelExportName: camel,
  transformModel: (model) =>
    messageOf(model) === undefined && CONSOLE_NAMESPACES[namespaceOf(model)]
      ? `${stampPagination(model)}; ${addConsoleMember(model)}`
      : stampPagination(model),
  spec: (model) => {
    const message = messageOf(model);
    if (message !== undefined) return subscriptionSpec(message);
    const spec = specs[namespaceOf(model)];
    if (spec === undefined) throw new Error(`no UniFi spec for ${namespaceOf(model)}`);
    return spec;
  },
});
