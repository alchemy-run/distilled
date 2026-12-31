import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const lockfile = new URL("../pnpm-lock.yaml", import.meta.url);
const entry =
  /^ {2}'?(?:@alchemy\.run\/[\w-]+|alchemy)@https:\/\/pkg\.alchemy\.run\/[^\s'(]+\/branch:main'?:\n(?: {4}.*\n)+\n/gm;

const before = readFileSync(lockfile, "utf8");
const found = before.match(entry)?.length ?? 0;
if (found === 0) {
  throw new Error("pnpm-lock.yaml has no alchemy branch:main entry; did its format change?");
}
console.log(`Resolving ${found} alchemy main builds again.`);

// pnpm resolves a tarball URL only once: it reuses the lockfile entry, then its cache directory.
writeFileSync(lockfile, before.replace(entry, ""));
const cache = mkdtempSync(join(tmpdir(), "alchemy-main-"));
const install = spawnSync("pnpm", ["install", "--fix-lockfile", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, XDG_CACHE_HOME: cache },
});
rmSync(cache, { recursive: true, force: true });
if (install.status !== 0) {
  writeFileSync(lockfile, before);
  process.exit(install.status ?? 1);
}
