#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn bunny.net's OpenAPI documents into Smithy 2.0 JSON models,
 * one per API.
 *
 * Input:  specs/spec-mirror-bunny/specs/<api>.json
 *         patches/<api>/*.json  (RFC-6902 patches to the Smithy models)
 * Output: .generated-specs/<api>.json
 *
 * Each document becomes its own service module, with the protocol of its
 * host (see src/protocol.ts). Operation names are in operation-names.ts.
 */

import * as path from "node:path";
import type { OpenApiConvertOptions } from "@distilled.cloud/dev/codegen/openapi";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import {
  CONTAINERS_OPERATION_NAMES,
  CORE_OPERATION_NAMES,
  LOGGING_OPERATION_NAMES,
  ORIGIN_ERRORS_OPERATION_NAMES,
  SCRIPTING_OPERATION_NAMES,
  SHIELD_OPERATION_NAMES,
  STORAGE_OPERATION_NAMES,
  STREAM_OPERATION_NAMES,
} from "./operation-names.ts";

/**
 * Names for an API whose operation ids can't be used: every operation has
 * one in `names`, and one without fails the run, so an operation the spec
 * gains is named before it ships.
 */
const named =
  (api: string, names: Readonly<Record<string, string>>): OpenApiConvertOptions["operationNames"] =>
  (operationId, { method, path }) => {
    const key = `${method.toUpperCase()} ${path}`;
    const name = names[key];
    if (name === undefined) {
      throw new Error(
        `bunny ${api}: no name for "${key}" (${operationId || "no operationId"}); add one to scripts/operation-names.ts`,
      );
    }
    return name;
  };

const spec = (name: string, serviceName: string, options: Partial<OpenApiConvertOptions> = {}) => ({
  name,
  specPath: `specs/spec-mirror-bunny/specs/${name}.json`,
  options: {
    namespace: `net.bunny.${name.replace(/-/g, "")}`,
    serviceName,
    ...options,
  },
});

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    spec("core", "Core", { operationNames: named("core", CORE_OPERATION_NAMES) }),
    spec("scripting", "Scripting", {
      operationNames: named("scripting", SCRIPTING_OPERATION_NAMES),
      // Edge Script logs are served from their own host (src/protocol.ts).
      servers: { "https://scripting-logging.bunny.net": "scriptingLogs" },
    }),
    spec("containers", "Containers", { operationNames: CONTAINERS_OPERATION_NAMES }),
    spec("database", "Database"),
    spec("shield", "Shield", { operationNames: SHIELD_OPERATION_NAMES }),
    spec("stream", "Stream", { operationNames: named("stream", STREAM_OPERATION_NAMES) }),
    spec("logging", "Logging", { operationNames: named("logging", LOGGING_OPERATION_NAMES) }),
    spec("storage", "Storage", {
      operationNames: named("storage", STORAGE_OPERATION_NAMES),
      // An upload's `Checksum` header.
      headerParams: true,
    }),
    spec("origin-errors", "OriginErrors", {
      operationNames: named("origin-errors", ORIGIN_ERRORS_OPERATION_NAMES),
    }),
  ],
  options: {
    namespace: "net.bunny",
    serviceName: "Bunny",
    skipDeprecated: true,
    // Storage files and Stream video uploads are raw bytes.
    binaryTypes: true,
  },
});
