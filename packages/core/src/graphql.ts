/**
 * GraphQL Query algebra -- the runtime generated GraphQL SDKs target.
 *
 * -- Why this exists --
 * A GraphQL document is a *selection*, not an RPC. Distilled used to bake a
 * max-depth selection into every operation (`Railway.me({})` downloaded the
 * world). This module instead treats every field as a lazy `Query<Value>`:
 * reading `user.email` records that field, and nothing is posted until
 * `Query.fn` evaluates the plan you returned.
 *
 * -- The two phases --
 * 1. Build (your function). `Railway.me()` / `user.email` / `Query.map` do
 *    not talk to the network. They construct an expression tree:
 *      Of | Map | Filter | FlatMap | Prop | Root
 *    The inner function of `Query.fn` is therefore a *builder*, not an
 *    Effect generator. No `yield*` inside it.
 *
 * 2. Evaluate (`Query.fn`). Walk the returned plan, paint every GraphQL
 *    field that appears onto one selection forest, POST that document
 *    once through {@link GqlTransport}, then interpret Map/Filter/FlatMap
 *    against the JSON. Effects reached via FlatMap (e.g.
 *    `usernameIsAvailable(name)`) run *after* the POST, with real values.
 *
 * -- Combinators --
 * - `Query.of(x)` -- a literal; never selected.
 * - `Query.map` on a list -- callback receives `Query<Item>` so `p.name` is
 *   still a Query (selected). On a scalar, callback receives the value
 *   after extract (`stars => stars > 5`). Relay connections (`edges { node }`)
 *   are lists of the node type, so `projects({ first: 20 }).pipe(Query.map)`
 *   maps projects, not edges.
 * - `Query.filter` -- predicate is `Query<Item> => Query<boolean>`; the
 *   boolean Query is walked for fields, then run per row after the POST.
 * - `Query.flatMap` -- after extract, run `(value) => Effect | Query`.
 * - `Query.pages` / `Query.items` -- a Stream over every page / node of a
 *   Relay connection, one POST per page (see "Pagination").
 *
 * -- Types --
 * `Query<Value>` is `QueryNode<Value>` plus the GraphQL fields of `Value`,
 * so `user.name` type-checks. That copy is a circular type alias
 * (`Query<User>` contains `Query<Project[]>` which contains `Query<User>`
 * again). TypeScript leaves the cycle lazy; there is no depth cap.
 *
 * -- Transport --
 * {@link GqlTransport.execute} posts `{ query, variables, operationName }`.
 * The Effect it returns may require Credentials / HttpClient; those leak
 * into `Query.fn`'s requirements. It returns the parsed `data` and raw
 * `errors`; `Query.fn` classifies the errors (see "Errors" below). A plan
 * that can't be compiled fails with {@link GqlError}.
 *
 * Generated SDKs export *roots* (`Railway.me`, `Railway.project`).
 * Combinators live in `@distilled.cloud/core/query`.
 */

import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as S from "effect/Schema";
import * as Stream from "effect/Stream";
import { withRetry, type RetryHint } from "./api.ts";
import { isRetryable as hasRetryableMark, isThrottling, retryableKey } from "./category.ts";
import { isRetryableServerStatus } from "./errors.ts";
import { unwrapRedactedDeep } from "./plain-values.ts";
import { isValidating } from "./response-validation.ts";
import type { Policy as RetryPolicy } from "./retry.ts";
import * as Telemetry from "./telemetry.ts";

export const QuerySymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/graphql/Query");
const inspect = /*@__PURE__*/ Symbol.for("nodejs.util.inspect.custom");

/**
 * A plan that cannot be compiled (a programming error in the query). The
 * compiler throws it; `Query.fn`, `Query.pages` and `Query.items` fail with it.
 */
export class GqlError
  extends /*@__PURE__*/ Data.TaggedError("GqlError")<{
    readonly message: string;
  }>
{
  constructor(message: string) {
    super({ message });
  }
}

/**
 * A function the caller wrote for a query threw: the `Query.fn` builder, or a
 * `Query.map` / `Query.filter` / `Query.flatMap` callback.
 */
export class QueryCallbackError
  extends /*@__PURE__*/ Data.TaggedError("QueryCallbackError")<{
    readonly message: string;
    readonly cause: unknown;
  }> {}

/** The response `data` does not have the shape the query selected. */
export class GraphQLParseError
  extends /*@__PURE__*/ Data.TaggedError("GraphQLParseError")<{
    readonly message: string;
    /** Response path of the value, for example `project.services.0.name`. */
    readonly path: string;
    readonly status?: number;
  }> {}

const compileFailure = (cause: unknown): GqlError | QueryCallbackError | GraphQLParseError =>
  cause instanceof GqlError ||
  cause instanceof QueryCallbackError ||
  cause instanceof GraphQLParseError
    ? cause
    : new GqlError(cause instanceof Error ? cause.message : String(cause));

const callbackOrThrow = <A>(callback: () => A): A => {
  try {
    return callback();
  } catch (cause) {
    if (cause instanceof QueryCallbackError) throw cause;
    throw new QueryCallbackError({
      message: `a Query callback threw: ${cause instanceof Error ? cause.message : String(cause)}`,
      cause,
    });
  }
};

// -- Errors --
//
// Every entry of a GraphQL `errors` array becomes one typed issue. Generated
// SDKs declare tagged error classes plus the matchers that recognize them,
// scoped to the root fields that can return them (or global). `Query.fn`
// classifies each entry against the roots its path points at, so the error
// channel is the union of the errors declared by the roots the plan reads.

/** Fields every classified GraphQL error carries. */
export const errorFields = {
  message: S.String,
  code: /*@__PURE__*/ S.optional(S.String),
  path: /*@__PURE__*/ S.optional(
    /*@__PURE__*/ S.Array(/*@__PURE__*/ S.Union([S.String, S.Number])),
  ),
  locations: /*@__PURE__*/ S.optional(
    /*@__PURE__*/ S.Array(/*@__PURE__*/ S.Struct({ line: S.Number, column: S.Number })),
  ),
  extensions: /*@__PURE__*/ S.optional(S.Unknown),
  traceId: /*@__PURE__*/ S.optional(S.String),
  status: /*@__PURE__*/ S.optional(S.Number),
  /** Server retry hint in seconds. */
  retryAfter: /*@__PURE__*/ S.optional(S.Number),
};

/** The shape shared by every classified GraphQL error. */
export interface GraphQLIssue {
  readonly _tag: string;
  readonly message: string;
  readonly code?: string;
  readonly path?: ReadonlyArray<string | number>;
  readonly locations?: ReadonlyArray<{
    readonly line: number;
    readonly column: number;
  }>;
  readonly extensions?: unknown;
  readonly traceId?: string;
  readonly status?: number;
  readonly retryAfter?: number;
}

export type GraphQLIssueProps = Omit<GraphQLIssue, "_tag">;

/** A GraphQL error no declared matcher recognizes. */
export class UnknownGraphQLError
  extends /*@__PURE__*/ S.TaggedError<UnknownGraphQLError>()("UnknownGraphQLError", {
    ...errorFields,
    /** Root field the error path points at, when the path is known. */
    coordinate: /*@__PURE__*/ S.optional(S.String),
  }) {}

/** One response carried errors with different tags; none is hidden. */
export class GraphQLFailure<E extends GraphQLIssue = GraphQLIssue>
  extends /*@__PURE__*/ Data.TaggedError("GraphQLFailure")<{
    readonly errors: readonly [E, ...E[]];
    /** The partial response data, with sensitive fields wrapped in `Redacted`. */
    readonly data: unknown;
    readonly status?: number;
  }>
{
  get message(): string {
    return this.errors
      .map((e) => `${e._tag}${e.path?.length ? ` at ${e.path.join(".")}` : ""}: ${e.message}`)
      .join("; ");
  }
}

/** The request never produced a GraphQL response (network, HTTP, non-JSON). */
export class GraphQLTransportError
  extends /*@__PURE__*/ Data.TaggedError("GraphQLTransportError")<{
    readonly message: string;
    readonly status?: number;
    /** Server retry hint in seconds. */
    readonly retryAfter?: number;
    readonly cause?: unknown;
  }> {}

/** A paginated connection reported more pages without a new cursor. */
export class GraphQLPaginationError
  extends /*@__PURE__*/ Data.TaggedError("GraphQLPaginationError")<{
    readonly message: string;
    readonly cursor: string | null;
  }> {}

/** Recognizes a raw GraphQL error. Every present property must match. */
export interface ErrorMatcher {
  readonly code?: string;
  readonly message?: string;
  readonly messageIncludes?: string;
}

/** Runtime description of one generated error class. */
export interface ErrorSpec<E extends GraphQLIssue = GraphQLIssue> {
  readonly tag: E["_tag"];
  readonly make: (props: GraphQLIssueProps) => E;
  readonly matchers: ReadonlyArray<ErrorMatcher>;
  /** Queries failing only with retryable errors are retried. */
  readonly retryable: boolean;
  /** Applies to every root, including errors that carry no path. */
  readonly global: boolean;
}

export const errorSpec = <E extends GraphQLIssue>(
  make: new (props: GraphQLIssueProps) => E,
  tag: E["_tag"],
  matchers: ReadonlyArray<ErrorMatcher>,
  options: { readonly retryable?: boolean; readonly global?: boolean } = {},
): ErrorSpec<E> => ({
  tag,
  make: (props) => new make(props),
  matchers,
  retryable: options.retryable ?? false,
  global: options.global ?? false,
});

/** An entry of a GraphQL response's `errors` array, as sent on the wire. */
export interface RawGraphQLError {
  readonly message: string;
  readonly path?: ReadonlyArray<string | number>;
  readonly locations?: ReadonlyArray<{
    readonly line: number;
    readonly column: number;
  }>;
  readonly extensions?: Record<string, unknown>;
  readonly [key: string]: unknown;
}

/** What a transport returns once it has a GraphQL response body. */
export interface GraphQLResponse {
  readonly data?: unknown;
  readonly errors?: ReadonlyArray<RawGraphQLError>;
  readonly status?: number;
  readonly headers?: Readonly<Record<string, string | undefined>>;
}

export type ArgMeta = Record<string, string>;

/**
 * The runtime type of a scalar's value, checked when responses are validated:
 * `typeof` names joined by `|`, for example `"string"` or `"string|number"`.
 * GraphQL's built-in scalars (`String`, `ID`, `Int`, `Float`, `Boolean`) need none.
 */
export type ScalarCheck = string;

export type FieldMeta = {
  readonly name: string;
  readonly kind: "scalar" | "object" | "list" | "connection";
  readonly of?: TypeMeta;
  readonly argTypes?: ArgMeta;
  /** The value is a secret: extracted values are wrapped in `Redacted`. */
  readonly sensitive?: boolean;
  /** The field's GraphQL type, for example `[String!]!`. */
  readonly type?: string;
  readonly check?: ScalarCheck;
};

export type TypeMeta = {
  readonly name: string;
  readonly fields: Record<string, FieldMeta>;
};

export const scalarField = (
  name: string,
  options: {
    readonly sensitive?: boolean;
    readonly argTypes?: ArgMeta;
    readonly type?: string;
    readonly check?: ScalarCheck;
  } = {},
): FieldMeta => ({
  name,
  kind: "scalar",
  ...(options.argTypes ? { argTypes: options.argTypes } : {}),
  ...(options.sensitive ? { sensitive: true } : {}),
  ...(options.type ? { type: options.type } : {}),
  ...(options.check ? { check: options.check } : {}),
});
export const objectField = (
  name: string,
  objectType: TypeMeta,
  argTypes?: ArgMeta,
  type?: string,
): FieldMeta => ({
  name,
  kind: "object",
  of: objectType,
  ...(argTypes ? { argTypes } : {}),
  ...(type ? { type } : {}),
});
export const listField = (
  name: string,
  itemType: TypeMeta,
  argTypes?: ArgMeta,
  type?: string,
): FieldMeta => ({
  name,
  kind: "list",
  of: itemType,
  ...(argTypes ? { argTypes } : {}),
  ...(type ? { type } : {}),
});
/** Relay connection: GraphQL `edges { node }` presented as `Query<Item[]>`. */
export const connectionField = (
  name: string,
  nodeType: TypeMeta,
  argTypes?: ArgMeta,
  type?: string,
): FieldMeta => ({
  name,
  kind: "connection",
  of: nodeType,
  ...(argTypes ? { argTypes } : {}),
  ...(type ? { type } : {}),
});

export type TypeRef =
  | { readonly tag: "scalar" }
  | { readonly tag: "object"; readonly meta: TypeMeta }
  | { readonly tag: "list"; readonly of: TypeRef };

const objectRef = (meta: TypeMeta): TypeRef => ({ tag: "object", meta });
const listRef = (itemType: TypeRef): TypeRef => ({
  tag: "list",
  of: itemType,
});

const fieldResult = (parent: TypeRef, field: FieldMeta): TypeRef => {
  const inner = (): TypeRef => {
    if (field.kind === "scalar") return { tag: "scalar" };
    if (field.kind === "object") return objectRef(field.of!);
    return listRef(objectRef(field.of!)); // list | connection
  };
  return parent.tag === "list" ? listRef(fieldResult(parent.of, field)) : inner();
};

const unwrapListOrThrow = (typeRef: TypeRef): TypeRef => {
  if (typeRef.tag !== "list") throw new GqlError("expected a list Query");
  return typeRef.of;
};

const fieldsOf = (typeRef: TypeRef): Record<string, FieldMeta> => {
  if (typeRef.tag === "object") return typeRef.meta.fields;
  if (typeRef.tag === "list") return fieldsOf(typeRef.of);
  return {};
};

const isScalarTypeRef = (type: TypeRef): boolean =>
  type.tag === "scalar" || (type.tag === "list" && isScalarTypeRef(type.of));

export interface DirectiveMeta {
  readonly name: string;
  readonly argTypes?: ArgMeta;
}

export interface SelDirective {
  readonly name: string;
  readonly args: Record<string, string> | undefined;
}

export interface SelNode {
  field: string;
  alias: string | undefined;
  args: Record<string, string> | undefined;
  directives?: ReadonlyArray<SelDirective>;
  children: Map<string, SelNode>;
  isScalar: boolean;
  isList: boolean;
  /** The value is a secret: its strings are wrapped in `Redacted`. */
  sensitive?: boolean;
  /** The field's GraphQL type, for example `[String!]!`. */
  type?: string;
  check?: ScalarCheck;
}

export interface CompiledOperation {
  readonly document: string;
  readonly operationName: string;
  readonly variables: Record<string, unknown>;
  readonly kind: "query" | "mutation";
  readonly tree: SelNode;
}

/**
 * What a GraphQL SDK's document spans carry, generated from its GraphQL
 * model's `telemetry` entry (see `packages/dev/src/codegen/telemetry-traits.md`).
 * One span per document: `<prefix>.<rootField>`, or `<prefix>.<kind>` when
 * the document selects several root fields.
 */
export interface GraphQLTelemetry extends Telemetry.ServiceTelemetry {
  readonly prefix: string;
  /** `<kind>.<rootField>`, then argument name, then the attributes read from its value. */
  readonly fields?: Readonly<
    Record<string, Readonly<Record<string, ReadonlyArray<Telemetry.AttributeRule>>>>
  >;
}

export class GqlTransport
  extends /*@__PURE__*/ Context.Service<
    GqlTransport,
    {
      readonly execute: (
        req: CompiledOperation,
      ) => Effect.Effect<GraphQLResponse, GraphQLTransportError, any>;
      /** The SDK's span facts; no spans without it. */
      readonly telemetry?: GraphQLTelemetry;
      /** The SDK's `Retry` tag; queries use the default policy without it. */
      readonly retry?: Context.Key<any, RetryPolicy>;
    }
  >()("@distilled.cloud/graphql/Transport") {}

declare const OpaqueScalarSymbol: unique symbol;

/**
 * Marker for a GraphQL scalar whose TypeScript type is an object (for example
 * a typed JSON document or a string map). GraphQL returns scalars whole, so
 * `Query<OpaqueScalar<T>>` exposes no sub-field selections, `Query.map` and
 * `Query.flatMap` receive plain `T`, and `UnwrapPlan` strips the marker to `T`.
 */
export interface OpaqueScalar<out Value> {
  readonly [OpaqueScalarSymbol]: Value;
}

/** Values treated as opaque scalars rather than selectable GraphQL objects. */
type ScalarObject = OpaqueScalar<any> | Redacted.Redacted<any>;

/**
 * Values treated as GraphQL scalars rather than selectable objects or object
 * lists (primitives, enums, unknown, any, {@link ScalarObject}, and nested or
 * nullable arrays thereof).
 */
type IsScalar<Value> = unknown extends Value
  ? true
  : [Value] extends [never]
    ? true
    : Value extends null | undefined | ScalarObject
      ? true
      : Value extends ReadonlyArray<infer Item>
        ? IsScalar<Item>
        : Value extends object
          ? false
          : true;

/** Strip {@link OpaqueScalar} markers down to plain runtime values. */
export type UnwrapOpaqueScalar<Value> = 0 extends 1 & Value
  ? Value
  : Value extends OpaqueScalar<infer Inner>
    ? Inner
    : Value extends ReadonlyArray<any>
      ? { [Key in keyof Value]: UnwrapOpaqueScalar<Value[Key]> }
      : Value;

/**
 * GraphQL fields copied onto a Query so `user.name` type-checks.
 * `Query<User>` contains `projects: Query<Project[]>`, which contains
 * `owner: Query<User>` again -- TypeScript leaves the cycle lazy. Fields
 * inherit the errors of the root they were read from.
 */
type QueryFields<Value, Error> = unknown extends Value
  ? {}
  : [NonNullable<Value>] extends [never]
    ? {}
    : [NonNullable<Value>] extends [ReadonlyArray<infer Item>]
      ? IsScalar<Item> extends true
        ? {
            (args: Record<string, unknown>): Query<Value, Error>;
          }
        : {
            readonly [Field in keyof NonNullable<Item>]: FieldQuery<
              NonNullable<Item>[Field],
              Nullish<Item>,
              Error
            >;
          } & {
            (args: Record<string, unknown>): Query<Value, Error>;
          }
      : IsScalar<Value> extends true
        ? {}
        : [NonNullable<Value>] extends [object]
          ? {
              readonly [Field in keyof NonNullable<Value>]: FieldQuery<
                NonNullable<Value>[Field],
                Nullish<Value>,
                Error
              >;
            }
          : {};

/**
 * A field that takes arguments, as it appears in a generated data type.
 * Through a Query it is a call: `account.byId({ accountId })`. When every
 * argument is optional (`Required` false) the field also reads bare.
 */
export interface FieldWithArgs<Value, Args, Required extends boolean = true> {
  readonly "~fieldArgs": {
    readonly value: Value;
    readonly args: Args;
    readonly required: Required;
  };
}

/** The Query for one field: a call for a field with arguments, else a property. */
type FieldQuery<Field, ParentNull, Error> = [Field] extends [
  FieldWithArgs<infer Value, infer Args, infer Required>,
]
  ? [Required] extends [true]
    ? (args: Args) => Query<Value | ParentNull, Error>
    : Query<Value | ParentNull, Error> & ((args?: Args) => Query<Value | ParentNull, Error>)
  : Query<Field | ParentNull, Error>;

/** A field read through a `null` parent is `null`. */
type Nullish<Value> = Extract<Value, null | undefined>;

/**
 * A lazy GraphQL selection. `Value` is the plain data after `Query.fn` runs;
 * `Error` is the union of typed errors the roots it reads can return.
 */
export type Query<Value, Error = never> = QueryNode<Value, Error> & QueryFields<Value, Error>;

/** Strip Query/Effect wrappers and {@link OpaqueScalar} markers from a returned plan down to plain data. */
export type UnwrapPlan<Plan> =
  Plan extends QueryNode<infer Value, any>
    ? UnwrapOpaqueScalar<Value>
    : Plan extends Effect.Effect<infer Success, any, any>
      ? Success
      : Plan extends ReadonlyArray<infer Element>
        ? ReadonlyArray<UnwrapPlan<Element>>
        : Plan extends object
          ? { readonly [Key in keyof Plan]: UnwrapPlan<Plan[Key]> }
          : Plan;

/** Typed errors of every Query and Effect in a returned plan. */
export type PlanError<Plan> =
  Plan extends QueryNode<any, infer Error>
    ? Error
    : Plan extends Effect.Effect<any, infer Error, any>
      ? Error
      : Plan extends ReadonlyArray<infer Element>
        ? PlanError<Element>
        : Plan extends object
          ? { readonly [Key in keyof Plan]: PlanError<Plan[Key]> }[keyof Plan]
          : never;

/** Failures of evaluating a plan whose roots declare `Error`. */
export type QueryError<Error> =
  | Error
  | GraphQLFailure<Extract<Error, GraphQLIssue> | UnknownGraphQLError>
  | UnknownGraphQLError
  | GraphQLTransportError
  | GraphQLParseError
  | QueryCallbackError
  | GqlError;

type Expr =
  | RootExpr
  | PropExpr
  | ItemExpr
  | MapValueExpr
  | MapItemsExpr
  | FilterExpr
  | FlatMapExpr
  | LiteralExpr;

type RootExpr = {
  readonly _tag: "Root";
  readonly op: "query" | "mutation";
  readonly field: string;
  readonly args: Record<string, unknown> | undefined;
  readonly argTypes: ArgMeta | undefined;
  readonly type: TypeRef;
  /** Relay connection: paint `edges { node }`, extract an array of nodes. */
  readonly connection?: boolean;
  /** Errors this root field can return, including global errors. */
  readonly errors: ReadonlyArray<ErrorSpec>;
  /** Leaf root whose value is a secret: extracted strings are wrapped in `Redacted`. */
  readonly sensitive?: boolean;
  /** The root field's GraphQL type, for example `[Project!]!`. */
  readonly wireType?: string;
  readonly check?: ScalarCheck;
  /** Field directives supported or required on this root field. */
  readonly directives?: ReadonlyArray<DirectiveMeta>;
};

type PropExpr = {
  readonly _tag: "Prop";
  readonly parent: Expr;
  readonly field: FieldMeta;
  readonly type: TypeRef;
  readonly args?: Record<string, unknown>;
};

type ItemExpr = {
  readonly _tag: "Item";
  readonly list: Expr;
  readonly type: TypeRef;
};

type MapValueExpr = {
  readonly _tag: "MapValue";
  readonly parent: Expr;
  readonly mapFn: (value: unknown) => unknown;
  readonly type: TypeRef;
};

/** A value built on first use, then shared by every copy of the expression that holds it. */
interface Lazy<A> {
  readonly build: () => A;
  value?: { readonly built: A };
}

const lazy = <A>(build: () => A): Lazy<A> => ({ build });

const forceOrThrow = <A>(cell: Lazy<A>): A => {
  if (cell.value === undefined) cell.value = { built: cell.build() };
  return cell.value.built;
};

type MapItemsExpr = {
  readonly _tag: "MapItems";
  readonly parent: Expr;
  readonly mapped: Lazy<unknown>;
  /** Map one object (`null` stays `null`) instead of every list item. */
  readonly single?: boolean;
  readonly type: TypeRef;
};

type FilterExpr = {
  readonly _tag: "Filter";
  readonly parent: Expr;
  readonly predicate: Lazy<Expr>;
  readonly type: TypeRef;
};

type FlatMapExpr = {
  readonly _tag: "FlatMap";
  readonly parent: Expr;
  readonly flatMapFn: (value: unknown) => unknown;
  readonly type: TypeRef;
};

type LiteralExpr = {
  readonly _tag: "Literal";
  readonly value: unknown;
  readonly type: TypeRef;
};

export class QueryNode<out Value = unknown, out Error = never> {
  readonly [QuerySymbol] = QuerySymbol;
  declare readonly "~value": Value;
  declare readonly "~error": Error;
  readonly expr: Expr;
  constructor(expr: Expr) {
    this.expr = expr;
    return proxy(this) as QueryNode<Value, Error>;
  }
  pipe<Self>(this: Self): Self;
  pipe<Self, Out1>(this: Self, step1: (_: Self) => Out1): Out1;
  pipe<Self, Out1, Out2>(this: Self, step1: (_: Self) => Out1, step2: (_: Out1) => Out2): Out2;
  pipe<Self, Out1, Out2, Out3>(
    this: Self,
    step1: (_: Self) => Out1,
    step2: (_: Out1) => Out2,
    step3: (_: Out2) => Out3,
  ): Out3;
  pipe<Self, Out1, Out2, Out3, Out4>(
    this: Self,
    step1: (_: Self) => Out1,
    step2: (_: Out1) => Out2,
    step3: (_: Out2) => Out3,
    step4: (_: Out3) => Out4,
  ): Out4;
  pipe<Self, Out1, Out2, Out3, Out4, Out5>(
    this: Self,
    step1: (_: Self) => Out1,
    step2: (_: Out1) => Out2,
    step3: (_: Out2) => Out3,
    step4: (_: Out3) => Out4,
    step5: (_: Out4) => Out5,
  ): Out5;
  pipe<Self, Out1, Out2, Out3, Out4, Out5, Out6>(
    this: Self,
    step1: (_: Self) => Out1,
    step2: (_: Out1) => Out2,
    step3: (_: Out2) => Out3,
    step4: (_: Out3) => Out4,
    step5: (_: Out4) => Out5,
    step6: (_: Out5) => Out6,
  ): Out6;
  pipe<Self, Out1, Out2, Out3, Out4, Out5, Out6, Out7>(
    this: Self,
    step1: (_: Self) => Out1,
    step2: (_: Out1) => Out2,
    step3: (_: Out2) => Out3,
    step4: (_: Out3) => Out4,
    step5: (_: Out4) => Out5,
    step6: (_: Out5) => Out6,
    step7: (_: Out6) => Out7,
  ): Out7;
  pipe<Self, Out1, Out2, Out3, Out4, Out5, Out6, Out7, Out8>(
    this: Self,
    step1: (_: Self) => Out1,
    step2: (_: Out1) => Out2,
    step3: (_: Out2) => Out3,
    step4: (_: Out3) => Out4,
    step5: (_: Out4) => Out5,
    step6: (_: Out5) => Out6,
    step7: (_: Out6) => Out7,
    step8: (_: Out7) => Out8,
  ): Out8;
  pipe(...steps: Array<(_: any) => any>): unknown {
    return steps.reduce((current, step) => step(current), this as never);
  }
  [inspect](): string {
    return printExpr(this.expr);
  }
  toString(): string {
    return this[inspect]();
  }
}

export const isQuery = (value: unknown): value is Query<unknown> =>
  (typeof value === "object" || typeof value === "function") &&
  value !== null &&
  QuerySymbol in value;

const make = <Value, Error = never>(expr: Expr): Query<Value, Error> =>
  new QueryNode<Value, Error>(expr) as unknown as Query<Value, Error>;

const itemQueryOrThrow = (list: QueryNode): QueryNode =>
  new QueryNode({
    _tag: "Item",
    list: list.expr,
    type: unwrapListOrThrow(list.expr.type),
  });

/** `Query` members a GraphQL field can't shadow; any other name reads the field. */
export const reservedQueryMembers: ReadonlySet<string> = /*@__PURE__*/ new Set(["pipe", "expr"]);

function proxy(self: QueryNode<unknown, unknown>): Query<unknown> {
  const callable = Object.assign(function (bag?: Record<string, unknown>) {
    return bag == null ? self : applyBag(self, bag);
  }, self);
  return new Proxy(callable, {
    has: (_, prop) =>
      prop === QuerySymbol ||
      prop === inspect ||
      prop in self ||
      (typeof prop === "string" && Object.hasOwn(fieldsOf(self.expr.type), prop)),
    get: (_target, prop) => {
      if (prop === QuerySymbol) return QuerySymbol;
      if (prop === inspect) return self[inspect].bind(self);
      const fields = fieldsOf(self.expr.type);
      if (
        typeof prop === "string" &&
        !reservedQueryMembers.has(prop) &&
        Object.hasOwn(fields, prop)
      ) {
        const field = fields[prop]!;
        return make({
          _tag: "Prop",
          parent: self.expr,
          field,
          type: fieldResult(self.expr.type, field),
        });
      }
      if (prop in self) {
        const member = (self as unknown as Record<PropertyKey, unknown>)[prop];
        return typeof member === "function" ? member.bind(self) : member;
      }
      return undefined;
    },
    apply: (_target, _thisArg, args) => applyBag(self, args[0] ?? {}),
  }) as unknown as Query<unknown>;
}

const applyBag = <Value, Error>(
  self: QueryNode<Value, Error>,
  bag: Record<string, unknown>,
): Query<Value, Error> => {
  if (self.expr._tag === "Prop" || self.expr._tag === "Root") {
    return make<Value, Error>({
      ...self.expr,
      args: { ...self.expr.args, ...bag },
    });
  }
  return self as unknown as Query<Value, Error>;
};

export interface RootOptions {
  /** A leaf root whose value is a secret: extracted strings are wrapped in `Redacted`. */
  readonly sensitive?: boolean;
  /** The root field's GraphQL type, for example `[Project!]!`. */
  readonly type?: string;
  readonly check?: ScalarCheck;
  /** Field directives supported or required on this root field. */
  readonly directives?: ReadonlyArray<DirectiveMeta>;
}

const rootExpr = (
  op: "query" | "mutation",
  field: string,
  type: TypeRef,
  args: Record<string, unknown> | undefined,
  argTypes: ArgMeta | undefined,
  errors: ReadonlyArray<ErrorSpec>,
  options: RootOptions,
  connection?: boolean,
): RootExpr => ({
  _tag: "Root",
  op,
  field,
  args,
  argTypes,
  type,
  errors,
  ...(connection ? { connection: true } : {}),
  ...(options.sensitive ? { sensitive: true } : {}),
  ...(options.type ? { wireType: options.type } : {}),
  ...(options.check ? { check: options.check } : {}),
  ...(options.directives?.length ? { directives: options.directives } : {}),
});

export const root = <Value, Error = never>(
  op: "query" | "mutation",
  field: string,
  meta: TypeMeta,
  args?: Record<string, unknown>,
  argTypes?: ArgMeta,
  errors: ReadonlyArray<ErrorSpec> = [],
  options: RootOptions = {},
): Query<Value, Error> =>
  make(rootExpr(op, field, objectRef(meta), args, argTypes, errors, options));

export const rootList = <Item, Error = never>(
  op: "query" | "mutation",
  field: string,
  meta: TypeMeta,
  args?: Record<string, unknown>,
  argTypes?: ArgMeta,
  errors: ReadonlyArray<ErrorSpec> = [],
  options: RootOptions = {},
): Query<ReadonlyArray<Item>, Error> =>
  make(rootExpr(op, field, listRef(objectRef(meta)), args, argTypes, errors, options));

/** Root Relay connection: typed as `Query<Item[]>`, document uses `edges { node }`. */
export const rootConnection = <Item, Error = never>(
  op: "query" | "mutation",
  field: string,
  meta: TypeMeta,
  args?: Record<string, unknown>,
  argTypes?: ArgMeta,
  errors: ReadonlyArray<ErrorSpec> = [],
  options: RootOptions = {},
): Query<ReadonlyArray<Item>, Error> =>
  make(rootExpr(op, field, listRef(objectRef(meta)), args, argTypes, errors, options, true));

/** Root field whose GraphQL type is a scalar, enum, or list of those. */
export const rootLeaf = <Value, Error = never>(
  op: "query" | "mutation",
  field: string,
  list: boolean,
  args?: Record<string, unknown>,
  argTypes?: ArgMeta,
  errors: ReadonlyArray<ErrorSpec> = [],
  options: RootOptions = {},
): Query<Value, Error> =>
  make(
    rootExpr(
      op,
      field,
      list ? listRef({ tag: "scalar" }) : { tag: "scalar" },
      args,
      argTypes,
      errors,
      options,
    ),
  );

const printExpr = (expr: Expr): string => {
  switch (expr._tag) {
    case "Root":
      return expr.args ? `${expr.field}(${Object.keys(expr.args).join(", ")})` : expr.field;
    case "Prop":
      return `${printExpr(expr.parent)}.${expr.field.name}`;
    case "Item":
      return "$item";
    case "MapValue":
      return `map(${printExpr(expr.parent)})`;
    case "MapItems":
      return `mapItems(${printExpr(expr.parent)})`;
    case "Filter":
      return `filter(${printExpr(expr.parent)})`;
    case "FlatMap":
      return `flatMap(${printExpr(expr.parent)})`;
    case "Literal":
      return "of(...)";
  }
};

const emptySel = (field: string): SelNode => ({
  field,
  alias: undefined,
  args: undefined,
  children: new Map(),
  isScalar: false,
  isList: false,
});

const stableStringifyOrThrow = (value: unknown): string => {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringifyOrThrow).join(",")}]`;
  const keys = Object.keys(value as object).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringifyOrThrow((value as Record<string, unknown>)[key])}`).join(",")}}`;
};

type Forest = {
  kind: "query" | "mutation" | undefined;
  roots: SelNode;
  vars: Map<string, { type: string; value: unknown }>;
  varI: number;
  aliasI: number;
  rootAlias: WeakMap<object, string>;
  /** Response key of each root -> the root field and its declared errors. */
  rootErrors: Map<string, RootErrors>;
};

interface RootErrors {
  readonly field: string;
  readonly errors: ReadonlyArray<ErrorSpec>;
}

const bindArgsOrThrow = (
  forest: Forest,
  field: string,
  args: Record<string, unknown> | undefined,
  argTypes: ArgMeta | undefined,
): Record<string, string> | undefined => {
  if (args === undefined) return undefined;
  const bound: Record<string, string> = {};
  let hasArgs = false;
  for (const [name, value] of Object.entries(args)) {
    if (value === undefined) continue;
    const type =
      argTypes !== undefined && Object.hasOwn(argTypes, name) ? argTypes[name] : undefined;
    if (type === undefined) throw new GqlError(`${field} takes no argument "${name}"`);
    forest.vars.set(`v${forest.varI}`, { type, value });
    bound[name] = `v${forest.varI++}`;
    hasArgs = true;
  }
  return hasArgs ? bound : undefined;
};

const bindDirectivesOrThrow = (
  forest: Forest,
  field: string,
  rawDirectives: unknown,
  directiveSpecs: ReadonlyArray<DirectiveMeta> | undefined,
): ReadonlyArray<SelDirective> | undefined => {
  if (
    rawDirectives === undefined &&
    (directiveSpecs === undefined || directiveSpecs.length === 0)
  ) {
    return undefined;
  }
  if (rawDirectives !== undefined && !isRecord(rawDirectives)) {
    throw new GqlError(`${field}: $directives must be an object`);
  }
  const provided = isRecord(rawDirectives) ? rawDirectives : {};
  const specs = directiveSpecs ?? [];
  const byName = new Map(specs.map((d) => [d.name, d]));
  for (const name of Object.keys(provided)) {
    if (!byName.has(name)) throw new GqlError(`${field} takes no directive "@${name}"`);
  }
  const out: SelDirective[] = [];
  for (const spec of specs) {
    const val = provided[spec.name];
    const requiredArgs = Object.entries(spec.argTypes ?? {}).filter(([, t]) => t.endsWith("!"));
    if (val === undefined) {
      if (requiredArgs.length > 0) {
        throw new GqlError(`${field} requires directive "@${spec.name}"`);
      }
      continue;
    }
    if (val === false) {
      if (requiredArgs.length > 0) {
        throw new GqlError(`${field} requires directive "@${spec.name}"`);
      }
      continue;
    }
    if (val === true) {
      if (requiredArgs.length > 0) {
        throw new GqlError(
          `${field} directive "@${spec.name}" requires argument "${requiredArgs[0]![0]}"`,
        );
      }
      out.push({ name: spec.name, args: undefined });
      continue;
    }
    if (!isRecord(val)) {
      throw new GqlError(`${field} directive "@${spec.name}" value must be an object or boolean`);
    }
    for (const [argName] of requiredArgs) {
      if (val[argName] === undefined) {
        throw new GqlError(`${field} directive "@${spec.name}" requires argument "${argName}"`);
      }
    }
    out.push({
      name: spec.name,
      args: bindArgsOrThrow(forest, `${field} @${spec.name}`, val, spec.argTypes),
    });
  }
  return out.length > 0 ? out : undefined;
};

const ensureChildOrThrow = (
  forest: Forest,
  parent: SelNode,
  field: string,
  options: {
    args?: Record<string, unknown>;
    argTypes?: ArgMeta;
    directives?: ReadonlyArray<DirectiveMeta>;
    isScalar?: boolean;
    isList?: boolean;
    sensitive?: boolean;
    type?: string;
    check?: ScalarCheck;
  },
): SelNode => {
  const rawArgs = unwrapRedactedDeep(options.args) as Record<string, unknown> | undefined;
  let fieldArgs: Record<string, unknown> | undefined = rawArgs;
  let rawDirectives: unknown;
  if (rawArgs !== undefined && Object.hasOwn(rawArgs, "$directives")) {
    const { $directives, ...rest } = rawArgs;
    rawDirectives = $directives;
    fieldArgs = Object.keys(rest).length > 0 ? rest : undefined;
  }
  const key = rawArgs === undefined ? field : `${field}:${stableStringifyOrThrow(rawArgs)}`;
  const existing = parent.children.get(key);
  if (existing) return existing;
  const taken = new Set([...parent.children.values()].map((c) => c.alias ?? c.field));
  let alias: string | undefined;
  if (taken.has(field)) {
    do {
      alias = `${field}_${forest.aliasI++}`;
    } while (taken.has(alias));
  }
  const boundArgs = bindArgsOrThrow(forest, field, fieldArgs, options.argTypes);
  const boundDirectives = bindDirectivesOrThrow(forest, field, rawDirectives, options.directives);
  const sel: SelNode = {
    field,
    alias,
    args: boundArgs,
    ...(boundDirectives !== undefined ? { directives: boundDirectives } : {}),
    children: new Map(),
    isScalar: options.isScalar ?? false,
    isList: options.isList ?? false,
    ...(options.sensitive ? { sensitive: true } : {}),
    ...(options.type ? { type: options.type } : {}),
    ...(options.check ? { check: options.check } : {}),
  };
  parent.children.set(key, sel);
  return sel;
};

type Path = Array<string | "*">;

const paintConnectionOrThrow = (forest: Forest, connection: SelNode): Path => {
  const edges = ensureChildOrThrow(forest, connection, "edges", { isList: true });
  ensureChildOrThrow(forest, edges, "node", {});
  return ["edges", "node"];
};

const fieldSelection = (field: FieldMeta, args: Record<string, unknown> | undefined) => ({
  args,
  argTypes: field.argTypes,
  isScalar: field.kind === "scalar",
  isList: field.kind === "list",
  sensitive: field.sensitive,
  type: field.type,
  check: field.check,
});

const paintAbsOrThrow = (forest: Forest, expr: Expr): Path => {
  switch (expr._tag) {
    case "Root": {
      if (forest.kind !== undefined && forest.kind !== expr.op) {
        throw new GqlError(`cannot mix ${forest.kind} and ${expr.op} in one document`);
      }
      forest.kind = expr.op;
      const node = ensureChildOrThrow(forest, forest.roots, expr.field, {
        args: expr.args,
        argTypes: expr.argTypes,
        directives: expr.directives,
        // Leaf roots (`projectDelete: Boolean!`) take no sub-selection.
        isScalar: isScalarTypeRef(expr.type),
        isList: expr.type.tag === "list" && !expr.connection,
        sensitive: expr.sensitive,
        type: expr.wireType,
        check: expr.check,
      });
      const key = node.alias ?? node.field;
      forest.rootAlias.set(expr, key);
      forest.rootErrors.set(key, { field: expr.field, errors: expr.errors });
      return expr.connection ? [key, ...paintConnectionOrThrow(forest, node)] : [key];
    }
    case "Prop": {
      const parentPath = paintAbsOrThrow(forest, expr.parent);
      const parentSel = selAtOrThrow(forest.roots, parentPath);
      const node = ensureChildOrThrow(
        forest,
        parentSel,
        expr.field.name,
        fieldSelection(expr.field, expr.args),
      );
      const key = node.alias ?? node.field;
      forest.rootAlias.set(expr, key);
      const path = [...parentPath, key];
      return expr.field.kind === "connection"
        ? [...path, ...paintConnectionOrThrow(forest, node)]
        : path;
    }
    default:
      throw new GqlError(`paintAbs: ${expr._tag}`);
  }
};

const selAtOrThrow = (roots: SelNode, path: Path): SelNode => {
  let current = roots;
  for (const segment of path) {
    if (segment === "*") continue;
    const child = [...current.children.values()].find(
      (candidate) => (candidate.alias ?? candidate.field) === segment,
    );
    if (!child) {
      throw new GqlError(`internal: missing ${String(segment)}`);
    }
    current = child;
  }
  return current;
};

const connectionNodeSelOrThrow = (connection: SelNode): SelNode => {
  const edges = [...connection.children.values()].find((c) => c.field === "edges");
  const node = edges ? [...edges.children.values()].find((c) => c.field === "node") : undefined;
  if (!node) throw new GqlError("internal: connection missing edges.node");
  return node;
};

const relSelOrThrow = (forest: Forest, expr: Expr, listSel: SelNode): SelNode => {
  switch (expr._tag) {
    case "Item":
      return listSel;
    case "Prop": {
      const parent = relSelOrThrow(forest, expr.parent, listSel);
      const key = forest.rootAlias.get(expr) ?? expr.field.name;
      const child = [...parent.children.values()].find((c) => (c.alias ?? c.field) === key);
      if (!child) {
        throw new GqlError(`missing ${expr.field.name} in list selection`);
      }
      return expr.field.kind === "connection" ? connectionNodeSelOrThrow(child) : child;
    }
    default:
      return listSel;
  }
};

const paintRelOrThrow = (forest: Forest, expr: Expr, listSel: SelNode): void => {
  switch (expr._tag) {
    case "Item":
    case "Literal":
      return;
    case "Prop": {
      paintRelOrThrow(forest, expr.parent, listSel);
      const child = ensureChildOrThrow(
        forest,
        relSelOrThrow(forest, expr.parent, listSel),
        expr.field.name,
        fieldSelection(expr.field, expr.args),
      );
      forest.rootAlias.set(expr, child.alias ?? child.field);
      if (expr.field.kind === "connection") paintConnectionOrThrow(forest, child);
      return;
    }
    case "MapValue":
    case "FlatMap":
      paintRelOrThrow(forest, expr.parent, listSel);
      return;
    case "MapItems":
      paintRelOrThrow(forest, expr.parent, listSel);
      visitRelOrThrow(
        forceOrThrow(expr.mapped),
        forest,
        relSelOrThrow(forest, expr.parent, listSel),
      );
      return;
    case "Filter":
      paintRelOrThrow(forest, expr.parent, listSel);
      paintRelOrThrow(
        forest,
        forceOrThrow(expr.predicate),
        relSelOrThrow(forest, expr.parent, listSel),
      );
      return;
    case "Root":
      throw new GqlError("root inside list item");
  }
};

const visitExprOrThrow = (forest: Forest, expr: Expr): void => {
  switch (expr._tag) {
    case "Root":
    case "Prop":
      paintAbsOrThrow(forest, expr);
      return;
    case "Item":
      return;
    case "Literal":
      return;
    case "MapValue":
    case "FlatMap":
      visitExprOrThrow(forest, expr.parent);
      return;
    case "MapItems": {
      visitExprOrThrow(forest, expr.parent);
      const path = paintAbsOrThrow(forest, graphqlBaseOrThrow(expr.parent));
      visitRelOrThrow(forceOrThrow(expr.mapped), forest, selAtOrThrow(forest.roots, path));
      return;
    }
    case "Filter": {
      visitExprOrThrow(forest, expr.parent);
      if (isScalarTypeRef(expr.parent.type)) {
        paintRelOrThrow(forest, forceOrThrow(expr.predicate), emptySel(""));
        return;
      }
      const path = paintAbsOrThrow(forest, graphqlBaseOrThrow(expr.parent));
      paintRelOrThrow(forest, forceOrThrow(expr.predicate), selAtOrThrow(forest.roots, path));
      return;
    }
  }
};

const graphqlBaseOrThrow = (expr: Expr): Expr => {
  switch (expr._tag) {
    case "Root":
    case "Prop":
    case "Item":
      return expr;
    case "MapValue":
    case "MapItems":
    case "Filter":
    case "FlatMap":
      return graphqlBaseOrThrow(expr.parent);
    case "Literal":
      throw new GqlError("literal has no graphql base");
  }
};

const visitRelOrThrow = (plan: unknown, forest: Forest, listSel: SelNode): void => {
  if (isQuery(plan)) {
    paintRelOrThrow(forest, (plan as QueryNode).expr, listSel);
    return;
  }
  if (plan !== null && typeof plan === "object" && !Effect.isEffect(plan)) {
    for (const nested of Object.values(plan as Record<string, unknown>)) {
      visitRelOrThrow(nested, forest, listSel);
    }
  }
};

/**
 * Recurse through a builder return value. Query nodes contribute GraphQL
 * fields to `forest`; Effects are ignored until interpret (FlatMap).
 */
const visitPlanOrThrow = (plan: unknown, forest: Forest): void => {
  if (isQuery(plan)) {
    visitExprOrThrow(forest, (plan as QueryNode).expr);
    return;
  }
  if (Effect.isEffect(plan)) return;
  if (plan !== null && typeof plan === "object" && !Array.isArray(plan)) {
    for (const nested of Object.values(plan as Record<string, unknown>)) {
      visitPlanOrThrow(nested, forest);
    }
  }
};

const validate = (node: SelNode): string | undefined => {
  for (const child of node.children.values()) {
    if (!child.isScalar && child.children.size === 0) {
      return `field "${child.field}" has no sub-selection`;
    }
    const inner = validate(child);
    if (inner) return inner;
  }
  return undefined;
};

const printChildren = (node: SelNode, indent: number): string => {
  const pad = "  ".repeat(indent);
  const lines: Array<string> = [];
  for (const child of node.children.values()) {
    let head = child.alias ? `${child.alias}: ${child.field}` : child.field;
    if (child.args && Object.keys(child.args).length > 0) {
      const printed = Object.entries(child.args)
        .map(([argName, varName]) => `${argName}: $${varName}`)
        .join(", ");
      head += `(${printed})`;
    }
    if (child.directives && child.directives.length > 0) {
      for (const directive of child.directives) {
        if (directive.args && Object.keys(directive.args).length > 0) {
          const printed = Object.entries(directive.args)
            .map(([argName, varName]) => `${argName}: $${varName}`)
            .join(", ");
          head += ` @${directive.name}(${printed})`;
        } else {
          head += ` @${directive.name}`;
        }
      }
    }
    if (child.isScalar) lines.push(`${pad}${head}`);
    else {
      lines.push(`${pad}${head} {`);
      lines.push(printChildren(child, indent + 1));
      lines.push(`${pad}}`);
    }
  }
  return lines.join("\n");
};

const emptyForest = (): Forest => ({
  kind: undefined,
  roots: emptySel(""),
  vars: new Map(),
  varI: 0,
  aliasI: 0,
  rootAlias: new WeakMap(),
  rootErrors: new Map(),
});

const emitOrThrow = (forest: Forest): Compiled => {
  const err = validate(forest.roots);
  if (err) throw new GqlError(err);
  const kind = forest.kind ?? "query";
  const varDefs = [...forest.vars.entries()]
    .map(([name, binding]) => `$${name}: ${binding.type}`)
    .join(", ");
  const header = varDefs.length > 0 ? `${kind} Gql(${varDefs})` : `${kind} Gql`;
  const variables: Record<string, unknown> = {};
  for (const [name, binding] of forest.vars) variables[name] = binding.value;
  return {
    document: `${header} {\n${printChildren(forest.roots, 1)}\n}`,
    operationName: "Gql",
    variables,
    kind,
    tree: forest.roots,
    rootAlias: forest.rootAlias,
    rootErrors: forest.rootErrors,
  };
};

type Compiled = CompiledOperation & {
  readonly rootAlias: WeakMap<object, string>;
  readonly rootErrors: ReadonlyMap<string, RootErrors>;
};

interface CheckMode {
  readonly validating: boolean;
  readonly status: number | undefined;
}

/** The check of GraphQL's built-in scalars, which the generator leaves out. */
const builtinChecks: Readonly<Record<string, ScalarCheck>> = {
  String: "string",
  ID: "string",
  Int: "number",
  Float: "number",
  Boolean: "boolean",
};

const describeValue = (value: unknown): string =>
  value === null ? "null" : Array.isArray(value) ? "a list" : typeof value;

const parseFailure = (path: string, message: string, mode: CheckMode): GraphQLParseError =>
  new GraphQLParseError({
    message: `${path}: ${message}`,
    path,
    ...(mode.status !== undefined ? { status: mode.status } : {}),
  });

/**
 * Check one selected value against its selection. `type` is the GraphQL type
 * (`[String!]!`); `undefined` means the selection has no type, so its
 * `isList` decides; `""` is an item of such a list.
 */
const checkValueOrThrow = (
  sel: SelNode,
  value: unknown,
  type: string | undefined,
  path: string,
  mode: CheckMode,
): void => {
  if (value === undefined) {
    if (mode.validating || !sel.isScalar) {
      throw parseFailure(path, "missing from the response", mode);
    }
    return;
  }
  const nonNull = type?.endsWith("!") ?? false;
  if (value === null) {
    if (mode.validating && nonNull) {
      throw parseFailure(path, `null for the non-null type ${type}`, mode);
    }
    return;
  }
  const inner = nonNull ? type!.slice(0, -1) : type;
  const list = inner === undefined ? sel.isList : inner.startsWith("[");
  if (list) {
    if (!Array.isArray(value)) {
      if (mode.validating || !sel.isScalar) {
        throw parseFailure(path, `expected a list, got ${describeValue(value)}`, mode);
      }
      return;
    }
    const itemType = inner === undefined ? "" : inner.slice(1, -1);
    value.forEach((item, index) =>
      checkValueOrThrow(sel, item, itemType, `${path}.${index}`, mode),
    );
    return;
  }
  if (sel.isScalar) {
    const check = sel.check ?? builtinChecks[inner?.replace(/[[\]!]/g, "") ?? ""];
    if (mode.validating && check && !check.split("|").includes(typeof value)) {
      throw parseFailure(path, `expected ${check}, got ${describeValue(value)}`, mode);
    }
    return;
  }
  if (!isRecord(value)) {
    throw parseFailure(path, `expected an object, got ${describeValue(value)}`, mode);
  }
  checkSelectionOrThrow(sel, value, path, mode);
};

const checkSelectionOrThrow = (
  sel: SelNode,
  value: Record<string, unknown>,
  path: string,
  mode: CheckMode,
): void => {
  for (const child of sel.children.values()) {
    const key = child.alias ?? child.field;
    checkValueOrThrow(child, value[key], child.type, path ? `${path}.${key}` : key, mode);
  }
};

const checkResponseOrThrow = (tree: SelNode, data: Record<string, unknown>, mode: CheckMode) =>
  checkSelectionOrThrow(tree, data, "", mode);

const nodesFromConnection = (value: unknown): unknown => {
  if (value == null) return value;
  if (Array.isArray(value)) return value.map(nodesFromConnection);
  const edges = (value as Record<string, unknown>).edges;
  if (!Array.isArray(edges)) return [];
  return edges.map((edge) => (edge == null ? edge : (edge as Record<string, unknown>).node));
};

const readField = (parent: unknown, name: string): unknown => {
  if (parent == null) return parent;
  if (Array.isArray(parent)) {
    return parent.map((item) => (item == null ? item : (item as Record<string, unknown>)[name]));
  }
  return (parent as Record<string, unknown>)[name];
};

/**
 * Wrap a sensitive scalar in `Redacted`: a string, a JSON object, or each
 * item of a list of them.
 */
const redactValues = (value: unknown): unknown =>
  value === null || value === undefined
    ? value
    : Array.isArray(value)
      ? value.map(redactValues)
      : Redacted.make(value);

/** Copy `data` with the value of every sensitive field `sel` selects wrapped in `Redacted`. */
const redactSelected = (sel: SelNode, data: unknown): unknown => {
  if (sel.children.size === 0 || data === null || typeof data !== "object") return data;
  if (Array.isArray(data)) return data.map((item) => redactSelected(sel, item));
  const out: Record<string, unknown> = { ...data };
  for (const child of sel.children.values()) {
    const key = child.alias ?? child.field;
    out[key] = child.sensitive ? redactValues(out[key]) : redactSelected(child, out[key]);
  }
  return out;
};

const extractAbsOrThrow = (
  expr: Expr,
  data: unknown,
  rootAlias: WeakMap<object, string>,
): unknown => {
  switch (expr._tag) {
    case "Root": {
      const raw = (data as Record<string, unknown>)[rootAlias.get(expr) ?? expr.field];
      return expr.connection ? nodesFromConnection(raw) : raw;
    }
    case "Prop": {
      const value = readField(
        extractAbsOrThrow(expr.parent, data, rootAlias),
        rootAlias.get(expr) ?? expr.field.name,
      );
      return expr.field.kind === "connection" ? nodesFromConnection(value) : value;
    }
    default:
      throw new GqlError(`extractAbs: ${expr._tag}`);
  }
};

const extractRelOrThrow = (
  expr: Expr,
  item: unknown,
  rootAlias: WeakMap<object, string>,
): unknown => {
  switch (expr._tag) {
    case "Item":
      return item;
    case "Prop": {
      const value = readField(
        extractRelOrThrow(expr.parent, item, rootAlias),
        rootAlias.get(expr) ?? expr.field.name,
      );
      return expr.field.kind === "connection" ? nodesFromConnection(value) : value;
    }
    default:
      throw new GqlError(`extractRel: ${expr._tag}`);
  }
};

const inItem = (expr: Expr): boolean => {
  switch (expr._tag) {
    case "Item":
      return true;
    case "Prop":
    case "MapValue":
    case "MapItems":
    case "Filter":
    case "FlatMap":
      return inItem(expr.parent);
    default:
      return false;
  }
};

const listOrThrow = (value: unknown, expr: Expr): ReadonlyArray<unknown> | null | undefined => {
  if (value == null || Array.isArray(value)) return value as ReadonlyArray<unknown> | null;
  throw new GqlError(`${printExpr(expr)} is not a list`);
};

const interpretExprOrThrow = (
  expr: Expr,
  data: unknown,
  rootAlias: WeakMap<object, string>,
  item: unknown,
): unknown => {
  switch (expr._tag) {
    case "Literal":
      return expr.value;
    case "Item":
      return item;
    case "Root":
    case "Prop":
      return inItem(expr)
        ? extractRelOrThrow(expr, item, rootAlias)
        : extractAbsOrThrow(expr, data, rootAlias);
    case "MapValue": {
      const value = interpretExprOrThrow(expr.parent, data, rootAlias, item);
      return callbackOrThrow(() => expr.mapFn(value));
    }
    case "Filter": {
      const list = listOrThrow(interpretExprOrThrow(expr.parent, data, rootAlias, item), expr);
      if (list == null) return list;
      const predicate = forceOrThrow(expr.predicate);
      return list.filter((row) => Boolean(interpretExprOrThrow(predicate, data, rootAlias, row)));
    }
    case "MapItems": {
      const value = interpretExprOrThrow(expr.parent, data, rootAlias, item);
      const mapped = forceOrThrow(expr.mapped);
      if (expr.single) {
        return value == null ? null : interpretValueSyncOrThrow(mapped, data, rootAlias, value);
      }
      const list = listOrThrow(value, expr);
      if (list == null) return list;
      return list.map((row) => interpretValueSyncOrThrow(mapped, data, rootAlias, row));
    }
    case "FlatMap":
      throw new GqlError("FlatMap must be interpreted as Effect");
  }
};

const interpretValueSyncOrThrow = (
  plan: unknown,
  data: unknown,
  rootAlias: WeakMap<object, string>,
  item: unknown,
): unknown => {
  if (isQuery(plan)) {
    return interpretExprOrThrow((plan as QueryNode).expr, data, rootAlias, item);
  }
  if (plan !== null && typeof plan === "object" && !Effect.isEffect(plan)) {
    const out: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(plan as Record<string, unknown>)) {
      out[key] = interpretValueSyncOrThrow(nested, data, rootAlias, item);
    }
    return out;
  }
  return plan;
};

const interpretPlan = (
  plan: unknown,
  data: unknown,
  rootAlias: WeakMap<object, string>,
): Effect.Effect<unknown, unknown, GqlTransport> =>
  Effect.gen(function* () {
    if (isQuery(plan)) {
      const expr = (plan as QueryNode).expr;
      if (expr._tag === "FlatMap") {
        const resolved = yield* Effect.try({
          try: () => interpretExprOrThrow(expr.parent, data, rootAlias, undefined),
          catch: compileFailure,
        });
        const next = yield* Effect.try({
          try: () => callbackOrThrow(() => expr.flatMapFn(resolved)),
          catch: compileFailure,
        });
        if (Effect.isEffect(next)) return yield* next;
        if (isQuery(next)) return yield* interpretPlan(next, data, rootAlias);
        return next;
      }
      return yield* Effect.try({
        try: () => interpretExprOrThrow(expr, data, rootAlias, undefined),
        catch: compileFailure,
      });
    }
    if (Effect.isEffect(plan)) return yield* plan;
    if (plan !== null && typeof plan === "object" && !Array.isArray(plan)) {
      const out: Record<string, unknown> = {};
      for (const [key, nested] of Object.entries(plan as Record<string, unknown>)) {
        out[key] = yield* interpretPlan(nested, data, rootAlias);
      }
      return out;
    }
    return plan;
  }) as Effect.Effect<unknown, unknown, GqlTransport>;

/**
 * Compile every Query in `plan` into one document, POST it, then replace
 * Query/Effect leaves with plain data (`UnwrapPlan`).
 */
const evaluatePlan = <Plan>(
  plan: Plan,
): Effect.Effect<UnwrapPlan<Plan>, QueryError<PlanError<Plan>>, GqlTransport> =>
  Effect.gen(function* () {
    const forest = emptyForest();
    const compiled = yield* Effect.try({
      try: () => {
        visitPlanOrThrow(plan, forest);
        return forest.roots.children.size > 0 ? emitOrThrow(forest) : undefined;
      },
      catch: compileFailure,
    });
    let data: unknown = {};
    let rootAlias: WeakMap<object, string> = new WeakMap();
    if (compiled !== undefined) {
      data = yield* execute(compiled);
      rootAlias = compiled.rootAlias;
    }
    return (yield* interpretPlan(plan, data, rootAlias)) as UnwrapPlan<Plan>;
  }) as Effect.Effect<UnwrapPlan<Plan>, QueryError<PlanError<Plan>>, GqlTransport>;

/**
 * POST one compiled document and fail with its classified errors. Queries
 * run under the SDK's retry policy (core's default without one) while every
 * failure is retryable; mutations never retry, since an error can follow a
 * side effect that already happened.
 */
const execute = (compiled: Compiled): Effect.Effect<unknown, ExecuteError, GqlTransport> => {
  const once = Effect.gen(function* () {
    const transport = yield* GqlTransport;
    const response = yield* transport.execute(compiled);
    const raw = response.errors ?? [];
    if (raw.length === 0) {
      // Without errors, a GraphQL response must carry a `data` object.
      const responseData = response.data;
      if (!isRecord(responseData)) {
        return yield* Effect.fail(
          new GraphQLTransportError({
            message: "GraphQL response has no data object and no errors",
            status: response.status,
          }),
        );
      }
      const validating = yield* isValidating;
      yield* Effect.try({
        try: () =>
          checkResponseOrThrow(compiled.tree, responseData, {
            validating,
            status: response.status,
          }),
        catch: (cause) =>
          cause instanceof GraphQLParseError
            ? cause
            : new GraphQLParseError({
                message: cause instanceof Error ? cause.message : String(cause),
                path: "",
              }),
      });
      return redactSelected(compiled.tree, responseData);
    }
    const data = redactSelected(compiled.tree, response.data);
    const issues = raw.map((error) => classify(compiled, error, response));
    const [first, ...rest] = issues as [GraphQLIssue, ...GraphQLIssue[]];
    return yield* Effect.fail(
      rest.every((issue) => issue._tag === first._tag)
        ? first
        : new GraphQLFailure({
            errors: [first, ...rest],
            data,
            status: response.status,
          }),
    );
  });
  return Effect.withFiber((fiber) => {
    const debug = fiber.getRef(Telemetry.Debug);
    const transport = Context.getOrUndefined(fiber.context, GqlTransport);
    const attempts =
      compiled.kind === "query"
        ? withRetry(
            Effect.tapError(once, (error) => markRetryable(compiled, error)),
            transport?.retry,
            debug,
            undefined,
            retryHint,
          )
        : once;
    const telemetry = transport?.telemetry;
    if (telemetry === undefined) return attempts;
    const [info, input] = documentInfo(telemetry, compiled);
    return Telemetry.operationSpan(fiber, debug, info, undefined, input, () => attempts);
  }) as Effect.Effect<unknown, ExecuteError, GqlTransport>;
};

/**
 * One document's span facts: its root fields name it, and their arguments
 * fill the attributes the SDK's `fields` rules name (an input object keyed
 * `<kind>.<field>.<argument>`).
 */
const documentInfo = (
  telemetry: GraphQLTelemetry,
  compiled: Compiled,
): readonly [Telemetry.OperationInfo, Record<string, unknown>] => {
  const roots = [...new Set([...compiled.tree.children.values()].map((node) => node.field))];
  const single = roots.length === 1 ? roots[0] : undefined;
  const target = single ?? compiled.kind;
  const input: Record<string, unknown> = {};
  const rules: Record<string, ReadonlyArray<Telemetry.AttributeRule>> = {};
  for (const node of compiled.tree.children.values()) {
    const fieldRules = telemetry.fields?.[`${compiled.kind}.${node.field}`];
    if (fieldRules === undefined || node.args === undefined) continue;
    for (const arg in node.args) {
      const argRules = fieldRules[arg];
      if (argRules === undefined) continue;
      const key = `${compiled.kind}.${node.field}.${arg}`;
      input[key] = compiled.variables[node.args[arg]!];
      rules[key] = argRules;
    }
  }
  const info = Telemetry.operationInfo(
    telemetry,
    {
      name: `${telemetry.prefix}.${target}`,
      method: `${telemetry.prefix}/${target}`,
      attributes: {
        "graphql.operation.type": compiled.kind,
        ...(single !== undefined ? { "graphql.operation.name": single } : {}),
      },
      input: rules,
    },
    undefined,
  );
  return [info, input];
};

type ExecuteError = GraphQLIssue | GraphQLFailure | GraphQLTransportError | GraphQLParseError;

const isRetryable = (compiled: Compiled, error: ExecuteError): boolean => {
  if (error instanceof GraphQLTransportError) {
    return (
      error.status === undefined || error.status === 429 || isRetryableServerStatus(error.status)
    );
  }
  const retryable = new Set(
    [...compiled.rootErrors.values()].flatMap((root) =>
      root.errors.filter((spec) => spec.retryable).map((spec) => spec.tag),
    ),
  );
  return error instanceof GraphQLFailure
    ? error.errors.every((issue) => retryable.has(issue._tag))
    : retryable.has(error._tag);
};

const markRetryable = (compiled: Compiled, error: ExecuteError): Effect.Effect<void> => {
  if (!hasRetryableMark(error) && isRetryable(compiled, error)) {
    const throttling =
      error instanceof GraphQLFailure
        ? error.errors.some(isThrottling)
        : error instanceof GraphQLTransportError
          ? error.status === 429
          : isThrottling(error);
    Object.defineProperty(error, retryableKey, { value: { throttling }, enumerable: false });
  }
  return Effect.void;
};

const secondsOf = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;

/** GraphQL errors carry `retryAfter` in seconds; a mixed failure waits for its longest. */
const retryHint: RetryHint = (error) => {
  const seconds =
    error instanceof GraphQLFailure
      ? error.errors.reduce<number | undefined>((longest, issue) => {
          const s = secondsOf(issue.retryAfter);
          return s === undefined || (longest !== undefined && longest >= s) ? longest : s;
        }, undefined)
      : secondsOf((error as { retryAfter?: unknown } | null)?.retryAfter);
  return seconds === undefined ? undefined : Duration.seconds(seconds);
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Pick the most specific matcher among the errors the root at `path[0]`
 * declares (or the global errors for a path-less error). A tie between
 * different tags is ambiguous and stays {@link UnknownGraphQLError}.
 */
const classify = (compiled: Compiled, entry: unknown, response: GraphQLResponse): GraphQLIssue => {
  // The entry comes from the wire: anything that is not an object (`null`,
  // a bare string) is read as an error with only a message.
  const raw: Partial<RawGraphQLError> = isRecord(entry)
    ? (entry as Partial<RawGraphQLError>)
    : {
        message:
          typeof entry === "string"
            ? entry
            : `malformed GraphQL error entry (${entry === null ? "null" : typeof entry})`,
      };
  const rawPath = Array.isArray(raw.path) ? (raw.path as ReadonlyArray<unknown>) : undefined;
  const root = typeof rawPath?.[0] === "string" ? compiled.rootErrors.get(rawPath[0]) : undefined;
  // The error classes validate `path` and `locations`, so a malformed value
  // is left out instead of making the constructor throw.
  const path = rawPath?.every((key) => typeof key === "string" || typeof key === "number")
    ? (rawPath as ReadonlyArray<string | number>)
    : undefined;
  const locations =
    Array.isArray(raw.locations) &&
    raw.locations.every(
      (location: unknown) =>
        isRecord(location) &&
        typeof location.line === "number" &&
        typeof location.column === "number",
    )
      ? raw.locations
      : undefined;
  const candidates = root
    ? root.errors
    : uniqueByTag(
        [...compiled.rootErrors.values()].flatMap((entry) =>
          entry.errors.filter((spec) => spec.global),
        ),
      );
  const extensions = isRecord(raw.extensions) ? raw.extensions : {};
  const code =
    typeof extensions.code === "string"
      ? extensions.code
      : typeof extensions.errorCode === "string"
        ? extensions.errorCode
        : undefined;
  const message = typeof raw.message === "string" ? raw.message : "";
  const retryHeader = response.headers?.["retry-after"];
  const props: GraphQLIssueProps = {
    message,
    code,
    path,
    locations,
    extensions: raw.extensions,
    traceId:
      typeof extensions.traceId === "string"
        ? extensions.traceId
        : typeof raw.traceId === "string"
          ? raw.traceId
          : undefined,
    status: response.status,
    retryAfter: retryHeader && /^\d+(\.\d+)?$/.test(retryHeader) ? Number(retryHeader) : undefined,
  };
  const matches = candidates.flatMap((spec) =>
    spec.matchers
      .filter(
        (matcher) =>
          (matcher.code === undefined || matcher.code === code) &&
          (matcher.message === undefined || matcher.message === message) &&
          (matcher.messageIncludes === undefined || message.includes(matcher.messageIncludes)),
      )
      .map((matcher) => ({
        spec,
        score:
          (matcher.code ? 1 : 0) + (matcher.message ? 4 : 0) + (matcher.messageIncludes ? 2 : 0),
      })),
  );
  matches.sort((a, b) => b.score - a.score);
  const best = matches[0];
  if (
    best &&
    !matches.some((match) => match.score === best.score && match.spec.tag !== best.spec.tag)
  ) {
    return best.spec.make(props);
  }
  return new UnknownGraphQLError({
    ...props,
    coordinate: root?.field,
  });
};

const uniqueByTag = (specs: ReadonlyArray<ErrorSpec>): ErrorSpec[] => [
  ...new Map(specs.map((spec) => [spec.tag, spec])).values(),
];

/** `Query.of` / pure. */
export const ofQuery = <Value>(value: Value): Query<Value> =>
  make({ _tag: "Literal", value, type: { tag: "scalar" } });

const filterImpl = (
  source: QueryNode,
  predicate: (item: QueryNode) => QueryNode,
): Query<unknown> => {
  const predicateExpr = lazy(function predicateOrThrow(): Expr {
    const proto =
      source.expr.type.tag === "scalar"
        ? new QueryNode({ _tag: "Item", list: source.expr, type: { tag: "scalar" } })
        : itemQueryOrThrow(source);
    const result = callbackOrThrow(() => predicate(proto));
    if (!isQuery(result)) throw new GqlError("a Query.filter predicate must return a Query");
    return (result as QueryNode).expr;
  });
  return make({
    _tag: "Filter",
    parent: source.expr,
    predicate: predicateExpr,
    type: source.expr.type,
  });
};

type ListItem<Value> = [NonNullable<Value>] extends [ReadonlyArray<infer Item>] ? Item : never;

type FilterOutput<Value> = ReadonlyArray<ListItem<Value>> | Nullish<Value>;

export function filterQuery<Value extends ReadonlyArray<unknown> | null | undefined, Error = never>(
  predicate: (item: Query<ListItem<Value>>) => QueryNode<boolean, any>,
): (source: QueryNode<Value, Error>) => Query<FilterOutput<Value>, Error>;
export function filterQuery<Value extends ReadonlyArray<unknown> | null | undefined, Error = never>(
  source: QueryNode<Value, Error>,
  predicate: (item: Query<ListItem<Value>>) => QueryNode<boolean, any>,
): Query<FilterOutput<Value>, Error>;
export function filterQuery(sourceOrPredicate: any, predicate?: any): any {
  if (predicate === undefined) {
    return (source: QueryNode) => filterImpl(source, sourceOrPredicate);
  }
  return filterImpl(sourceOrPredicate, predicate);
}

/**
 * What `Query.map`'s callback receives: a Query per item for lists of
 * selectable objects, a Query for an object (so its fields get selected),
 * and the plain value for scalars (including {@link OpaqueScalar},
 * `Redacted`, and scalar lists).
 */
export type MapInput<Value> =
  IsScalar<Value> extends true
    ? UnwrapOpaqueScalar<Value>
    : [NonNullable<Value>] extends [ReadonlyArray<infer Item>]
      ? Query<Item>
      : [NonNullable<Value>] extends [object]
        ? Query<NonNullable<Value>>
        : Value;

/** Wrap non-scalar mapped values as opaque so chained queries match runtime `mapImpl`. */
export type OpaqueMapped<Value> = 0 extends 1 & Value
  ? Value
  : Value extends null | undefined
    ? Value
    : Value extends ReadonlyArray<any>
      ? { [Key in keyof Value]: OpaqueMapped<Value[Key]> }
      : IsScalar<Value> extends true
        ? Value
        : OpaqueScalar<Value>;

/** An object or list mapped through a `null` value stays `null`. */
export type MapOutput<Value, Mapped> =
  IsScalar<Value> extends true
    ? OpaqueMapped<Mapped>
    : [NonNullable<Value>] extends [ReadonlyArray<unknown>]
      ? ReadonlyArray<OpaqueMapped<UnwrapPlan<Mapped>>> | Nullish<Value>
      : [NonNullable<Value>] extends [object]
        ? OpaqueMapped<UnwrapPlan<Mapped>> | Nullish<Value>
        : OpaqueMapped<Mapped>;

const mapImpl = (source: QueryNode, mapFn: (value: any) => unknown): Query<unknown> => {
  if (source.expr.type.tag === "object") {
    const item = new QueryNode({ _tag: "Item", list: source.expr, type: source.expr.type });
    return make({
      _tag: "MapItems",
      parent: source.expr,
      mapped: lazy(function mappedOrThrow() {
        return callbackOrThrow(() => mapFn(item));
      }),
      single: true,
      type: { tag: "scalar" },
    });
  }
  if (source.expr.type.tag === "list" && !isScalarTypeRef(source.expr.type)) {
    return make({
      _tag: "MapItems",
      parent: source.expr,
      mapped: lazy(function mappedOrThrow() {
        const item = itemQueryOrThrow(source);
        return callbackOrThrow(() => mapFn(item));
      }),
      type: listRef({ tag: "scalar" }),
    });
  }
  return make({
    _tag: "MapValue",
    parent: source.expr,
    mapFn,
    type: { tag: "scalar" },
  });
};

// Indexed conditional blocks reverse inference from callbacks without built-in `NoInfer<...>`,
// avoiding sticky `NoInfer` leakage into generic callbacks like `Effect.succeed` and `Function.identity`.
export function mapQuery<Value, Mapped, Error = never>(
  mapFn: (value: [MapInput<Value>][[Value] extends [any] ? 0 : never]) => Mapped,
): (source: QueryNode<Value, Error>) => Query<MapOutput<Value, Mapped>, Error>;
export function mapQuery<Value, Mapped, Error = never>(
  source: QueryNode<Value, Error>,
  mapFn: (value: [MapInput<Value>][[Value] extends [any] ? 0 : never]) => Mapped,
): Query<MapOutput<Value, Mapped>, Error>;
export function mapQuery(sourceOrMapFn: any, mapFn?: any): any {
  if (mapFn === undefined) {
    return (source: QueryNode) => mapImpl(source, sourceOrMapFn);
  }
  return mapImpl(sourceOrMapFn, mapFn);
}

const flatMapImpl = (source: QueryNode, flatMapFn: (value: unknown) => unknown): Query<unknown> => {
  return make({
    _tag: "FlatMap",
    parent: source.expr,
    flatMapFn,
    type: { tag: "scalar" },
  });
};

// Same non-sticky reverse-inference block as `mapQuery`.
export function flatMapQuery<Value, Result, Error, Requirements, SourceError = never>(
  flatMapFn: (
    value: [UnwrapOpaqueScalar<Value>][[Value] extends [any] ? 0 : never],
  ) => Effect.Effect<Result, Error, Requirements> | QueryNode<Result, Error>,
): (source: QueryNode<Value, SourceError>) => Query<Result, SourceError | Error>;
export function flatMapQuery<Value, Result, Error, Requirements, SourceError = never>(
  source: QueryNode<Value, SourceError>,
  flatMapFn: (
    value: [UnwrapOpaqueScalar<Value>][[Value] extends [any] ? 0 : never],
  ) => Effect.Effect<Result, Error, Requirements> | QueryNode<Result, Error>,
): Query<Result, SourceError | Error>;
export function flatMapQuery(sourceOrFlatMapFn: any, flatMapFn?: any): any {
  if (flatMapFn === undefined) {
    return (source: QueryNode) => flatMapImpl(source, sourceOrFlatMapFn);
  }
  return flatMapImpl(sourceOrFlatMapFn, flatMapFn);
}

/**
 * Builder -> Effect. The inner function is *not* a generator; it returns a
 * plan of Query/Effect values. Query.fn visits the plan, POSTs one document,
 * then interprets Map/Filter/FlatMap/Of.
 */
export const queryFn =
  <Arguments extends Array<unknown>, Plan>(
    build: (...args: Arguments) => Plan,
  ): ((
    ...args: Arguments
  ) => Effect.Effect<UnwrapPlan<Plan>, QueryError<PlanError<Plan>>, GqlTransport>) =>
  (...args) =>
    Effect.flatMap(
      Effect.try({
        try: () => callbackOrThrow(() => build(...args)),
        catch: compileFailure,
      }),
      evaluatePlan,
    ) as Effect.Effect<UnwrapPlan<Plan>, QueryError<PlanError<Plan>>, GqlTransport>;

// -- Pagination --
//
// A connection lens hides `edges`/`pageInfo`. `Query.pages` re-evaluates the
// query once per page: it sets the connection's `after` argument, paints
// `pageInfo { hasNextPage endCursor }` next to `edges`, and stops when
// `hasNextPage` is false.

const rootOf = (expr: Expr): RootExpr | undefined => {
  switch (expr._tag) {
    case "Root":
      return expr;
    case "Prop":
    case "MapValue":
    case "MapItems":
    case "Filter":
    case "FlatMap":
      return rootOf(expr.parent);
    case "Item":
      return rootOf(expr.list);
    case "Literal":
      return undefined;
  }
};

/** The connection a paged query reads, below any list-level Map/Filter. */
const connectionOfOrThrow = (expr: Expr): RootExpr | PropExpr => {
  const base = graphqlBaseOrThrow(expr);
  if (rootOf(base)?.op === "mutation") {
    throw new GqlError(`Query.pages cannot paginate a mutation (${printExpr(base)})`);
  }
  const isConnection =
    (base._tag === "Root" && base.connection === true) ||
    (base._tag === "Prop" && base.field.kind === "connection");
  if (!isConnection || inItem(base)) {
    throw new GqlError(`Query.pages needs a Relay connection, got ${printExpr(base)}`);
  }
  const argTypes = base._tag === "Root" ? base.argTypes : base.field.argTypes;
  if (!argTypes || !("after" in argTypes)) {
    throw new GqlError(`${printExpr(base)} takes no "after" cursor`);
  }
  if (base.args?.last !== undefined || base.args?.before !== undefined) {
    throw new GqlError(
      `Query.pages paginates forward via "after" and cannot be combined with "last" or "before"`,
    );
  }
  return base as RootExpr | PropExpr;
};

/** Rebuild `expr` with the connection's `after` argument set. */
const withCursorOrThrow = (expr: Expr, connection: Expr, after: string | undefined): Expr => {
  if (expr === connection) {
    const current = expr as RootExpr | PropExpr;
    return { ...current, args: { ...current.args, after } } as Expr;
  }
  switch (expr._tag) {
    case "MapItems":
    case "Filter":
    case "MapValue":
    case "FlatMap":
      return { ...expr, parent: withCursorOrThrow(expr.parent, connection, after) };
    default:
      throw new GqlError(`withCursor: ${expr._tag}`);
  }
};

/** The value at `path`, or the {@link GqlError} for a path that crosses a list. */
const readPath = (data: unknown, path: Path): unknown => {
  let current = data;
  for (const segment of path) {
    if (current == null) return undefined;
    if (Array.isArray(current)) {
      return new GqlError("Query.pages cannot page a connection inside a list");
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
};

interface PageState {
  readonly after: string | undefined;
  readonly seen: ReadonlySet<string>;
}

const fetchPage = <Item>(
  query: QueryNode<ReadonlyArray<Item> | null, unknown>,
  connection: RootExpr | PropExpr,
  state: PageState,
) =>
  Effect.gen(function* () {
    const { pageExpr, connectionPath, compiled } = yield* Effect.try({
      try: () => {
        const pageExpr = withCursorOrThrow(query.expr, connection, state.after);
        const forest = emptyForest();
        visitExprOrThrow(forest, pageExpr);
        const nodePath = paintAbsOrThrow(
          forest,
          withCursorOrThrow(connection, connection, state.after),
        );
        const connectionPath = nodePath.slice(0, -2);
        const pageInfo = ensureChildOrThrow(
          forest,
          selAtOrThrow(forest.roots, connectionPath),
          "pageInfo",
          {},
        );
        ensureChildOrThrow(forest, pageInfo, "hasNextPage", { isScalar: true });
        ensureChildOrThrow(forest, pageInfo, "endCursor", { isScalar: true });
        return { pageExpr, connectionPath, compiled: emitOrThrow(forest) };
      },
      catch: compileFailure,
    });
    const data = yield* execute(compiled);
    const items = (yield* interpretPlan(make(pageExpr), data, compiled.rootAlias)) as
      | ReadonlyArray<UnwrapOpaqueScalar<Item>>
      | null
      | undefined;
    const connectionValue = readPath(data, connectionPath);
    if (connectionValue instanceof GqlError) return yield* connectionValue;
    if (connectionValue == null) {
      return [items ?? [], Option.none<PageState>()] as const;
    }
    const info = isRecord(connectionValue) ? connectionValue.pageInfo : undefined;
    if (!isRecord(info) || typeof info.hasNextPage !== "boolean") {
      return yield* new GraphQLPaginationError({
        message: `${printExpr(connection)} returned missing or invalid pageInfo`,
        cursor: null,
      });
    }
    if (info.hasNextPage !== true) {
      return [items ?? [], Option.none<PageState>()] as const;
    }
    const cursor = typeof info.endCursor === "string" ? info.endCursor : null;
    if (
      cursor === null ||
      cursor.length === 0 ||
      cursor === state.after ||
      state.seen.has(cursor)
    ) {
      return yield* new GraphQLPaginationError({
        message: `${printExpr(connection)} returned a non-advancing cursor`,
        cursor,
      });
    }
    return [
      items ?? [],
      Option.some({ after: cursor, seen: new Set([...state.seen, cursor]) }),
    ] as const;
  });

/**
 * Every page of a Relay connection, one request per page. `query` is a
 * connection lens (root or nested under objects), optionally mapped or
 * filtered: `Query.pages(Railway.project({ id }).services({ first: 50 }))`.
 * Starts from the query's own `after` argument, if any.
 */
export const pagesQuery = <Item, Error>(
  query: QueryNode<ReadonlyArray<Item> | null, Error>,
): Stream.Stream<
  ReadonlyArray<UnwrapOpaqueScalar<Item>>,
  QueryError<Error> | GraphQLPaginationError,
  GqlTransport
> =>
  Stream.unwrap(
    Effect.map(
      Effect.try({ try: () => connectionOfOrThrow(query.expr), catch: compileFailure }),
      (connection) => {
        const after = connection.args?.after;
        return Stream.paginate<
          PageState,
          ReadonlyArray<UnwrapOpaqueScalar<Item>>,
          QueryError<Error> | GraphQLPaginationError,
          GqlTransport
        >(
          {
            after: typeof after === "string" ? after : undefined,
            seen: new Set(typeof after === "string" && after.length > 0 ? [after] : []),
          },
          (state) =>
            fetchPage(query, connection, state).pipe(
              Effect.map(([items, next]) => [[items], next] as const),
            ) as Effect.Effect<
              readonly [
                ReadonlyArray<ReadonlyArray<UnwrapOpaqueScalar<Item>>>,
                Option.Option<PageState>,
              ],
              QueryError<Error> | GraphQLPaginationError,
              GqlTransport
            >,
        );
      },
    ),
  );

/** Every node of a Relay connection, across all pages. */
export const itemsQuery = <Item, Error>(
  query: QueryNode<ReadonlyArray<Item> | null, Error>,
): Stream.Stream<
  UnwrapOpaqueScalar<Item>,
  QueryError<Error> | GraphQLPaginationError,
  GqlTransport
> => pagesQuery(query).pipe(Stream.flatMap(Stream.fromIterable));
