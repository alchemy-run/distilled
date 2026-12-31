import { describe, expect, test } from "vitest";
import { mirrorId, repositoryName, sourceDir, SPEC_REPOS } from "./SpecRepos.ts";

describe("mirror identity", () => {
  test("defaults to the package name", () => {
    const specRepo = { package: "example" };
    expect(mirrorId(specRepo)).toBe("example");
    expect(repositoryName(specRepo)).toBe("spec-mirror-example");
  });

  test("preserves identity across a package rename", () => {
    const before = { package: "original" };
    const after = { package: "renamed", mirror: "original" };
    expect(mirrorId(after)).toBe(mirrorId(before));
    expect(repositoryName(after)).toBe(repositoryName(before));
  });

  test("Prisma keeps its existing mirror and logical IDs", () => {
    const prisma = SPEC_REPOS.find((r) => r.package === "prisma")!;
    expect(prisma).toEqual({ package: "prisma", mirror: "prisma-postgres" });
    expect(mirrorId(prisma)).toBe("prisma-postgres");
    expect(`scaffold-${mirrorId(prisma)}`).toBe("scaffold-prisma-postgres");
    expect(repositoryName(prisma)).toBe("spec-mirror-prisma-postgres");
    expect(SPEC_REPOS.some((r) => r.package === "prisma-postgres")).toBe(false);
  });

  test("WeChat keeps its existing mirror and logical IDs", () => {
    const wechat = SPEC_REPOS.find((r) => r.package === "wechat")!;
    expect(wechat).toEqual({ package: "wechat", mirror: "wechat-official-account" });
    expect(repositoryName(wechat)).toBe("spec-mirror-wechat-official-account");
    expect(SPEC_REPOS.some((r) => r.package === "wechat-official-account")).toBe(false);
  });

  test("Reddit keeps its existing mirror and logical IDs", () => {
    const reddit = SPEC_REPOS.find((r) => r.package === "reddit")!;
    expect(reddit).toEqual({ package: "reddit", mirror: "reddit-ads" });
    expect(repositoryName(reddit)).toBe("spec-mirror-reddit-ads");
    expect(SPEC_REPOS.some((r) => r.package === "reddit-ads")).toBe(false);
  });

  test("Expo keeps its existing mirror and logical IDs", () => {
    const expo = SPEC_REPOS.find((r) => r.package === "expo")!;
    expect(expo).toEqual({ package: "expo", mirror: "expo-eas" });
    expect(repositoryName(expo)).toBe("spec-mirror-expo-eas");
    expect(SPEC_REPOS.some((r) => r.package === "expo-eas")).toBe(false);
  });

  test("Google keeps its existing mirror and logical IDs", () => {
    const google = SPEC_REPOS.find((r) => r.package === "google")!;
    expect(google).toEqual({ package: "google", mirror: "gcp" });
    expect(repositoryName(google)).toBe("spec-mirror-gcp");
    expect(SPEC_REPOS.some((r) => r.package === "gcp")).toBe(false);
  });

  test("Microsoft keeps its existing mirror and logical IDs", () => {
    const microsoft = SPEC_REPOS.find((r) => r.package === "microsoft")!;
    expect(microsoft).toEqual({ package: "microsoft", mirror: "microsoft-graph" });
    expect(repositoryName(microsoft)).toBe("spec-mirror-microsoft-graph");
    expect(SPEC_REPOS.some((r) => r.package === "microsoft-graph")).toBe(false);
  });

  test("Meta keeps the three mirrors of the packages it replaced", () => {
    const meta = SPEC_REPOS.filter((r) => r.package === "meta");
    expect(meta.map(repositoryName)).toEqual([
      "spec-mirror-meta-business",
      "spec-mirror-meta-threads",
      "spec-mirror-whatsapp",
    ]);
    expect(meta.map(sourceDir)).toEqual(["meta-business", "meta-threads", "whatsapp"]);
  });

  test("Grafana keeps the two mirrors of the packages it replaced", () => {
    const grafana = SPEC_REPOS.filter((r) => r.package === "grafana");
    expect(grafana.map(repositoryName)).toEqual([
      "spec-mirror-grafana",
      "spec-mirror-grafana-cloud",
    ]);
    expect(grafana.map(sourceDir)).toEqual(["grafana", "grafana-cloud"]);
  });

  test("all other providers retain their package-based identity", () => {
    const renamed = new Set([
      "prisma",
      "wechat",
      "reddit",
      "expo",
      "google",
      "meta",
      "microsoft",
      "grafana",
    ]);
    for (const specRepo of SPEC_REPOS) {
      if (renamed.has(specRepo.package)) continue;
      expect(specRepo.mirror).toBeUndefined();
      expect(mirrorId(specRepo)).toBe(specRepo.package);
      expect(repositoryName(specRepo)).toBe(`spec-mirror-${specRepo.package}`);
    }
  });

  test("fetch scripts and mirror identities are unique", () => {
    expect(new Set(SPEC_REPOS.map(sourceDir)).size).toBe(SPEC_REPOS.length);
    expect(new Set(SPEC_REPOS.map(mirrorId)).size).toBe(SPEC_REPOS.length);
  });
});

describe("hand-written models", () => {
  test("a mirror ships every file in spec-repos/<package>/models/ under .meta/models/", async () => {
    const { NodeServices } = await import("@effect/platform-node");
    const Effect = await import("effect/Effect");
    const { loadScaffolds } = await import("./SpecRepos.ts");
    const scaffolds = await Effect.runPromise(
      loadScaffolds.pipe(Effect.provide(NodeServices.layer)),
    );
    expect(
      Object.keys(scaffolds["spec-mirror-celld"]!).filter((p) => p.startsWith(".meta/models/")),
    ).toEqual([".meta/models/node.json", ".meta/models/runtime.json"]);
    expect(scaffolds["spec-mirror-fly-io"]![".meta/models/mpg.json"]).toBeDefined();
    expect(
      Object.keys(scaffolds["spec-mirror-stripe"]!).some((p) => p.startsWith(".meta/models/")),
    ).toBe(false);
  });
});
