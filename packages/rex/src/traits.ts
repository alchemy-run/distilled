/**
 * Rex SDK trait surface -- hand-written. The generated messages import `Body`
 * for members whose wire name differs from their TypeScript name,
 * `SensitiveValue` for members that hold a secret, and `openTag` for the
 * discriminator of a union's catch-all arm.
 */

import { fromNode } from "@distilled.cloud/core/schema-lite-impl";

export { SensitiveValue } from "@distilled.cloud/core/protocol-rest";
export { Body } from "@distilled.cloud/core/trait";

declare const unrecognized: unique symbol;

/**
 * A tag this SDK's API revision does not have. No string literal is one except
 * those starting with `_`, so comparing a union's discriminator with a known
 * tag narrows the union to that tag's arm.
 */
export type OpenTag = `_${string}` | `${string & { readonly [unrecognized]: never }}`;

/** Checks an {@link OpenTag}: a string that is none of the `known` tags. */
export const openTag = (known: ReadonlyArray<string>) =>
  fromNode({
    _tag: "Declaration",
    typeParameters: [],
    annotations: { identifier: "OpenTag" },
    check: (value) => typeof value === "string" && !known.includes(value),
  });
