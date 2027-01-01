#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn the UniFi OpenAPI specs into Smithy 2.0 JSON models.
 *
 * Input:  specs/spec-mirror-unifi/specs/<api>.json  (spec submodule)
 *         patches/<model>/*.json  (RFC-6902 patches to the converted Smithy model)
 * Output: .generated-specs/<model>.json, one per API:
 *         network, protect, innerspace, mobility, site_manager
 *         and one per WebSocket subscription, `protect_<operation>`
 *
 * The OpenAPI→Smithy converter lives in `@distilled.cloud/dev/codegen/openapi`;
 * this script is UniFi's pipeline config. `scripts/generate.ts` compiles the
 * models into src/services.
 */

import * as path from "node:path";
import { MESSAGE_TRAIT } from "@distilled.cloud/dev/codegen/messages";
import { readModel, writeModel } from "@distilled.cloud/dev/codegen/models";
import type { OpenApiConvertOptions } from "@distilled.cloud/dev/codegen/openapi";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { finalizeConvert, syncServiceOperations } from "@distilled.cloud/dev/codegen/patches";

const root = path.resolve(import.meta.dirname, "..");

/**
 * Protect declares no `operationId`s, so the converter derives names from the
 * route. These are the routes whose derived name reads wrong: a plural noun on
 * a single-resource route (`GetCameras`), or an action the route nests under
 * its resource (`CreateSirenPlay`). Keyed `"METHOD path"`.
 */
const PROTECT_NAMES: Readonly<Record<string, string>> = {
  "GET /v1/cameras/{id}": "getCamera",
  "PATCH /v1/cameras/{id}": "updateCamera",
  "GET /v1/cameras/{id}/rtsps-stream": "getCameraRtspsStream",
  "POST /v1/cameras/{id}/rtsps-stream": "createCameraRtspsStream",
  "DELETE /v1/cameras/{id}/rtsps-stream": "deleteCameraRtspsStream",
  "GET /v1/cameras/{id}/snapshot": "getCameraSnapshot",
  "POST /v1/cameras/{id}/disable-mic-permanently": "disableCameraMicPermanently",
  "POST /v1/cameras/{id}/talkback-session": "createCameraTalkbackSession",
  "POST /v1/cameras/{id}/ptz/patrol/start/{slot}": "startCameraPtzPatrol",
  "POST /v1/cameras/{id}/ptz/patrol/stop": "stopCameraPtzPatrol",
  "POST /v1/cameras/{id}/ptz/goto/{slot}": "gotoCameraPtzPreset",
  "POST /v1/alarm-manager/webhook/{id}": "sendAlarmManagerWebhook",
  "PATCH /v1/arm-profiles/settings": "setArmProfileSettings",
  "POST /v1/arm-profiles/enable": "enableArmAlarm",
  "POST /v1/arm-profiles/disable": "disableArmAlarm",
  "POST /v1/external/arm-profiles/{id}/actions/arm": "armExternalArmProfile",
  "POST /v1/external/arm-profiles/{id}/actions/disarm": "disarmExternalArmProfile",
  "POST /v1/sirens/{id}/play": "playSiren",
  "POST /v1/relays/{id}/outputs/{outputId}/activate": "activateRelayOutput",
  "POST /v1/alarm-hubs/{id}/outputs/{outputId}/trigger": "triggerAlarmHubOutput",
  "GET /v1/nvrs": "getNvr",
  "POST /v1/files/{fileType}": "uploadFile",
  "POST /v1/pos/cameras/{id}/transactions": "createPosTransaction",
  "GET /v1/subscribe/devices": "subscribeDevices",
  "GET /v1/subscribe/events": "subscribeEvents",
  "GET /v1/subscribe/updates": "subscribeUpdates",
};

const spec = (
  name: string,
  file: string,
  namespace: string,
  serviceName: string,
  extra: Partial<OpenApiConvertOptions> = {},
) => ({
  name,
  specPath: `specs/spec-mirror-unifi/specs/${file}.json`,
  options: { namespace, serviceName, ...extra },
});

await runOpenApiConvert({
  root,
  specs: [
    spec("network", "network", "com.ui.network", "UniFiNetwork"),
    // `binaryTypes`: the camera snapshot (`image/jpeg`) and the floor-plan
    // assets (`image/jpeg`, `image/png`) answer bytes.
    spec("protect", "protect", "com.ui.protect", "UniFiProtect", {
      operationNames: (_id, ctx) => PROTECT_NAMES[`${ctx.method.toUpperCase()} ${ctx.path}`],
      binaryTypes: true,
    }),
    spec("innerspace", "innerspace", "com.ui.innerspace", "UniFiInnerSpace", { binaryTypes: true }),
    spec("mobility", "mobility", "com.ui.mobility", "UniFiMobility"),
    spec("site_manager", "site-manager", "com.ui.sitemanager", "UniFiSiteManager"),
  ],
  options: {
    // Required by the converter; every spec above overrides both.
    namespace: "com.ui",
    serviceName: "UniFi",
    skipDeprecated: true,
  },
});

const WEB_SOCKET_TRAIT = "com.ui#webSocket";
const RAW_RESPONSE_TRAIT = "com.distilled.openapi#rawResponse";

const closure = (
  shapes: Record<string, any>,
  id: string,
  seen = new Set<string>(),
): Set<string> => {
  if (seen.has(id) || id.startsWith("smithy.api#")) return seen;
  const shape = shapes[id];
  if (shape === undefined) throw new Error(`${id} is not a shape`);
  seen.add(id);
  const refs = [
    ...Object.values<any>(shape.members ?? {}),
    shape.member,
    shape.key,
    shape.value,
  ].filter((ref) => ref?.target !== undefined);
  for (const ref of refs) closure(shapes, ref.target, seen);
  return seen;
};

/**
 * Moves each operation marked {@link WEB_SOCKET_TRAIT} into a model of its own,
 * `<resource>_<operation>`, as one event message that carries its 200 body.
 */
const splitWebSockets = async (resource: string): Promise<void> => {
  const file = path.join(root, ".generated-specs", `${resource}.json`);
  const model = readModel(file);
  const shapes: Record<string, any> = model.shapes;
  const split = new Set<string>();
  for (const [id, op] of Object.entries<any>(shapes)) {
    if (op.type !== "operation" || op.traits?.[WEB_SOCKET_TRAIT] === undefined) continue;
    const [namespace, name] = id.split("#") as [string, string];
    const output = shapes[op.output?.target];
    if (output?.type !== "structure")
      throw new Error(`${id}: a WebSocket subscription has no 200 body`);
    const members = Object.values<any>(output.members ?? {});
    const raw = members.length === 1 && RAW_RESPONSE_TRAIT in (members[0].traits ?? {});
    const body: string = raw ? members[0].target : op.output.target;
    const own = new Set(closure(shapes, body));
    // An inline body is named `<operation>ResponseBody`.
    const renamed = new Map(
      [`${id}ResponseBody`, op.output.target]
        .filter((from) => own.has(from))
        .map((from) => [from, `${id}Message`] as const),
    );
    const target = (ref: string) => renamed.get(ref) ?? ref;
    const retarget = (value: any): any =>
      Array.isArray(value)
        ? value.map(retarget)
        : value !== null && typeof value === "object"
          ? Object.fromEntries(
              Object.entries(value).map(([k, v]) => [
                k,
                k === "target" && typeof v === "string" ? target(v) : retarget(v),
              ]),
            )
          : value;
    const { [WEB_SOCKET_TRAIT]: _, "smithy.api#http": _http, ...traits } = op.traits;
    const { "com.distilled.telemetry#operation": _telemetry, ...messageTraits } = traits;
    const service = `${namespace}#${name}Subscription`;
    const message = {
      smithy: model.smithy,
      metadata: { suppressions: model.metadata?.suppressions ?? [] },
      shapes: {
        ...Object.fromEntries(
          [...own].map((shape) => [target(shape), retarget(structuredClone(shapes[shape]))]),
        ),
        [id]: {
          type: "operation",
          input: { target: target(body) },
          output: { target: "smithy.api#Unit" },
          traits: { ...messageTraits, [MESSAGE_TRAIT]: { kind: "event", type: "frame" } },
        },
        [service]: {
          type: "service",
          version: "1",
          operations: [{ target: id }],
          traits: { "smithy.api#title": `${name} subscription` },
        },
      },
    };
    const model_ = `${resource}_${name.replace(/(?<!^)([A-Z])/g, "_$1").toLowerCase()}`;
    writeModel(path.join(root, ".generated-specs", `${model_}.json`), message);
    split.add(model_);
    delete shapes[id];
  }
  if (split.size === 0) return;
  syncServiceOperations(model);
  writeModel(file, model);
  await finalizeConvert({ root, include: (model) => split.has(model) });
};

await splitWebSockets("protect");
