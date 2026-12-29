#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn Kalshi's REST OpenAPI documents into Smithy 2.0 JSON
 * models, one per document.
 *
 * Input:  specs/spec-mirror-kalshi/specs/openapi.yaml        (Trade API v2)
 *         specs/spec-mirror-kalshi/specs/perps_openapi.yaml  (perpetuals)
 * Output: .generated-specs/{trade,perps}.json
 *
 * Both documents describe the same host and `/trade-api/v2` base, so the two
 * modules share one protocol (see src/protocol.ts).
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { parse as parseYaml } from "yaml";

/**
 * Kalshi hides operations that have not launched from its published docs
 * with `x-excluded: true` (for example the event-contract exit triggers,
 * "hidden from the published docs until event-contract TP/SL launches").
 */
const isUnreleased = (op: Record<string, any>): boolean => op["x-excluded"] === true;

const spec = (name: string, file: string, serviceName: string) => ({
  name,
  specPath: `specs/spec-mirror-kalshi/specs/${file}`,
  options: { namespace: `com.kalshi.${name}`, serviceName },
});

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [spec("trade", "openapi.yaml", "Trade"), spec("perps", "perps_openapi.yaml", "Perps")],
  parse: (text) => parseYaml(text),
  options: {
    namespace: "com.kalshi",
    serviceName: "Kalshi",
    skipDeprecated: true,
    statusToErrorClass: {},
    unstableOperation: isUnreleased,
  },
});
