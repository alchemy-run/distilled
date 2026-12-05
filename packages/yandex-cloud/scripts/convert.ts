#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn Yandex Cloud's proto3 API (yandex-cloud/cloudapi) into
 * Smithy 2.0 JSON models, one per proto service.
 *
 * Every RPC is routed by its `google.api.http` rule: the REST route
 * (gRPC-JSON transcoding) the service's host serves, such as
 * `GET /compute/v1/instances/{instanceId}` on compute.api.cloud.yandex.net.
 * An RPC without a rule (gRPC only, such as YDB's access bindings), or with
 * one Smithy can't bind (a nested path variable), is routed at its gRPC
 * method path instead, and `src/descriptors.ts` gets its messages so the
 * gRPC protocol (src/protocol.ts) can send it as protobuf on the same host.
 * Streaming RPCs are skipped.
 *
 * The host comes from the mirror's `endpoints.json`: the official Go SDK's
 * proto-prefix → endpoint-ID table, and the public endpoint list's
 * endpoint-ID → host. It is stamped on each operation as `T.Http({ server })`.
 * A service whose endpoint the list doesn't have is skipped.
 *
 * A service in an alpha or beta package (`v1alpha`, `v2beta`) is marked
 * `smithy.api#unstable`, so generate writes it to src/unstable-services/.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import {
  convertProtoToSmithy,
  parseProto,
  protoDescriptors,
  type ProtoFile,
  type ProtoRpc,
  type ProtoService,
} from "@distilled.cloud/dev/codegen/proto";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { markUnstable } from "@distilled.cloud/dev/codegen/stability";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT_DIR = path.join(ROOT, ".generated-specs");
const SPEC_DIR = "specs/spec-mirror-yandex-cloud/specs";

interface Endpoints {
  readonly byPrefix: Record<string, string>;
  readonly hosts: Record<string, string>;
}

const snake = (name: string): string =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .toLowerCase();

const isVersion = (segment: string): boolean => /^v\d+(p\d+)?((alpha|beta)\d*)?$/.test(segment);

/**
 * `yandex.cloud.compute.v1` + `InstanceService` → `compute_instance`;
 * `yandex.cloud.compute.v1.instancegroup` + `InstanceGroupService` →
 * `compute_instance_group`; `yandex.cloud.mdb.postgresql.v1` +
 * `ClusterService` → `mdb_postgresql_cluster`. The `yandex.cloud` prefix is
 * dropped, a `v1` segment too unless `keepV1` (two services would share the
 * slug otherwise), and a service named after its last package segment
 * collapses onto it.
 */
const slugFor = (protoPackage: string, serviceName: string, keepV1: boolean): string => {
  const area = protoPackage
    .split(".")
    .slice(2)
    .filter((segment) => keepV1 || segment !== "v1")
    .map(snake);
  const words = snake(serviceName.replace(/Service$/, "")).split("_");
  const last = area.at(-1)?.replace(/_/g, "");
  if (last !== undefined && !isVersion(last) && words.join("") === last) area.pop();
  return [...area, ...words].join("_");
};

const isUnstablePackage = (protoPackage: string): boolean =>
  protoPackage.split(".").some((segment) => /^v\d+(p\d+)?(alpha|beta)\d*$/.test(segment));

/**
 * Yandex names most RPCs with a bare verb (`InstanceService.Get`). The
 * operation takes the request message's name instead (`GetInstanceRequest` →
 * `GetInstance`), or the verb plus the resource when the request is named
 * otherwise. Other RPC names (`AttachDisk`, `ListOperations`) are kept.
 */
const operationName = (rpc: ProtoRpc, service: ProtoService): string => {
  if (!/^[A-Z][a-z]+$/.test(rpc.name)) return rpc.name;
  const request = rpc.requestType.split(".").at(-1) ?? "";
  if (request.startsWith(rpc.name) && /^[A-Z]/.test(request.slice(rpc.name.length))) {
    const name = request.replace(/Request$/, "");
    if (name !== rpc.name) return name;
  }
  return `${rpc.name}${service.name.replace(/Service$/, "")}`;
};

/** The endpoint ID of the longest proto-name prefix of `fullName` in the table. */
const endpointIdFor = (endpoints: Endpoints, fullName: string): string | undefined => {
  const parts = fullName.split(".");
  for (let n = parts.length; n > 0; n--) {
    const id = endpoints.byPrefix[parts.slice(0, n).join(".")];
    if (id !== undefined) return id;
  }
  return undefined;
};

/**
 * A list RPC pages when its request has `pageToken` and its response has
 * `nextPageToken` and exactly one list member. `pageSize` is an int64, a
 * string on the wire, so it is not declared as the page size.
 */
const stampPagination = (shapes: Record<string, any>): number => {
  let stamped = 0;
  for (const op of Object.values(shapes)) {
    if (op.type !== "operation") continue;
    const input = shapes[op.input.target]?.members ?? {};
    const output = shapes[op.output.target]?.members ?? {};
    if (input.pageToken === undefined || output.nextPageToken === undefined) continue;
    const items = Object.entries(output)
      .filter(([, member]: [string, any]) => shapes[member.target]?.type === "list")
      .map(([name]) => name);
    if (items.length !== 1) continue;
    op.traits["smithy.api#paginated"] = {
      mode: "cursor",
      inputToken: "pageToken",
      outputToken: "nextPageToken",
      items: items[0],
    };
    stamped++;
  }
  return stamped;
};

const walk = (dir: string): string[] =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : full.endsWith(".proto") ? [full] : [];
    })
    .sort();

const specDir = resolveSpecPath(ROOT, SPEC_DIR);
if (!fs.existsSync(path.join(specDir, "yandex"))) {
  throw new Error(
    `${specDir}/yandex not found — run \`pnpm specs:local yandex-cloud\` (or \`pnpm run specs:fetch\` once the mirror exists)`,
  );
}

const endpoints = JSON.parse(
  fs.readFileSync(path.join(specDir, "endpoints.json"), "utf-8"),
) as Endpoints;

const files: ProtoFile[] = [
  ...walk(path.join(specDir, "yandex")),
  ...walk(path.join(specDir, "third_party")),
].map((file) => parseProto(fs.readFileSync(file, "utf-8"), path.relative(specDir, file)));

clearModels(OUT_DIR);

let written = 0;
let totalOps = 0;
let totalSkipped = 0;
let totalPaginated = 0;
const grpcMethods = new Set<string>();
const unserved: string[] = [];
const slugs = new Map<string, string>();

const shortSlugCount = new Map<string, number>();
for (const file of files) {
  for (const service of file.services) {
    const slug = slugFor(file.package, service.name, false);
    shortSlugCount.set(slug, (shortSlugCount.get(slug) ?? 0) + 1);
  }
}

for (const file of files) {
  for (const service of file.services) {
    const endpointId = endpointIdFor(endpoints, service.fullName);
    const host = endpointId === undefined ? undefined : endpoints.hosts[endpointId];
    if (host === undefined) {
      unserved.push(`${service.fullName} (${endpointId ?? "no endpoint ID"})`);
      continue;
    }
    const short = slugFor(file.package, service.name, false);
    const slug =
      shortSlugCount.get(short) === 1 ? short : slugFor(file.package, service.name, true);
    const taken = slugs.get(slug);
    if (taken !== undefined) {
      throw new Error(`${service.fullName} and ${taken} both map to the model slug "${slug}"`);
    }
    slugs.set(slug, service.fullName);

    const result = convertProtoToSmithy({
      files,
      namespace: `cloud.yandex.${slug.replace(/_/g, ".")}`,
      serviceName: service.name,
      serviceTitle: `Yandex Cloud ${service.name}`,
      serviceDocumentation:
        (service.documentation ? `${service.documentation}\n\n` : "") +
        `${service.fullName}, served by ${host}.`,
      protoService: service.fullName,
      httpRules: true,
      grpcFallback: true,
      operationName,
      skipStreaming: true,
      skipDeprecated: true,
    });
    totalSkipped += result.skippedStreaming + result.skippedNoHttpRule;
    if (result.converted === 0) continue;
    for (const method of result.grpcRouted) grpcMethods.add(method);
    for (const shape of Object.values(result.model.shapes)) {
      if (shape.type === "operation") shape.traits["smithy.api#http"].server = host;
    }
    const paginated = stampPagination(result.model.shapes);
    totalPaginated += paginated;
    const unstable = isUnstablePackage(file.package);
    if (unstable) markUnstable(result.model);
    writeModel(path.join(OUT_DIR, `${slug}.json`), result.model);
    written++;
    totalOps += result.converted;
  }
}

if (unserved.length > 0) {
  console.log(`   ${unserved.length} services with no host in endpoints.json, skipped:`);
  for (const name of unserved) console.log(`     ${name}`);
}
console.log(
  `✅ ${written} Smithy models (${totalOps} operations, ${totalPaginated} paginated, ` +
    `${totalSkipped} RPCs skipped: streaming, gRPC only or unbindable) → ${OUT_DIR}`,
);

/** A string literal the formatter leaves alone (single quotes unless escaping). */
const quoteForSource = (text: string): string =>
  /['\\\n]/.test(text) ? JSON.stringify(text) : `'${text}'`;

// Binary wire descriptors for the gRPC-routed operations only: the REST ones
// never need them, and every service module that has a gRPC operation
// imports this table.
const descriptors = protoDescriptors(files, { skipDeprecated: true, methods: grpcMethods });
fs.writeFileSync(
  path.join(ROOT, "src", "descriptors.ts"),
  [
    "// AUTO-GENERATED by scripts/convert.ts from yandex-cloud/cloudapi. Do not edit.",
    'import type { ProtoDescriptors } from "@distilled.cloud/core/protobuf";',
    "",
    "/** Field numbers, kinds, enums and gRPC methods of the gRPC-routed operations. */",
    "export const descriptors: ProtoDescriptors = /*@__PURE__*/ JSON.parse(",
    `  ${quoteForSource(JSON.stringify(descriptors))},`,
    ");",
    "",
  ].join("\n"),
);
console.log(
  `   gRPC-routed: ${grpcMethods.size} operations; descriptors: ` +
    `${Object.keys(descriptors.messages).length} messages, ${Object.keys(descriptors.enums).length} enums`,
);

await finalizeConvert({ root: ROOT });
