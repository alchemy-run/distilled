#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the X API v2 OpenAPI description → a Smithy JSON model in
 * .generated-specs.
 *
 * X publishes ONE OpenAPI 3.0 document for API v2 (mirrored verbatim at
 * `specs/spec-mirror-x/specs/openapi.json`). Its tags split the API into
 * reference pages, not services: every route shares one host, one bearer
 * auth and one error format (`application/problem+json`). So the whole API
 * is one model and one service module, re-exported at the package root
 * (`X.createPosts`).
 *
 * The spec declares no per-status error responses, only `default`, so
 * failures map to core's status classes (see `src/errors.ts`).
 *
 * Pagination, the streaming endpoints and sensitive members are patches in
 * `patches/`.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "x",
      specPath: "specs/spec-mirror-x/specs/openapi.json",
    },
  ],
  options: {
    namespace: "com.x",
    serviceName: "X",
    // The three downloads (compliance job results, DM and Chat media)
    // answer `application/octet-stream`: the caller gets the bytes and the
    // response's `Content-Type`.
    binaryTypes: true,
    // Irregular names, keyed by `METHOD path`; the rest are verbNoun. X's
    // own ids are already verb-first here, and the heuristic would turn
    // `likePost` into `postLike` and `initializeMediaUpload` into
    // `uploadInitializeMedia`.
    operationNames: {
      "POST /2/chat/conversations/{id}/read": "markChatConversationRead",
      "POST /2/media/upload/initialize": "initializeMediaUpload",
      "POST /2/media/upload/{id}/append": "appendMediaUpload",
      "POST /2/media/upload/{id}/finalize": "finalizeMediaUpload",
      "POST /2/users/{id}/blocking": "blockUser",
      "DELETE /2/users/{source_user_id}/blocking/{target_user_id}": "unblockUser",
      "POST /2/users/{id}/followed_lists": "followList",
      "POST /2/users/{id}/likes": "likePost",
      "DELETE /2/users/{id}/likes/{tweet_id}": "unlikePost",
      "POST /2/users/{id}/pinned_lists": "pinList",
      "POST /2/users/{id}/retweets": "repostPost",
      "DELETE /2/users/{id}/retweets/{source_tweet_id}": "unrepostPost",
    },
  },
});
