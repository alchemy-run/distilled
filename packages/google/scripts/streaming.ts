/**
 * Which discovery methods are gRPC server-streaming methods.
 *
 * A discovery document describes a server-streaming method's response as
 * one message, but over REST Google answers a JSON array of those messages.
 * Discovery does not say which methods stream; the protos do
 * (`returns (stream <Message>)`). The mirror lists them in
 * `specs/googleapis/streaming.json`, with each method's host and
 * `google.api.http` bindings, and a discovery method streams when its host,
 * HTTP method and path match one of them (the same match as
 * ./retry-configs.ts).
 *
 * A method that streams `google.api.HttpBody` sends the raw bytes of its
 * body over REST, not a JSON array, so it is left as it is.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { pathKey } from "./retry-configs.ts";

interface StreamingRule {
  readonly host: string;
  readonly http: ReadonlyArray<{ readonly method: string; readonly path: string }>;
  readonly response: string;
}

/** Whether the discovery method at `host`, `httpMethod` and `flatPath` answers a JSON array. */
export type StreamingLookup = (host: string, httpMethod: string, flatPath: string) => boolean;

/** The lookup for the mirror's `specs/` directory, `specsDir`. */
export const loadStreamingMethods = (specsDir: string): StreamingLookup => {
  const file = path.join(specsDir, "googleapis", "streaming.json");
  if (!fs.existsSync(file)) {
    throw new Error(
      `${file} is missing: the spec mirror predates the server-streaming list; run \`pnpm --filter @distilled.cloud/google run specs:update\``,
    );
  }
  const rules: Record<string, StreamingRule> = JSON.parse(fs.readFileSync(file, "utf8"));
  const keys = new Set<string>();
  for (const rule of Object.values(rules)) {
    if (rule.response === "google.api.HttpBody") continue;
    for (const binding of rule.http) {
      keys.add(`${rule.host} ${binding.method.toUpperCase()} ${pathKey(binding.path)}`);
    }
  }
  return (host, httpMethod, flatPath) =>
    keys.has(`${host} ${httpMethod.toUpperCase()} ${pathKey(flatPath)}`);
};
