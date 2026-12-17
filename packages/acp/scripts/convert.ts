#!/usr/bin/env -S node --conditions=bun
import * as fs from "node:fs";
import * as path from "node:path";
import {
  convertJsonRpcToSmithy,
  JSONRPC_TELEMETRY,
  type JsonRpcMethod,
} from "@distilled.cloud/dev/codegen/jsonrpc";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { markUnstable } from "@distilled.cloud/dev/codegen/stability";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, ".generated-specs");

const VERSIONS = ["v1", "v2"] as const;
const SCHEMAS = [
  { suffix: "", unstable: false },
  { suffix: ".unstable", unstable: true },
] as const;
const PEERS = ["agent", "client"] as const;
type Peer = (typeof PEERS)[number];
type Side = Peer | "protocol";
type AnySide = Side | "proxy";

const SIDES: Readonly<Record<string, AnySide>> = {
  agent: "agent",
  client: "client",
  protocol: "protocol",
  proxy: "proxy",
};
const META_SIDES: ReadonlyArray<{ key: string; side: AnySide; required: boolean }> = [
  { key: "agentMethods", side: "agent", required: true },
  { key: "clientMethods", side: "client", required: true },
  { key: "protocolMethods", side: "protocol", required: true },
  { key: "proxyMethods", side: "proxy", required: false },
];

const OPERATION_NAMES: Readonly<Record<string, string>> = {
  "auth/login": "Login",
  "auth/logout": "Logout",
  "auth/status": "GetAuthStatus",
  "auth/status_update": "UpdateAuthStatus",
  "agent mcp/message": "SendMcpNotification",
  "client mcp/message": "SendMcpRequest",
  "quota/status": "GetQuotaStatus",
  "quota/status_update": "UpdateQuotaStatus",
  "session/cancel": "CancelSession",
  "session/options": "GetSessionOptions",
  "session/status": "GetSessionStatus",
  "session/update": "UpdateSession",
  "terminal/output": "GetTerminalOutput",
};

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const readJson = (file: string): Readonly<Record<string, unknown>> => {
  const value: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!isRecord(value)) throw new Error(`${file} is not a JSON object`);
  return value;
};

interface Annotated {
  readonly method: string;
  readonly side: Side;
  readonly params?: string;
  readonly result?: string;
  readonly notification?: string;
}

const ROLE = /(Request|Response|Notification)$/;

interface Ungenerated {
  readonly method: string;
  readonly side: "proxy";
}

const annotatedMethods = (
  version: string,
  defs: Readonly<Record<string, unknown>>,
): { readonly methods: Annotated[]; readonly ungenerated: Ungenerated[] } => {
  const ungenerated = new Map<string, Ungenerated>();
  const byKey = new Map<
    string,
    { method: string; side: Side; defs: Partial<Record<string, string>> }
  >();
  for (const [name, def] of Object.entries(defs)) {
    if (!isRecord(def)) continue;
    const method = def["x-method"];
    const rawSide = def["x-side"];
    if (method === undefined && rawSide === undefined) continue;
    if (typeof method !== "string" || typeof rawSide !== "string") {
      throw new Error(
        `acp ${version}: ${name} has x-method ${String(method)} and x-side ${String(rawSide)}`,
      );
    }
    const side = SIDES[rawSide];
    if (side === undefined)
      throw new Error(`acp ${version}: ${name} (${method}) has unknown x-side ${rawSide}`);
    if (side === "proxy") {
      ungenerated.set(`${side} ${method}`, { method, side });
      continue;
    }
    const role = ROLE.exec(name)?.[1];
    if (role === undefined) {
      throw new Error(
        `acp ${version}: ${name} (${method}) is not named *Request, *Response or *Notification`,
      );
    }
    const key = `${side} ${method}`;
    const entry = byKey.get(key) ?? { method, side, defs: {} };
    if (entry.defs[role] !== undefined) {
      throw new Error(
        `acp ${version}: ${method} (${side}) has two ${role} definitions, ${entry.defs[role]} and ${name}`,
      );
    }
    entry.defs[role] = name;
    byKey.set(key, entry);
  }
  const methods = [...byKey.values()].map(({ method, side, defs: d }): Annotated => {
    const request = d.Request !== undefined || d.Response !== undefined;
    if (
      request &&
      (d.Request === undefined || d.Response === undefined || d.Notification !== undefined)
    ) {
      throw new Error(
        `acp ${version}: ${method} (${side}) needs a *Request and a *Response, has ${Object.values(d).join(", ")}`,
      );
    }
    return request
      ? { method, side, params: d.Request, result: d.Response }
      : { method, side, notification: d.Notification };
  });
  return { methods, ungenerated: [...ungenerated.values()] };
};

const checkMeta = (
  version: string,
  metaFile: string,
  meta: Readonly<Record<string, unknown>>,
  methods: ReadonlyArray<Annotated | Ungenerated>,
): void => {
  if (meta.version !== Number(version.slice(1))) {
    throw new Error(`acp ${version}: ${metaFile} says version ${String(meta.version)}`);
  }
  const listed = new Set<string>();
  for (const { key, side, required } of META_SIDES) {
    const group = meta[key];
    if (group === undefined && !required) continue;
    if (!isRecord(group)) throw new Error(`acp ${version}: ${metaFile} has no ${key}`);
    for (const wire of Object.values(group)) {
      if (typeof wire !== "string")
        throw new Error(`acp ${version}: ${metaFile} ${key} lists ${String(wire)}`);
      const listing = `${side} ${wire}`;
      if (listed.has(listing))
        throw new Error(`acp ${version}: ${metaFile} lists ${wire} twice in ${key}`);
      listed.add(listing);
    }
  }
  for (const m of methods) {
    if (!listed.delete(`${m.side} ${m.method}`))
      throw new Error(`acp ${version}: ${m.method} (x-side ${m.side}) is not in ${metaFile}`);
  }
  for (const listing of listed) {
    throw new Error(
      `acp ${version}: ${metaFile} lists ${listing} but no definition has that x-side and x-method`,
    );
  }
};

const defRef = (name: string | undefined): string | undefined =>
  name === undefined ? undefined : `#/$defs/${name}`;

const checkXMethods = (
  version: string,
  xMethods: unknown,
  methods: readonly Annotated[],
  ungenerated: readonly Ungenerated[],
): void => {
  if (xMethods === undefined) return;
  if (!isRecord(xMethods)) throw new Error(`acp ${version}: x-methods is not an object`);
  const declared = new Map<string, Readonly<Record<string, unknown>>>();
  for (const [side, group] of Object.entries(xMethods)) {
    if (SIDES[side] === undefined || !isRecord(group))
      throw new Error(`acp ${version}: x-methods has side ${side}`);
    for (const [wire, entry] of Object.entries(group)) {
      if (!isRecord(entry))
        throw new Error(`acp ${version}: x-methods ${side} ${wire} is not an object`);
      declared.set(`${side} ${wire}`, entry);
    }
  }
  for (const m of methods) {
    const key = `${m.side} ${m.method}`;
    const entry = declared.get(key);
    if (entry === undefined)
      throw new Error(`acp ${version}: ${m.method} (${m.side}) is not in x-methods`);
    const want = {
      request: defRef(m.params),
      result: defRef(m.result),
      notification: defRef(m.notification),
    };
    const got = { request: entry.request, result: entry.result, notification: entry.notification };
    if (JSON.stringify(want) !== JSON.stringify(got)) {
      throw new Error(
        `acp ${version}: ${m.method} (${m.side}) is ${JSON.stringify(want)} by x-method/x-side but ${JSON.stringify(got)} in x-methods`,
      );
    }
    declared.delete(key);
  }
  for (const m of ungenerated) {
    if (!declared.delete(`${m.side} ${m.method}`))
      throw new Error(`acp ${version}: ${m.method} (${m.side}) is not in x-methods`);
  }
  for (const key of declared.keys()) {
    throw new Error(
      `acp ${version}: x-methods declares ${key} but no definition has that x-method and x-side`,
    );
  }
};

const SUFFIX = /(Request|Notification)$/;

const toMethod = (m: Annotated): JsonRpcMethod<Peer> => {
  const params = m.params ?? m.notification;
  return {
    method: m.method,
    kind: m.notification === undefined ? "request" : "notification",
    handledBy: m.side === "protocol" ? "either" : m.side,
    ...(params !== undefined ? { params } : {}),
    ...(m.result !== undefined ? { result: m.result } : {}),
    name:
      OPERATION_NAMES[`${m.side} ${m.method}`] ??
      OPERATION_NAMES[m.method] ??
      params?.replace(SUFFIX, ""),
  };
};

clearModels(outDir);

for (const version of VERSIONS) {
  for (const { suffix, unstable } of SCHEMAS) {
    const schemaFile = `schema${suffix}.json`;
    const metaFile = `meta${suffix}.json`;
    const label = `${version}${suffix}`;
    const schema = readJson(
      resolveSpecPath(root, `specs/spec-mirror-acp/specs/${version}/${schemaFile}`),
    );
    const meta = readJson(
      resolveSpecPath(root, `specs/spec-mirror-acp/specs/${version}/${metaFile}`),
    );
    const defs = schema.$defs;
    if (!isRecord(defs)) throw new Error(`acp ${label}: ${schemaFile} has no $defs`);

    const found = annotatedMethods(label, defs);
    const annotated = found.methods.sort((a, b) =>
      a.side === b.side ? a.method.localeCompare(b.method) : a.side.localeCompare(b.side),
    );
    checkMeta(version, metaFile, meta, [...annotated, ...found.ungenerated]);
    checkXMethods(label, schema["x-methods"], annotated, found.ungenerated);

    const methods = annotated.map(toMethod);
    const model = convertJsonRpcToSmithy<Peer>({
      namespace: `com.agentclientprotocol.${version}${unstable ? ".unstable" : ""}`,
      serviceName: "AgentClientProtocol",
      version: String(meta.version),
      peers: PEERS,
      definitions: defs,
      methods,
    });
    if (unstable) markUnstable(model);
    writeModel(path.join(outDir, `${version}${unstable ? "-unstable" : ""}.json`), model);
    const count = (side: Side, kind: string) =>
      annotated.filter(
        (m) => m.side === side && (m.notification === undefined) === (kind === "request"),
      ).length;
    console.log(
      `✅ acp ${label}: agent handles ${count("agent", "request")} requests and ${count("agent", "notification")} notifications, ` +
        `client ${count("client", "request")} and ${count("client", "notification")}, either ${count("protocol", "request")} and ${count("protocol", "notification")}`,
    );
    for (const m of found.ungenerated) {
      console.log(
        `   acp ${label}: ${m.method} is x-side ${m.side}, a role this SDK does not generate`,
      );
    }
  }
}

await finalizeConvert({ root, operationNaming: "as-is", telemetry: JSONRPC_TELEMETRY });
