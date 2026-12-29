// "Alchemy worker-shaped" entry: two deep imports across providers —
// S3 GetObject + Cloudflare Workers listScripts.
import * as AwsCredentials from "@distilled.cloud/aws/Credentials";
import * as s3 from "@distilled.cloud/aws/s3";
import * as CfCredentials from "@distilled.cloud/cloudflare/Credentials";
import * as workers from "@distilled.cloud/cloudflare/workers";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";

const layer = Layer.mergeAll(
  AwsCredentials.fromCredentials(
    {
      accessKeyId: Redacted.make("AKIA_BENCH"),
      secretAccessKey: Redacted.make("bench"),
    },
    "us-east-1",
  ),
  CfCredentials.fromApiToken({ apiToken: Redacted.make("bench-token") }),
  FetchHttpClient.layer,
);

const program = Effect.gen(function* () {
  const object = yield* s3.getObject({
    Bucket: "bench-bucket",
    Key: "bench-key",
  });
  const scripts = yield* workers.listLegacyScripts
    .items({ accountId: "bench-account" })
    .pipe(Stream.runCount);
  return { size: object.ContentLength ?? 0, scripts };
}).pipe(Effect.provide(layer));

export default {
  fetch: () => Effect.runPromise(program).then((out) => new Response(JSON.stringify(out))),
};
