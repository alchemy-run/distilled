// The gRPC transports for Cloudflare Workers, over HTTP/1.1 and HTTP/2. They
// load `cloudflare:sockets` through a variable, so a bundler must leave that
// import for workerd to resolve. Run with `--import ./sockets-hooks.mjs`,
// which resolves it to a stub whose `connect` throws "stub socket opened":
// that message means the bundled import reached the runtime's module.
import * as CloudflareHttp2 from "@distilled.cloud/core/grpc-transport-cloudflare-http2";
import * as CloudflareSockets from "@distilled.cloud/core/grpc-transport-cloudflare-sockets";
import * as Effect from "effect/Effect";
import * as HttpClientRequest from "effect/http/HttpClientRequest";

for (const [name, client] of [
  ["cloudflare:sockets", CloudflareSockets.client],
  ["cloudflare:sockets HTTP/2", CloudflareHttp2.client],
]) {
  const error = await Effect.runPromise(
    Effect.flip(client.execute(HttpClientRequest.post("https://example.com/x"))),
  );
  const cause = error.reason?.cause;
  console.log(`${name} connect: ${cause instanceof Error ? cause.message : String(cause)}`);
}
