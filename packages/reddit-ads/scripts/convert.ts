#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn the Reddit Ads API v3 OpenAPI 3.1 spec into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-reddit-ads/specs/openapi.json  (spec submodule)
 * Output: .generated-specs/reddit-ads.json
 */
import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "reddit-ads",
      specPath: "specs/spec-mirror-reddit-ads/specs/openapi.json",
    },
  ],
  options: {
    namespace: "com.reddit.ads",
    serviceName: "RedditAds",
    skipDeprecated: true,
    statusToErrorClass: {
      "400": "BadRequest",
      "403": "Forbidden",
      "404": "NotFound",
      "409": "Conflict",
      "410": "Gone",
      "422": "UnprocessableEntity",
    },
  },
});
