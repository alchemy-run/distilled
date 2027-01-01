/**
 * Explicit handling for Shopify Admin GraphQL mutation `userErrors`.
 *
 * Most Shopify mutations (534 of 537 in 2026-10) report business/validation
 * failures inside HTTP `200` `data.<mutation>.userErrors` rather than
 * top-level `errors`. Three location mutations (`locationActivate`,
 * `locationDeactivate`, `locationDelete`) use `location*UserErrors` instead.
 */

import * as Category from "@distilled.cloud/core/category";
import { GraphQLParseError } from "@distilled.cloud/core/graphql";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";

export interface ShopifyUserErrorEntry {
  readonly field: ReadonlyArray<string> | null;
  readonly message: string;
  readonly code?: string | null;
  readonly elementIndex?: number | null;
  readonly elementKey?: string | null;
}

/**
 * Raised explicitly by {@link unwrapUserErrors} when a Shopify mutation returns
 * a non-empty `userErrors` array.
 */
export class ShopifyUserError
  extends /*@__PURE__*/ Category.withBadRequestError(
    /*@__PURE__*/ Data.TaggedError("ShopifyUserError")<{
      readonly operation: string;
      readonly userErrors: ReadonlyArray<ShopifyUserErrorEntry>;
    }>,
  )
{
  override get message(): string {
    const details = this.userErrors
      .map((err) => {
        const prefix = [
          err.code ? `[${err.code}]` : undefined,
          err.field?.length ? err.field.join(".") : undefined,
        ]
          .filter(Boolean)
          .join(" ");
        return prefix ? `${prefix}: ${err.message}` : err.message;
      })
      .join("; ");
    return `${this.operation} failed with userErrors: ${details}`;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const parseEntry = (raw: unknown): ShopifyUserErrorEntry | undefined => {
  if (!isRecord(raw) || typeof raw.message !== "string") return undefined;
  let field: ReadonlyArray<string> | null = null;
  if (raw.field === null || raw.field === undefined) {
    field = null;
  } else if (Array.isArray(raw.field) && raw.field.every((part) => typeof part === "string")) {
    field = raw.field;
  } else {
    return undefined;
  }
  const code =
    raw.code === undefined || raw.code === null || typeof raw.code === "string"
      ? (raw.code as string | null | undefined)
      : undefined;
  if (raw.code !== undefined && raw.code !== null && code === undefined) return undefined;
  const elementIndex =
    raw.elementIndex === undefined ||
    raw.elementIndex === null ||
    typeof raw.elementIndex === "number"
      ? (raw.elementIndex as number | null | undefined)
      : undefined;
  if (raw.elementIndex !== undefined && raw.elementIndex !== null && elementIndex === undefined) {
    return undefined;
  }
  const elementKey =
    raw.elementKey === undefined || raw.elementKey === null || typeof raw.elementKey === "string"
      ? (raw.elementKey as string | null | undefined)
      : undefined;
  if (raw.elementKey !== undefined && raw.elementKey !== null && elementKey === undefined) {
    return undefined;
  }
  return {
    field,
    message: raw.message,
    ...(code !== undefined ? { code } : {}),
    ...(elementIndex !== undefined ? { elementIndex } : {}),
    ...(elementKey !== undefined ? { elementKey } : {}),
  };
};

const unwrapImpl = <Payload extends { readonly userErrors: ReadonlyArray<ShopifyUserErrorEntry> }>(
  operation: string,
  payload: Payload | null | undefined,
): Effect.Effect<Payload, ShopifyUserError | GraphQLParseError> => {
  if (payload == null || !isRecord(payload)) {
    return Effect.fail(
      new GraphQLParseError({
        message: `${operation} returned an empty mutation payload`,
        path: operation,
      }),
    );
  }
  const rawErrors = (payload as { userErrors?: unknown }).userErrors;
  if (!Array.isArray(rawErrors)) {
    return Effect.fail(
      new GraphQLParseError({
        message: `${operation} returned a non-array userErrors field`,
        path: `${operation}.userErrors`,
      }),
    );
  }
  if (rawErrors.length === 0) {
    return Effect.succeed(payload);
  }
  const parsed: ShopifyUserErrorEntry[] = [];
  for (let i = 0; i < rawErrors.length; i++) {
    const entry = parseEntry(rawErrors[i]);
    if (entry === undefined) {
      return Effect.fail(
        new GraphQLParseError({
          message: `${operation} returned a malformed userErrors[${i}] entry`,
          path: `${operation}.userErrors.${i}`,
        }),
      );
    }
    parsed.push(entry);
  }
  return Effect.fail(new ShopifyUserError({ operation, userErrors: parsed }));
};

/**
 * Fail loudly with {@link ShopifyUserError} if `payload.userErrors` is
 * non-empty, or with {@link GraphQLParseError} if `payload` is nullish or its
 * `userErrors` entries are malformed; otherwise return `payload`.
 *
 * Pipeable (curried) and direct:
 * ```ts
 * Query.fn(() => Shopify.metaobjectUpsert(...).pipe(Query.flatMap(unwrapUserErrors("metaobjectUpsert"))))
 * Effect.flatMap(effect, unwrapUserErrors("metaobjectUpsert"))
 * unwrapUserErrors("metaobjectUpsert", payload)
 * ```
 */
export function unwrapUserErrors(
  operation: string,
): <Payload extends { readonly userErrors: ReadonlyArray<ShopifyUserErrorEntry> }>(
  payload: Payload | null | undefined,
) => Effect.Effect<Payload, ShopifyUserError | GraphQLParseError>;
export function unwrapUserErrors<
  Payload extends { readonly userErrors: ReadonlyArray<ShopifyUserErrorEntry> },
>(
  operation: string,
  payload: Payload | null | undefined,
): Effect.Effect<Payload, ShopifyUserError | GraphQLParseError>;
export function unwrapUserErrors(operation: string, payload?: unknown): unknown {
  if (arguments.length === 1) {
    return (value: unknown) =>
      unwrapImpl(
        operation,
        value as { readonly userErrors: ReadonlyArray<ShopifyUserErrorEntry> } | null | undefined,
      );
  }
  return unwrapImpl(
    operation,
    payload as { readonly userErrors: ReadonlyArray<ShopifyUserErrorEntry> } | null | undefined,
  );
}
