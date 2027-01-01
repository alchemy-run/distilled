/**
 * Per-package spec-patch statistics for the /shame page and the homepage
 * award. Read-only over `packages/<dir>/{patches,src/services,src/unstable-services}`.
 *
 * "Fixes" are counted from the committed patch files, not by running the
 * generator: one fix per RFC-6902 operation in a file's `patches`.
 *
 * "Operations" are the `API.OperationMethod` / `API.PaginatedOperationMethod`
 * exports in the generated services, plus the root fields a GraphQL package
 * generates into `src/graphql.ts`, so the ratio is fixes per 100 SDK calls
 * either way.
 */

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

export interface PatchStats {
  readonly dir: string;
  readonly files: number;
  readonly fixes: number;
  readonly operations: number;
  /** Fixes per 100 SDK operations; `null` when there are no operations. */
  readonly per100: number | null;
  readonly ops: Readonly<Record<string, number>>;
}

const OP_KINDS = ["add", "remove", "replace", "move", "copy", "test"] as const;

const walk = async (dir: string, out: string[] = []): Promise<string[]> => {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) await walk(p, out);
    else out.push(p);
  }
  return out;
};

const REST_OPERATION = /^export const [A-Za-z0-9_]+: API\.(?:Paginated)?OperationMethod</gm;
const GRAPHQL_ROOT =
  /\broot(?:List|Connection|Leaf)?\(\s*"(?:query|mutation|subscription)",\s*"\w+",\s*(\w+)/g;
const GRAPHQL_NAMESPACE = /^export interface (\w+(?:Query|Mutation)) \{\n([\s\S]*?)^\}/gm;
const GRAPHQL_FIELD = /^  readonly \w+\??:/gm;

const countMatches = async (files: string[], re: RegExp): Promise<number> => {
  let n = 0;
  for (const file of files) {
    if (!file.endsWith(".ts")) continue;
    n += (await readFile(file, "utf8")).match(re)?.length ?? 0;
  }
  return n;
};

/** A root typed `*Query` or `*Mutation` only groups calls (`Eas.account().byName(…)`): count its fields. */
const countGraphQLOperations = async (file: string): Promise<number> => {
  let source: string;
  try {
    source = await readFile(file, "utf8");
  } catch {
    return 0;
  }
  const namespaces = new Map(
    Array.from(source.matchAll(GRAPHQL_NAMESPACE), ([, name, body]) => [
      name,
      body?.match(GRAPHQL_FIELD)?.length ?? 0,
    ]),
  );
  let n = 0;
  for (const [, type] of source.matchAll(GRAPHQL_ROOT)) n += namespaces.get(type) ?? 1;
  return n;
};

/**
 * REST packages declare one `API.OperationMethod` per call under
 * `src/services` and `src/unstable-services` (patches apply to both). A
 * GraphQL API is in `src/graphql.ts`, alone (`railway`) or beside REST
 * services (`expo`).
 */
const countOperations = async (srcDir: string): Promise<number> =>
  (await countMatches(await walk(join(srcDir, "services")), REST_OPERATION)) +
  (await countMatches(await walk(join(srcDir, "unstable-services")), REST_OPERATION)) +
  (await countGraphQLOperations(join(srcDir, "graphql.ts")));

export const readPatchStats = async (packagesDir: string, dir: string): Promise<PatchStats> => {
  const pkgRoot = join(packagesDir, dir);
  const ops: Record<string, number> = {};
  let files = 0;
  let fixes = 0;

  const patchFiles = (await walk(join(pkgRoot, "patches"))).filter((f) => f.endsWith(".json"));
  for (const file of patchFiles) {
    let doc: unknown;
    try {
      doc = JSON.parse(await readFile(file, "utf8"));
    } catch {
      continue;
    }
    files++;
    if (Array.isArray(doc)) {
      fixes += doc.length;
      for (const op of doc) tally(ops, op);
    } else if (doc && typeof doc === "object") {
      const rec = doc as Record<string, unknown>;
      if (Array.isArray(rec.patches)) {
        fixes += rec.patches.length;
        for (const op of rec.patches) tally(ops, op);
      }
    }
  }

  const operations = await countOperations(join(pkgRoot, "src"));

  return {
    dir,
    files,
    fixes,
    operations,
    per100: operations > 0 ? (fixes / operations) * 100 : null,
    ops,
  };
};

const tally = (ops: Record<string, number>, op: unknown): void => {
  const kind =
    op && typeof op === "object" && typeof (op as { op?: unknown }).op === "string"
      ? (op as { op: string }).op
      : "other";
  const key = (OP_KINDS as readonly string[]).includes(kind) ? kind : "other";
  ops[key] = (ops[key] ?? 0) + 1;
};
