#!/usr/bin/env -S node --conditions=bun
/**
 * generate — compile the Rex Smithy models (converted in-process by
 * scripts/convert.ts) into the Rex Effect SDK.
 *
 * Output: src/services/<namespace>.ts  +  src/services/index.ts
 *
 * Every operation is a message on the connection `Rex.layer` opens
 * (src/connection.ts). The RFC-6902 patches in patches/<namespace>/*.json
 * apply to the Smithy model via finalizeConvert in scripts/convert.ts — never
 * here.
 */

import { runGeneratorCli } from "@distilled.cloud/dev/codegen/cli";
import { type SdkSpec } from "@distilled.cloud/dev/codegen/generator";
import { messageEmission } from "@distilled.cloud/dev/codegen/messages";
import { camel } from "@distilled.cloud/dev/codegen/naming";
import { ERROR_MATCHERS_TRAIT, NULLABLE_TRAIT } from "@distilled.cloud/dev/codegen/openapi";
import { JSON_PRELUDE, TS_JSON_PRELUDE } from "@distilled.cloud/dev/codegen/prelude";

const SENSITIVE_TRAIT = "smithy.api#sensitive";
const OPEN_TAG_TRAIT = "com.superlogical.rex#openTag";
const SECRET_REPLIES_TRAIT = "com.superlogical.rex#secretReplies";
const SOURCE_NOTE = ".generated-specs (specs/spec-mirror-rex)";

const spec = (model: any): SdkSpec => {
  const service: any = Object.values<any>(model.shapes).find((shape) => shape.type === "service");
  /** Only the events service has them. */
  const secretReplies: readonly string[] | undefined = service.traits[SECRET_REPLIES_TRAIT];
  const messages = messageEmission({
    protocol: "RexProtocol",
    connection: "RexConnection",
    commonErrorType: "RexOpError",
    ...(secretReplies === undefined
      ? {}
      : { eventErrorTypes: { invalid: "RexEventDecodeError", connection: "EventStreamError" } }),
    from: "../protocol.ts",
    sourceNote: SOURCE_NOTE,
  });

  /** The one value of an event's tag. */
  const tagOf = (target: string): string | undefined => {
    const shape = model.shapes[target];
    const values = shape?.type === "enum" ? Object.values<any>(shape.members) : [];
    return values.length === 1 ? values[0].traits["smithy.api#enumValue"] : undefined;
  };

  return {
    nullableTrait: NULLABLE_TRAIT,
    errorMatchersTrait: ERROR_MATCHERS_TRAIT,
    prelude: JSON_PRELUDE,
    tsPrelude: TS_JSON_PRELUDE,
    unionStyle: "untagged",
    memberTraitPipes: {
      [SENSITIVE_TRAIT]: "T.SensitiveValue",
    },
    // An input's enum is closed: the input schema lists every value Rex takes.
    memberTsType: ({ target, traits, nullable }, tsRef) =>
      OPEN_TAG_TRAIT in traits
        ? "T.OpenTag"
        : model.shapes[target]?.type === "enum"
          ? `${tsRef(target)}${nullable ? " | null" : ""}`
          : undefined,
    memberSchema: ({ target, traits }) => {
      if (OPEN_TAG_TRAIT in traits) return `T.openTag(${JSON.stringify(traits[OPEN_TAG_TRAIT])})`;
      const tag = tagOf(target);
      return tag === undefined ? undefined : `S.Literal(${JSON.stringify(tag)})`;
    },
    sourceNote: SOURCE_NOTE,
    ...messages,
    footer: (ctx) => [
      ...messages.footer(ctx),
      ...(secretReplies === undefined
        ? []
        : [
            `/** The API revision these modules describe. */\nconst API_REVISION = ${service.version};\n`,
            `/** The methods whose reply holds a secret. */\nconst SECRET_REPLIES: ReadonlyArray<string> = ${JSON.stringify(secretReplies)};\n`,
            `export { API_REVISION, SECRET_REPLIES };\n`,
          ]),
    ],
  };
};

runGeneratorCli({
  description: "Generate the Rex Effect SDK from the Smithy models",
  convert: () => import("./convert.ts"),
  root: `${import.meta.dirname}/..`,
  patchesDir: false,
  barrelExportName: camel,
  spec,
});
