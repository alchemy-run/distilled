/**
 * Request Builder - wraps Protocol and Middleware to build complete requests.
 *
 * This layer:
 * 1. Uses the Protocol to serialize the input into a Request
 * 2. Applies middleware (e.g., checksum computation)
 * 3. Adds common headers
 *
 * Core fills missing idempotency tokens before the input gets here, once
 * per call (`@distilled.cloud/core/api`).
 *
 * This is independently testable without making HTTP requests.
 */

import * as Effect from "effect/Effect";
import { getMiddleware } from "../traits.ts";
import type { Operation } from "./operation.ts";
import type { ProtocolHandler, SerializeError } from "./protocol.ts";
import type { Request } from "./request.ts";

/**
 * Create a request builder for a given operation and its (loaded) protocol
 * handler: serializes, applies middleware
 * (checksums) and adds the common headers.
 * Fails with what the protocol's `serialize` fails with, and with
 * `SdkError` when a middleware module does not load.
 */
export const makeRequestBuilder = (
  operation: Operation,
  protocol: ProtocolHandler,
): ((input: unknown) => Effect.Effect<Request, SerializeError>) => {
  const inputSchema = operation.input;
  const middleware = getMiddleware(inputSchema.ast);
  if (!middleware.length) {
    return (input) => Effect.map(protocol.serialize(input), withUserAgent);
  }

  return Effect.fnUntraced(function* (input: unknown) {
    let request = yield* protocol.serialize(input);
    // Apply annotation-based middleware (e.g., checksum)
    for (const mw of middleware) {
      request = yield* mw(inputSchema, request);
    }
    return withUserAgent(request);
  });
};

/** Add the common headers. */
const withUserAgent = (request: Request): Request => ({
  ...request,
  headers: { ...request.headers, "User-Agent": "distilled-aws/1.0" },
});
