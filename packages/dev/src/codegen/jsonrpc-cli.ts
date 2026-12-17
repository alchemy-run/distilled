/**
 * The generate CLI of a JSON-RPC SDK (dev-time only): each model convert
 * writes becomes `<outDir>/<model>.ts`, its types and schemas, and
 * `<outDir>/<model>/<peer>.ts` for each peer (see `./jsonrpc-emit.ts`).
 * A run is authoritative: any other module under `outDir` is removed.
 */

import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Console, Effect } from "effect";
import { Command } from "effect/cli";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";
import { dedupeSchemas } from "./dedupe.ts";
import { formatGenerated } from "./format.ts";
import { stampGeneratedAt } from "./generated-at.ts";
import { generateJsonRpc, type JsonRpcEmitOptions } from "./jsonrpc-emit.ts";
import { toLatin1 } from "./latin1.ts";
import { collectModels } from "./models.ts";
import { annotateNestedCalls } from "./pure.ts";

export interface JsonRpcGeneratorCliOptions {
  readonly description: string;
  /** Absolute package root. */
  readonly root: string;
  /** Run the package's convert, usually `() => import("./convert.ts")`. */
  readonly convert: () => unknown;
  /** Output directory, relative to root. Default `src/services`. */
  readonly outDir?: string;
  readonly spec: (model: any, resource: string) => JsonRpcEmitOptions;
}

export const runJsonRpcGeneratorCli = (options: JsonRpcGeneratorCliOptions): void => {
  const command = Command.make(
    "generate",
    {},
    Effect.fn(function* () {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const smithyDir = path.resolve(options.root, ".generated-specs");
      const outDir = path.resolve(options.root, options.outDir ?? "src/services");
      yield* Console.log(`⚙️  generate\n   Smithy: ${smithyDir}\n   Output: ${outDir}`);

      const converted = yield* Effect.promise(() => collectModels(options.convert));
      const models = [...converted]
        .filter(([file]) => path.dirname(file) === smithyDir)
        .sort(([a], [b]) => a.localeCompare(b));
      if (models.length === 0) {
        return yield* Effect.die(new Error(`convert wrote no models to ${smithyDir}`));
      }

      const written = new Set<string>();
      const write = (relative: string, code: string) =>
        Effect.gen(function* () {
          const file = path.join(outDir, relative);
          yield* fs.makeDirectory(path.dirname(file), { recursive: true });
          yield* fs.writeFileString(file, toLatin1(annotateNestedCalls(code, relative), relative));
          written.add(file);
        });

      let operations = 0;
      for (const [file, text] of models) {
        const resource = path.basename(file, ".json");
        const model = JSON.parse(text);
        const generated = generateJsonRpc(model, options.spec(model, resource));
        operations += generated.operations;
        yield* write(`${resource}.ts`, dedupeSchemas(generated.shapes, `${resource}.ts`).code);
        for (const peer of generated.peers) {
          yield* write(`${resource}/${peer.peer}.ts`, peer.code);
          yield* Console.log(
            `   ${resource}/${peer.peer}: sends ${peer.outbound}, handles ${peer.inbound}`,
          );
        }
      }

      const stale = (yield* fs.readDirectory(outDir, { recursive: true }))
        .map((name) => path.join(outDir, name))
        .filter((file) => file.endsWith(".ts") && !written.has(file));
      for (const file of stale) {
        yield* fs.remove(file);
        yield* Console.log(`   removed ${path.relative(options.root, file)}`);
      }

      yield* formatGenerated(outDir);
      yield* Console.log(`\n✅ Generated ${operations} methods across ${models.length} models.`);
      const stamp = stampGeneratedAt(options.root);
      yield* Console.log(`   package.json distilled.generatedAt = ${stamp.generatedAt}`);
      yield* Console.log(
        `   package.json distilled.specUpdatedAt = ${stamp.specUpdatedAt ?? "(unknown, unchanged)"}`,
      );
    }),
  ).pipe(Command.withDescription(options.description));

  NodeRuntime.runMain(
    Effect.provide(Command.run(command, { version: "1.0.0" }), NodeServices.layer),
  );
};
