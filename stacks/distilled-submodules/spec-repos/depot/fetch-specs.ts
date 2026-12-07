import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const registry = "buf.build/depot/api";
const root = process.argv[2] ?? "../specs";
const pinned = process.argv[3]
  ? (JSON.parse(await readFile(process.argv[3], "utf8")) as {
      revision: string;
      cliTree: string;
      proto: string[];
    })
  : undefined;
const require = createRequire(import.meta.url);
const arch =
  process.platform === "linux" && process.arch === "arm64"
    ? "aarch64"
    : process.platform === "linux" && process.arch === "arm"
      ? "armv7"
      : process.arch;
const bufPackage = require.resolve(`@bufbuild/buf-${process.platform}-${arch}/package.json`);
const buf = join(dirname(bufPackage), "bin", process.platform === "win32" ? "buf.exe" : "buf");
const cliDirectories = ["agent/v1", "cache/v1", "checks/v1"];

// The CLI publishes product APIs that are missing from the Buf module.
const upstream = "https://api.github.com/repos/depot/cli";
const read = async (url: string) => {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(30_000),
    headers:
      token && url.startsWith(`${upstream}/`) ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.text();
};

const temporary = await mkdtemp(join(tmpdir(), "depot-spec-"));
try {
  const revisions = pinned
    ? undefined
    : JSON.parse(
        execFileSync(
          buf,
          [
            "registry",
            "module",
            "commit",
            "list",
            registry,
            "--page-size",
            "1",
            "--format",
            "json",
          ],
          { encoding: "utf8", timeout: 60_000 },
        ),
      );
  const revision = pinned?.revision ?? revisions?.commits?.[0]?.commit;
  if (typeof revision !== "string" || !/^[a-f0-9]{32}$/.test(revision)) {
    throw new Error("Missing Depot API module revision");
  }
  execFileSync(buf, ["export", `${registry}:${revision}`, "--exclude-imports", "-o", temporary], {
    timeout: 90_000,
  });
  const cli = JSON.parse(
    await read(`${upstream}/git/trees/${pinned?.cliTree ?? "main"}?recursive=1`),
  );
  if (typeof cli.sha !== "string" || !/^[a-f0-9]{40}$/.test(cli.sha) || cli.truncated) {
    throw new Error("Incomplete Depot CLI source tree");
  }
  const sources: string[] = cli.tree.map((entry: { path: string }) => entry.path);
  const supplemental = sources.filter((path) =>
    cliDirectories.some((dir) => path.startsWith(`proto/depot/${dir}/`) && path.endsWith(".proto")),
  );
  for (const dir of cliDirectories) {
    if (!supplemental.some((path) => path.startsWith(`proto/depot/${dir}/`))) {
      throw new Error(`Missing Depot CLI protocol definitions for ${dir}`);
    }
  }
  const proto = (await readdir(temporary, { recursive: true })).filter(
    (name) => name.startsWith("depot/") && name.endsWith(".proto"),
  );
  if (
    !proto.includes("depot/core/v1/project.proto") ||
    !proto.includes("depot/sandbox/v1/sandbox.proto")
  ) {
    throw new Error("Incomplete Depot API export");
  }
  const files = await Promise.all([
    ...proto.map(async (name) => [name, await readFile(join(temporary, name), "utf8")] as const),
    ...supplemental.map(
      async (path) =>
        [
          path.replace(/^proto\//, ""),
          await read(`https://raw.githubusercontent.com/depot/cli/${cli.sha}/${path}`),
        ] as const,
    ),
  ]);
  const names = [...new Set(files.map(([name]) => name))].sort();
  if (pinned && JSON.stringify(names) !== JSON.stringify(pinned.proto)) {
    throw new Error("Depot sources do not match the pinned manifest");
  }
  for (const [name, content] of files) {
    if (!/^\s*(?:\/\/[^\n]*\n\s*)*syntax\s*=/.test(content)) {
      throw new Error(`Invalid protobuf source: ${name}`);
    }
  }
  for (const [name, content] of files) {
    const target = join(root, name);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content.replace(/\r\n/g, "\n"));
  }
  await writeFile(
    join(root, "sources.json"),
    JSON.stringify({ registry, revision, cliTree: cli.sha, proto: names }, null, 2) + "\n",
  );
} finally {
  await rm(temporary, { recursive: true, force: true });
}
