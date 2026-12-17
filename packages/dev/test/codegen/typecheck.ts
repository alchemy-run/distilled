import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "../../../..");
const devRoot = path.join(repoRoot, "packages/dev");
const tsrs = path.join(repoRoot, "node_modules/.bin/tsrs");

/** Type-check the fixtures; the errors, each with its source line. */
export const typecheck = (files: Record<string, string>): string[] => {
  const cache = path.join(devRoot, "node_modules/.cache");
  fs.mkdirSync(cache, { recursive: true });
  const dir = fs.mkdtempSync(path.join(cache, "schema-type-"));
  try {
    for (const [file, code] of Object.entries(files)) {
      fs.writeFileSync(path.join(dir, file), code);
    }
    fs.writeFileSync(
      path.join(dir, "tsconfig.json"),
      JSON.stringify({
        extends: path.join(repoRoot, "tsconfig.base.json"),
        include: ["*.ts"],
        compilerOptions: {
          noCheck: false,
          noEmit: true,
          paths: { "@distilled.cloud/core/*": [path.join(repoRoot, "packages/core/src/*")] },
        },
      }),
    );
    const run = spawnSync(tsrs, ["-p", path.join(dir, "tsconfig.json")], {
      cwd: dir,
      encoding: "utf8",
    });
    if (run.error) throw run.error;
    const output = `${run.stdout}${run.stderr}`;
    if (run.status === 0) return [];
    // `file.ts(line,col): error …` → the error and the line it points at.
    const errors = output
      .split(/\n(?=\S)/)
      .filter((e) => e.trim())
      .map((e) => {
        const m = /^([\w.-]+\.ts)\((\d+),\d+\)/.exec(e.trim());
        const line = m
          ? fs.readFileSync(path.join(dir, m[1]!), "utf8").split("\n")[Number(m[2]) - 1]
          : "";
        return `${e.trim()}\n  at: ${line?.trim()}`;
      });
    return errors.length ? errors : [output || `tsrs exited with ${run.status}`];
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};
