#!/usr/bin/env -S node --conditions=bun
import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { enumDecl } from "@distilled.cloud/dev/codegen/emit";
import type { SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { streamsOutput } from "@distilled.cloud/dev/codegen/members";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  RAW_RESPONSE_TRAIT,
} from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const spec = {
  nullableTrait: NULLABLE_TRAIT,
  errorMatchersTrait: ERROR_MATCHERS_TRAIT,
  shapeOverride: ({ id, def, name }) => {
    if (!("com.instabox.auth#closedEnum" in (def.traits ?? {}))) return undefined;
    if (def.type !== "enum") throw new Error(`Expected a string enum: ${id}`);
    const values = Object.values(def.members ?? {}).map(
      (member: any) => member.traits?.["smithy.api#enumValue"],
    );
    if (
      values.length === 0 ||
      !values.every((value): value is string => typeof value === "string") ||
      new Set(values).size !== values.length
    ) {
      throw new Error(`Invalid closed enum: ${id}`);
    }
    return enumDecl({
      name,
      values,
      schemaExpr: `S.Literals(${JSON.stringify(values)})`,
      pure: "/*@__PURE__*/ ",
    });
  },
  extraBindings: [
    {
      trait: RAW_RESPONSE_TRAIT,
      binding: "rawResponse",
      pipe: "T.RawResponse()",
      rootPipe: "T.RawResponseRoot()",
    },
  ],
  memberTraitPipes: {
    "smithy.api#sensitive": "T.SensitiveValue",
    "com.instabox.auth#acknowledgedResponse": "T.AcknowledgedResponse",
  },
  unionStyle: "untagged",
  streams: true,
  paginationProfiles: {
    cursor: { strategy: "paginateCursor", itemsFallback: "items" },
  },
  sourceNote: ".generated-specs (specs/spec-mirror-instabox/specs/openapi.json)",
  operationDecl: {
    contextType: "InstaboxOpContext",
    commonErrorType: "InstaboxOpError",
    serviceErrors: "InstaboxServiceErrors",
    protocol: "InstaboxProtocol",
    retry: "Retry.Retry",
    extraConfig: ({ op }) =>
      op.def.traits?.["com.instabox.sse#stopEvent"] === "end"
        ? ["framing: T.desktopWatchSse"]
        : streamsOutput(op.def.traits)
          ? ["framing: T.execSse"]
          : [],
  },
} satisfies SdkSpec;

runGeneratorCli({
  description: "Generate the Instabox Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  spec: (model) => {
    const namespace = (Object.keys(model.shapes ?? {})[0] ?? "").split("#")[0] ?? "";
    const credentialless =
      namespace.startsWith("com.instabox.bootstrap.") || namespace.startsWith("com.instabox.link.");
    const { retry: _retry, ...withoutRetry } = spec.operationDecl;
    if (credentialless) {
      return {
        ...spec,
        operationDecl: {
          ...withoutRetry,
          protocol: "InstaboxBootstrapProtocol",
          contextType: "InstaboxBootstrapOpContext",
          commonErrorType: "InstaboxBootstrapOpError",
        },
      };
    }
    const profile = namespace.startsWith("com.instabox.session.")
      ? { protocol: "InstaboxSessionProtocol", contextType: "InstaboxSessionOpContext" }
      : namespace.startsWith("com.instabox.public.")
        ? { protocol: "InstaboxPublicProtocol", contextType: "InstaboxPublicOpContext" }
        : undefined;
    return profile === undefined
      ? spec
      : {
          ...spec,
          operationDecl: { ...spec.operationDecl, ...profile },
          ...(namespace === "com.instabox.session.support" && {
            // Native multipart body arrays repeat the field name for binary files.
            prelude: {
              ...JSON_PRELUDE,
              Blob: "S.Union([S.instanceOf(Blob), S.instanceOf(Uint8Array), S.instanceOf(ArrayBuffer)])",
            },
            tsPrelude: { ...TS_JSON_PRELUDE, Blob: "Blob | Uint8Array | ArrayBuffer" },
          }),
        };
  },
});
