#!/usr/bin/env node
/**
 * Mirrors the GitLab REST API spec into ../specs/.
 *
 * GitLab publishes its OpenAPI 3 description in the gitlab-org/gitlab
 * repository (`doc/api/openapi/openapi_v3.yaml`, linked from
 * https://docs.gitlab.com/api/openapi/). Only that one file is downloaded,
 * straight from gitlab.com's raw endpoint — the upstream repository (several
 * GB) is never cloned. The YAML is mirrored verbatim; the distilled gitlab
 * generator parses it.
 *
 * Usage:
 *   node fetch-specs.ts
 *
 * Specs are saved to:
 *   ../specs/openapi_v3.yaml
 */

import { mkdirSync } from "fs";
import { writeFile } from "fs/promises";

/** Upstream project, as `<group>/<project>` on gitlab.com. */
const PROJECT = "gitlab-org/gitlab";
/** Branch (or tag/commit) to mirror. */
const REF = "master";

interface SpecFile {
  /** Path within {@link PROJECT}. */
  path: string;
  /** Path within ../specs/ to write it to. */
  output: string;
}

const FILES: SpecFile[] = [{ path: "doc/api/openapi/openapi_v3.yaml", output: "openapi_v3.yaml" }];

const SPECS_DIR = "../specs";

mkdirSync(SPECS_DIR, { recursive: true });

/** The raw URL for a path in {@link PROJECT}. */
const rawUrl = (path: string) =>
  `https://gitlab.com/${PROJECT}/-/raw/${REF}/${path.split("/").map(encodeURIComponent).join("/")}`;

async function main() {
  for (const file of FILES) {
    const url = rawUrl(file.path);
    console.log(`Fetching ${url}...`);

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }
    const text = await response.text();
    // A sign-in page, an error page or a truncated body is still a 200
    // sometimes; refuse anything that does not look like the spec.
    if (!/^openapi: 3\./m.test(text) || !/^paths:/m.test(text)) {
      throw new Error(`${url} did not return an OpenAPI 3 document`);
    }

    const outputPath = `${SPECS_DIR}/${file.output}`;
    console.log(`Writing ${outputPath}...`);
    await writeFile(outputPath, text);
  }

  console.log("Done!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
