/**
 * The portable entry points must resolve through their worker export conditions
 * without pulling in the optional Node peer, even with no Node runtime.
 */

import { builtinModules } from "node:module";
import { rolldown } from "rolldown";
import { expect, it } from "vitest";

it("bundles the portable Docker entry points with worker conditions and no Node dependencies", async () => {
  // Resolve the package's own export map from a virtual file in this package.
  const entry = import.meta.dirname + "/portable-entry.ts";
  const forbidden: Array<string> = [];
  const bundle = await rolldown({
    input: entry,
    platform: "browser",
    resolve: { conditionNames: ["workerd", "worker", "browser", "import", "default"] },
    logLevel: "silent",
    external: (id) => {
      if (
        id.startsWith("node:") ||
        builtinModules.includes(id) ||
        id.startsWith("@effect/platform-node")
      ) {
        forbidden.push(id);
        return true;
      }
      return false;
    },
    plugins: [
      {
        name: "docker-portable-entry",
        resolveId: (id) => (id === entry ? entry : null),
        load: (id) =>
          id === entry
            ? [
                'export * as Docker from "@distilled.cloud/docker";',
                'export * as Endpoint from "@distilled.cloud/docker/Endpoint";',
                'export * as Streams from "@distilled.cloud/docker/Streams";',
                'export * as Exec from "@distilled.cloud/docker/Exec";',
                'export * as Attach from "@distilled.cloud/docker/Attach";',
              ].join("\n")
            : null,
      },
    ],
  });
  const { output } = await bundle.generate({ format: "esm" });
  expect(forbidden).toEqual([]);
  const modules = output.flatMap((item) => (item.type === "chunk" ? item.moduleIds : []));
  expect(modules.some((id) => id.endsWith("/packages/docker/src/Endpoint.ts"))).toBe(true);
  expect(modules.some((id) => id.endsWith("/packages/docker/src/Streams.ts"))).toBe(true);
  expect(modules.some((id) => id.endsWith("/packages/docker/src/Exec.ts"))).toBe(true);
  expect(modules.some((id) => id.endsWith("/packages/docker/src/Attach.ts"))).toBe(true);
  expect(modules.some((id) => id.endsWith("/packages/docker/src/index.ts"))).toBe(true);
  expect(
    modules.some((id) => id.includes("platform-node") || id.endsWith("/NodeHttpClient.ts")),
  ).toBe(false);
}, 60_000);
