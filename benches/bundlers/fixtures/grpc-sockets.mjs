// The gRPC transport for Cloudflare Workers. It loads `cloudflare:sockets`
// through a variable, so a bundler must leave that import for workerd to
// resolve. Run with `--import ./sockets-hooks.mjs`, which resolves it to a
// stub whose `connect` throws "stub socket opened": that message means the
// bundled import reached the runtime's module.
import { GrpcTransport } from "@distilled.cloud/core/grpc-transport";
import * as CloudflareHttp2 from "@distilled.cloud/core/grpc-transport-cloudflare-http2";
import * as CloudflareSockets from "@distilled.cloud/core/grpc-transport-cloudflare-sockets";
import * as Effect from "effect/Effect";
import * as HttpClientRequest from "effect/http/HttpClientRequest";

/** Sends a request through the transport the layer provides; why it failed. */
const connect = (layer) =>
  Effect.gen(function* () {
    const client = yield* GrpcTransport;
    const error = yield* Effect.flip(
      client.execute(HttpClientRequest.post("https://example.com/x")),
    );
    const cause = error.reason?.cause;
    return cause instanceof Error ? cause.message : String(cause);
  }).pipe(Effect.provide(layer), Effect.runPromise);

console.log(`cloudflare:sockets connect: ${await connect(CloudflareSockets.layer)}`);
console.log(`cloudflare:sockets HTTP/2 connect: ${await connect(CloudflareHttp2.layer)}`);
