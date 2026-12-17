/**
 * The generate CLI of a JSON-RPC SDK (dev-time only): each model convert
 * writes becomes `<outDir>/<model>.ts`, its types and schemas, and
 * `<outDir>/<model>/<peer>.ts` for each peer (see `./jsonrpc-emit.ts`).
 * A model marked `smithy.api#unstable` (see `./stability.ts`) goes to
 * `unstableOutDir` instead. A run is authoritative: any other module under
 * either directory is removed.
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
import { isUnstable, UNSTABLE_TRAIT } from "./stability.ts";

export interface JsonRpcGeneratorCliOptions {
  readonly description: string;
  /** Absolute package root. */
  readonly root: string;
  /** Run the package's convert, usually `() => import("./convert.ts")`. */
  readonly convert: () => unknown;
  /** Output directory, relative to root. Default `src/services`. */
  readonly outDir?: string;
  /**
   * Output directory, relative to root, for the models marked
   * `smithy.api#unstable`, which the package exports as `./unstable/*`.
   * Usually `src/unstable-services`. Without it, a marked model fails the
   * run: its module would have no import path.
   */
  readonly unstableOutDir?: string;
  /** The output module's name, when it isn't the model's filename. */
  readonly resourceName?: (ctx: { readonly model: any; readonly file: string }) => string;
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
      const stableOutDir = path.resolve(options.root, options.outDir ?? "src/services");
      const unstableOutDir =
        options.unstableOutDir === undefined
          ? undefined
          : path.resolve(options.root, options.unstableOutDir);
      const outDirs = unstableOutDir ? [stableOutDir, unstableOutDir] : [stableOutDir];
      yield* Console.log(`⚙️  generate\n   Smithy: ${smithyDir}`);
      for (const outDir of outDirs) yield* Console.log(`   Output: ${outDir}`);

      const converted = yield* Effect.promise(() => collectModels(options.convert));
      const models = [...converted]
        .filter(([file]) => path.dirname(file) === smithyDir)
        .sort(([a], [b]) => a.localeCompare(b));
      if (models.length === 0) {
        return yield* Effect.die(new Error(`convert wrote no models to ${smithyDir}`));
      }

      const written = new Set<string>();
      const write = (outDir: string, relative: string, code: string) =>
        Effect.gen(function* () {
          const file = path.join(outDir, relative);
          if (written.has(file)) {
            return yield* Effect.die(
              new Error(`two models write ${path.relative(options.root, file)}`),
            );
          }
          yield* fs.makeDirectory(path.dirname(file), { recursive: true });
          yield* fs.writeFileString(file, toLatin1(annotateNestedCalls(code, relative), relative));
          written.add(file);
        });

      let operations = 0;
      for (const [file, text] of models) {
        const model = JSON.parse(text);
        const resource =
          options.resourceName?.({ model, file: path.basename(file) }) ??
          path.basename(file, ".json");
        const marked = Object.values<any>(model.shapes ?? {}).some(
          (s) => s?.type === "operation" && s.traits?.[UNSTABLE_TRAIT] !== undefined,
        );
        if (marked) {
          return yield* Effect.die(
            new Error(
              `${path.basename(file)}: a JSON-RPC model is unstable as a whole, mark its service instead of its operations`,
            ),
          );
        }
        const unstable = isUnstable(model);
        if (unstable && !unstableOutDir) {
          return yield* Effect.die(
            new Error(
              `${path.basename(file)} is marked smithy.api#unstable, but this package sets no unstableOutDir — set it and export ./unstable/*`,
            ),
          );
        }
        const outDir = unstable && unstableOutDir ? unstableOutDir : stableOutDir;
        const label = path.relative(options.root, path.join(outDir, resource));
        const generated = generateJsonRpc(model, options.spec(model, resource));
        operations += generated.operations;
        yield* write(
          outDir,
          `${resource}.ts`,
          dedupeSchemas(generated.shapes, `${resource}.ts`).code,
        );
        for (const peer of generated.peers) {
          yield* write(outDir, `${resource}/${peer.peer}.ts`, peer.code);
          yield* Console.log(
            `   ${label}/${peer.peer}: sends ${peer.outbound}, handles ${peer.inbound}`,
          );
        }
      }

      for (const outDir of outDirs) {
        if (!(yield* fs.exists(outDir))) continue;
        const stale = (yield* fs.readDirectory(outDir, { recursive: true }))
          .map((name) => path.join(outDir, name))
          .filter((file) => file.endsWith(".ts") && !written.has(file));
        for (const file of stale) {
          yield* fs.remove(file);
          yield* Console.log(`   removed ${path.relative(options.root, file)}`);
        }
        yield* formatGenerated(outDir);
      }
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
