// pnpm never re-resolves a tarball URL that has a lockfile entry, not even in `pnpm update`.
import { readFileSync, writeFileSync } from "node:fs";

const lockfile = new URL("../pnpm-lock.yaml", import.meta.url);
const entry =
  /^ {2}'?(?:@alchemy\.run\/[\w-]+|alchemy)@https:\/\/pkg\.alchemy\.run\/[^\s'(]+\/branch:main'?:\n(?: {4}.*\n)+\n/gm;

const before = readFileSync(lockfile, "utf8");
const found = before.match(entry)?.length ?? 0;
if (found === 0) {
  throw new Error("pnpm-lock.yaml has no alchemy branch:main entry; did its format change?");
}
writeFileSync(lockfile, before.replace(entry, ""));
console.log(`Resolving ${found} alchemy main builds again.`);
