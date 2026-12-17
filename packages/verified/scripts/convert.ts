#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn Verified's two API descriptions into Smithy 2.0 JSON
 * models, one per API.
 *
 * Input:  specs/spec-mirror-verified/specs/esign.json  (Swagger 2.0)
 *         specs/spec-mirror-verified/specs/aml.json    (OpenAPI 3.0)
 *         patches/<api>/*.json
 * Output: .generated-specs/<api>.json
 *
 * The eSign API lives under `https://app.verified.eu/api` and the AML API
 * under `https://app.verified.eu/api/aml/v1`, so each model becomes its own
 * service module with its own protocol (see src/protocol.ts).
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "esign",
      specPath: "specs/spec-mirror-verified/specs/esign.json",
      options: { namespace: "com.verified.esign", serviceName: "Esign" },
    },
    {
      name: "aml",
      specPath: "specs/spec-mirror-verified/specs/aml.json",
      options: { namespace: "com.verified.aml", serviceName: "Aml" },
    },
  ],
  options: {
    namespace: "com.verified",
    serviceName: "Verified",
    skipDeprecated: true,
  },
});
