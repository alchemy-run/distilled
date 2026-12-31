/**
 * Checks that run against every SDK package in the repo. Generated code is
 * tested once, here in core; these catch a package whose hand-written glue
 * drifted from what the generator and protocols expect.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

const PACKAGES = join(import.meta.dirname, "..", "..");

/** Library packages: no generated SDK, so none of the checks apply. `gcp` and `microsoft-graph` only re-export `google` and `microsoft`. */
const LIBRARIES = new Set(["core", "aws4signer", "upload", "dev", "gcp", "microsoft-graph"]);

const sdks = readdirSync(PACKAGES)
  .filter((name) => !LIBRARIES.has(name) && existsSync(join(PACKAGES, name, "package.json")))
  .sort();

/** Packages without a `<Sdk>OpError` union over a REST/RPC protocol, and why. */
const NO_OP_ERROR: Record<string, string> = {
  aws: "re-exports @distilled.cloud/s3's errors, whose CommonErrors include ParseError",
  expo: "GraphQL Query SDK; errors are typed per root by core/graphql",
  hashnode: "GraphQL Query SDK; errors are typed per root by core/graphql",
  linear: "GraphQL Query SDK; errors are typed per root by core/graphql",
  s3: "hand-written protocols; CommonErrors (src/errors.ts) reads ParseError from AwsProtocol's type",
  railway: "GraphQL Query SDK; errors are typed per root by core/graphql",
  shopify: "GraphQL Query SDK; errors are typed per root by core/graphql",
};

const read = (pkg: string, file: string): string | undefined => {
  const p = join(PACKAGES, pkg, file);
  return existsSync(p) ? readFileSync(p, "utf8") : undefined;
};

/** Hand-written sources: `src/*.ts` without tests (generated code lives in `src/services/`). */
const handWritten = (pkg: string): string[] => {
  const dir = join(PACKAGES, pkg, "src");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
    .map((f) => readFileSync(join(dir, f), "utf8"));
};

/** Every `export type <Name> = …` in the package's hand-written sources. */
const typeAliases = (pkg: string): Map<string, string> => {
  const aliases = new Map<string, string>();
  for (const source of handWritten(pkg)) {
    for (const match of source.matchAll(/^export type (\w+)\s*=([\s\S]*?);[ \t]*$/gm)) {
      aliases.set(match[1]!, match[2]!);
    }
  }
  return aliases;
};

/** Names reachable from `root` through the package's own aliases (`DefaultErrors`, `ClientErrors`, …). */
const reachable = (aliases: Map<string, string>, root: string): Set<string> => {
  const seen = new Set<string>();
  const stack = [root];
  while (stack.length > 0) {
    const name = stack.pop()!;
    if (seen.has(name)) continue;
    seen.add(name);
    for (const ref of aliases.get(name)?.match(/\b[A-Z]\w*\b/g) ?? []) stack.push(ref);
  }
  return seen;
};

describe("every SDK", () => {
  test("the exemption list names real packages", () => {
    for (const pkg of Object.keys(NO_OP_ERROR)) expect(sdks).toContain(pkg);
  });

  describe.each(sdks.filter((pkg) => !(pkg in NO_OP_ERROR)))("%s", (pkg) => {
    test("declares its ParseError in the operation error union and constructs it in the protocol", () => {
      const aliases = typeAliases(pkg);
      const opError = [...aliases.keys()].find((name) => name.endsWith("OpError"));
      expect(opError, `packages/${pkg}/src declares no \`export type <Sdk>OpError\``).toBeDefined();
      const names = [...reachable(aliases, opError!)];
      // A typed protocol (core/protocol) is not listed by hand: the union
      // takes its errors from the protocol's type, `ErrorOf<typeof XProtocol>`,
      // so the compiler puts the ParseError there once the protocol builds it.
      const fromProtocol = names.some((name) =>
        /\bErrorOf<[\s|]*typeof \w+/.test(aliases.get(name) ?? ""),
      );
      const parseError = fromProtocol
        ? /^export class (\w*ParseError)\b/m.exec(read(pkg, "src/errors.ts") ?? "")?.[1]
        : names.find((name) => name.endsWith("ParseError"));
      // Without it, `Effect.catchTag("<Sdk>ParseError")` on a strict call is a type error.
      expect(parseError, `${opError} has no ParseError member`).toBeDefined();
      expect(
        handWritten(pkg).some((source) => source.includes(`new ${parseError}(`)),
        `nothing outside src/services constructs ${parseError}`,
      ).toBe(true);
      expect(read(pkg, "src/errors.ts")).toMatch(new RegExp(`export class ${parseError}\\b`));
    });
  });

  test("s3 keeps ParseError in CommonErrors", () => {
    expect(read("s3", "src/errors.ts")).toMatch(/export class ParseError\b/);
    // `CommonErrors` reads the protocol's errors from its type, and the
    // protocol's code builds `ParseError`.
    expect(typeAliases("s3").get("CommonErrors")).toMatch(/\bErrorOf<typeof AwsProtocol>/);
    expect(read("s3", "src/client/response-parser.ts")).toContain("new ParseError(");
  });
});
