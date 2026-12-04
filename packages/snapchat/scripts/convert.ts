#!/usr/bin/env -S node --conditions=bun
/**
 * convert — Snap's OpenAPI descriptions → Smithy JSON models in
 * .generated-specs, one per service.
 *
 * Snap publishes one machine-readable description: the Conversions API v3
 * (github.com/Snapchat/business-sdk-v3-java, `api/openapi.yaml`), mirrored
 * verbatim at `specs/spec-mirror-snapchat/specs/conversions/openapi.yaml`.
 * It becomes the `conversions` service (`@distilled.cloud/snapchat/conversions`).
 * The Marketing (Ads) and Public Profile APIs have no published description;
 * each becomes a service here once Snap publishes one.
 *
 * Patches for a service live in `patches/<service>/`.
 */
import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { parse as parseYaml } from "yaml";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "conversions",
      specPath: "specs/spec-mirror-snapchat/specs/conversions/openapi.yaml",
      options: {
        namespace: "com.snapchat.conversions",
        serviceName: "SnapchatConversions",
      },
    },
  ],
  parse: (text) => parseYaml(text),
  options: {
    namespace: "com.snapchat",
    serviceName: "Snapchat",
  },
});
