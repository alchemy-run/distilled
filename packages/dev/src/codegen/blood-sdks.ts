/**
 * The SDKs that have a Blood twin: one per generate script. A package can hold
 * several, such as `@distilled.cloud/meta` with `meta/threads` and
 * `meta/whatsapp`, and each gets a `blood/` folder of its own.
 */

import { existsSync, readdirSync } from "node:fs";
import * as path from "node:path";

export interface BloodSdk {
  /** Its folder under `blood/`, e.g. `meta-threads`. */
  readonly name: string;
  /** Its package's folder, `packages/meta`. */
  readonly root: string;
  /** The script that converts its models. */
  readonly script: string;
  /** The folder of `credentials.ts` and `errors.ts`. */
  readonly src: string;
  /** The folder of `services/`. */
  readonly modules: string;
  /** Its stable services under `modules`: `services`, or a folder of it. */
  readonly services: string;
  /** Whether it is a GraphQL query builder, and not Smithy operations. */
  readonly graphql: boolean;
}

/** `services`, or the one folder in it that holds the modules (`services/graph`). */
const servicesOf = (modules: string): string => {
  const dir = path.join(modules, "services");
  if (!existsSync(dir)) return "services";
  const entries = readdirSync(dir, { withFileTypes: true });
  const folders = entries.filter((e) => e.isDirectory());
  return folders.length === 1 && !entries.some((e) => e.name.endsWith(".ts"))
    ? `services/${folders[0].name}`
    : "services";
};

/** Packages of which the whole SDK is a query builder. */
const GRAPHQL = new Set(["hashnode", "linear", "railway"]);

export const bloodSdks = (repo: string): BloodSdk[] => {
  const out: BloodSdk[] = [];
  for (const pkg of readdirSync(path.join(repo, "packages")).sort()) {
    const root = path.join(repo, "packages", pkg);
    const scripts = path.join(root, "scripts");
    if (!existsSync(scripts)) continue;
    const src = path.join(root, "src");
    const main = path.join(scripts, "generate.ts");
    if (existsSync(main)) {
      const graphql = GRAPHQL.has(pkg);
      const script = graphql ? path.join(scripts, "convert.ts") : main;
      out.push({ name: pkg, root, script, src, modules: src, services: servicesOf(src), graphql });
    }
    const queries = path.join(scripts, "convert-graphql.ts");
    if (existsSync(queries)) {
      out.push({
        name: `${pkg}-graphql`,
        root,
        script: queries,
        src,
        modules: src,
        services: "services",
        graphql: true,
      });
    }
    for (const entry of readdirSync(scripts, { withFileTypes: true })) {
      const script = path.join(scripts, entry.name, "generate.ts");
      if (!entry.isDirectory() || !existsSync(script)) continue;
      const own = path.join(src, entry.name);
      // Meta's `graph` is the package's root export.
      const modules = existsSync(own) ? own : src;
      out.push({
        name: modules === src ? pkg : `${pkg}-${entry.name}`,
        root,
        script,
        src: existsSync(path.join(own, "credentials.ts")) ? own : src,
        modules,
        services: servicesOf(modules),
        graphql: false,
      });
    }
  }
  return out;
};
