// A Worker that holds boxd's two-way `Exec` call open over `cloudflare:sockets`.
// `?api=` is the gRPC server. Bundled from source: workerd/two-way-grpc.test.ts.
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Stream from "effect/Stream";
import { credentials } from "../../../packages/boxd/src/credentials.ts";
import * as Exec from "../../../packages/boxd/src/exec.ts";
import * as CloudflareHttp2 from "../../../packages/core/src/grpc-transport-cloudflare-http2.ts";

const output = () => Stream.map(Exec.output(), Result.getOrThrow);

const programs = {
  // Each line is sent only after the answer to the one before it.
  "/talk": Effect.gen(function* () {
    yield* Exec.write({ vmId: "vm", command: "cat" });
    yield* Exec.write({ stdin: true, data: btoa("0") });
    return yield* output().pipe(
      Stream.tap(({ data }) => {
        if (data === "") return Effect.void;
        const n = Number(atob(data));
        return n === 3 ? Exec.end() : Exec.write({ stdin: true, data: btoa(String(n + 1)) });
      }),
      Stream.map(({ data, exitCode }) => (data === "" ? exitCode : atob(data))),
      Stream.runCollect,
    );
  }),
  // 3 MB each way, past every flow-control window, read only once all is sent.
  "/big": Effect.gen(function* () {
    yield* Exec.write({ vmId: "vm", command: "cat" });
    const data = btoa("x".repeat(300_000));
    for (let i = 0; i < 10; i++) yield* Exec.write({ stdin: true, data });
    yield* Exec.end();
    return yield* Stream.runFold(
      output(),
      () => 0,
      (size, chunk) => size + atob(chunk.data).length,
    );
  }),
  "/gone": Exec.write({ vmId: "gone" }).pipe(
    Effect.andThen(Effect.flip(Stream.runDrain(output()))),
    Effect.map((error) => error._tag),
  ),
  "/leave": Exec.write({ vmId: "vm", command: "cat" }).pipe(
    Effect.andThen(Exec.write({ stdin: true, data: btoa("x") })),
    Effect.andThen(Stream.runHead(output())),
    Effect.as("left"),
  ),
};

export default {
  async fetch(request) {
    const { pathname, searchParams } = new URL(request.url);
    const program = programs[pathname];
    if (program === undefined) return new Response("ready");
    const result = await Effect.runPromise(
      program.pipe(
        Effect.provide(Exec.connect()),
        Effect.provide(CloudflareHttp2.layer),
        Effect.provide(
          credentials({ token: Redacted.make("token"), apiBaseUrl: searchParams.get("api") }),
        ),
        Effect.provide(FetchHttpClient.layer),
        Effect.catch((error) => Effect.succeed({ failed: String(error) })),
      ),
    );
    return Response.json(result);
  },
};
