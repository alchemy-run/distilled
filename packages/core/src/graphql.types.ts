/** Compile-only: Query.fn unwraps Query/Effect fields on the returned plan. */

import type * as Effect from "effect/Effect";
import type * as Function from "effect/Function";
import type * as Redacted from "effect/Redacted";
import type * as Stream from "effect/Stream";
import {
  filterQuery,
  flatMapQuery,
  itemsQuery,
  mapQuery,
  ofQuery,
  pagesQuery,
  queryFn,
} from "./graphql.ts";
import type {
  FieldWithArgs,
  GqlError,
  GraphQLFailure,
  GraphQLTransportError,
  OpaqueMapped,
  OpaqueScalar,
  UnknownGraphQLError,
  UnwrapOpaqueScalar,
} from "./graphql.ts";
import type { PlanError, Query, QueryError, UnwrapPlan } from "./query.ts";

type Plan = {
  readonly email: Query<string>;
  readonly projects: Query<ReadonlyArray<{ name: string; stars: number }>>;
  readonly flag: Effect.Effect<boolean>;
};

type Unwrapped = UnwrapPlan<Plan>;
type Assert<T extends true> = T;
type Equal<Left, Right> = [Left] extends [Right] ? ([Right] extends [Left] ? true : false) : false;
type StrictEqual<L, R> =
  (<T>() => T extends L ? 1 : 2) extends <T>() => T extends R ? 1 : 2 ? true : false;

type _Email = Assert<Equal<Unwrapped["email"], string>>;
type _Projects = Assert<
  Equal<Unwrapped["projects"], ReadonlyArray<{ name: string; stars: number }>>
>;
type _Flag = Assert<Equal<Unwrapped["flag"], boolean>>;

// U+2500U+2500 Errors U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500
declare class NotFound {
  readonly _tag: "NotFound";
  readonly message: string;
}
declare class RateLimited {
  readonly _tag: "RateLimited";
  readonly message: string;
}
declare const project: Query<
  { name: string; services: ReadonlyArray<{ name: string }> },
  NotFound | RateLimited
>;
declare const me: Query<{ email: string }, RateLimited>;
declare const lookup: Effect.Effect<number, "lookup-failed">;

type ErrorPlan = {
  readonly name: typeof project.name;
  readonly services: Query<ReadonlyArray<string>, NotFound>;
  readonly email: typeof me.email;
  readonly lookup: typeof lookup;
};

type _FieldsKeepRootErrors = Assert<
  Equal<(typeof project.name)["errorType"], NotFound | RateLimited>
>;
type _PlanError = Assert<Equal<PlanError<ErrorPlan>, NotFound | RateLimited | "lookup-failed">>;
type _NoErrors = Assert<Equal<PlanError<{ literal: 1 }>, never>>;
type _QueryError = Assert<
  Equal<
    Exclude<
      QueryError<NotFound>,
      | GraphQLFailure<NotFound | UnknownGraphQLError>
      | UnknownGraphQLError
      | GraphQLTransportError
      | GqlError
    >,
    NotFound
  >
>;

// U+2500U+2500 Pagination U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500
declare const services: Query<ReadonlyArray<{ name: string }>, NotFound>;
type PagedItems = ReturnType<typeof itemsQuery<{ name: string }, NotFound>>;
type _ItemsValue = Assert<Equal<Stream.Success<PagedItems>, { name: string }>>;
type _ItemsError = Assert<
  Equal<
    Extract<Stream.Error<PagedItems>, { _tag: "NotFound" | "GraphQLPaginationError" }>["_tag"],
    "NotFound" | "GraphQLPaginationError"
  >
>;
export type _Services = typeof services;

// U+2500U+2500 Nullability U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500
declare const nullable: Query<{
  owner: { name: string; tags: ReadonlyArray<string> | null } | null;
}>;
type _NullParent = Assert<Equal<UnwrapPlan<typeof nullable.owner.name>, string | null>>;

// U+2500U+2500 Query.map on objects U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500U+2500
declare const service: Query<{
  name: string;
  stars: number;
  latestDeployment: { id: string; status: string } | null;
  tags: ReadonlyArray<{ label: string }>;
}>;
const deployment = /*@__PURE__*/ service.latestDeployment.pipe(
  /*@__PURE__*/ mapQuery((d) => ({ id: d.id, status: d.status })),
);
type _ObjectMap = Assert<
  Equal<UnwrapPlan<typeof deployment>, { id: string; status: string } | null>
>;
const popular = /*@__PURE__*/ service.stars.pipe(/*@__PURE__*/ mapQuery((stars) => stars > 5));
type _ScalarMap = Assert<Equal<UnwrapPlan<typeof popular>, boolean>>;
const labels = /*@__PURE__*/ service.tags.pipe(/*@__PURE__*/ mapQuery((tag) => tag.label));
type _ListMap = Assert<Equal<UnwrapPlan<typeof labels>, ReadonlyArray<string>>>;

// Fields with arguments: a required argument makes the field a call only;
// all-optional arguments also allow the bare read.
declare const accountQuery: Query<{
  byId: FieldWithArgs<{ name: string }, { readonly accountId: string }>;
  avatarUrl: FieldWithArgs<string, { readonly size?: number | undefined }, false>;
}>;
type _ById = Assert<Equal<UnwrapPlan<ReturnType<typeof accountQuery.byId>["name"]>, string>>;
type _AvatarCall = Assert<Equal<UnwrapPlan<ReturnType<typeof accountQuery.avatarUrl>>, string>>;
type _AvatarBare = Assert<Equal<UnwrapPlan<typeof accountQuery.avatarUrl>, string>>;
// @ts-expect-error a required argument cannot be left out
accountQuery.byId({});
// @ts-expect-error a field with a required argument has no bare read
type _NoBareRead = (typeof accountQuery.byId)["pipe"];

// Opaque object-typed scalars, Redacted, FieldWithArgs, and nested arrays.
type S = { readonly entries?: Readonly<Record<string, { readonly label?: string }>> | undefined };
type Dict = Readonly<Record<string, string>>;
type AssertAll<T extends ReadonlyArray<true>> = T;
declare function planIs<E>(): <P>(p: Equal<UnwrapPlan<P>, E> extends true ? P : never) => void;
declare function planExact<E>(): <P>(
  p: StrictEqual<UnwrapPlan<P>, E> extends true ? P : never,
) => void;
declare function streamIs<E>(): <A, Err, R>(
  s: Equal<A, E> extends true ? Stream.Stream<A, Err, R> : never,
) => void;
declare const resQ: Query<{
  readonly settings: FieldWithArgs<OpaqueScalar<S>, { readonly detailed?: boolean }, false>;
  readonly annotations: OpaqueScalar<Dict> | null;
  readonly credentials: Redacted.Redacted<Dict>;
  readonly snapshots: ReadonlyArray<OpaqueScalar<S>>;
  readonly matrix: ReadonlyArray<ReadonlyArray<OpaqueScalar<S>>>;
  readonly secret: Redacted.Redacted<string>;
}>;
// @ts-expect-error OpaqueScalar field does not expose object sub-fields
type _NoOpaqueSubfield = (typeof resQ.settings)["entries"];
// @ts-expect-error OpaqueScalar string map does not allow key selection
type _NoOpaqueIndex = (typeof resQ.annotations)["alpha"];
// @ts-expect-error Redacted map does not allow key selection
type _NoSensitiveOpaqueIndex = (typeof resQ.credentials)["API_KEY"];
// @ts-expect-error array of OpaqueScalar does not expose object sub-fields
type _NoOpaqueArraySubfield = (typeof resQ.snapshots)["entries"];
const _opaqueChecks = () => {
  const snaps = resQ.snapshots({ first: 5 });
  type _SnapCall = Assert<Equal<typeof snaps, Query<ReadonlyArray<OpaqueScalar<S>>>>>;
  const k = (s: S) => Object.keys(s.entries ?? {});
  planIs<S>()(resQ.settings);
  planIs<S>()(resQ.settings({ detailed: true }));
  planIs<Dict | null>()(resQ.annotations);
  planIs<Redacted.Redacted<Dict>>()(resQ.credentials);
  planIs<ReadonlyArray<S>>()(snaps);
  planIs<ReadonlyArray<ReadonlyArray<S>>>()(resQ.matrix);
  planIs<Array<string>>()(resQ.settings.pipe(mapQuery(k)));
  planIs<Array<Array<string>>>()(resQ.settings.pipe(mapQuery((s) => [k(s)])));
  planIs<Array<number>>()(resQ.snapshots.pipe(mapQuery((xs) => xs.map((s) => k(s).length))));
  planIs<Array<number>>()(
    resQ.matrix.pipe(mapQuery((rs) => rs.flatMap((r) => r.map((s) => k(s).length)))),
  );
  planIs<Array<string>>()(resQ.annotations.pipe(mapQuery((a) => Object.keys(a ?? {}))));
  planIs<{ s: S; sec: Redacted.Redacted<string> }>()(
    resQ.settings.pipe(flatMapQuery((s) => resQ.secret.pipe(mapQuery((sec) => ({ s, sec }))))),
  );
  planIs<{
    readonly s: S;
    readonly a: Dict | null;
    readonly c: Redacted.Redacted<Dict>;
    readonly sn: ReadonlyArray<S>;
    readonly m: ReadonlyArray<ReadonlyArray<S>>;
  }>()(
    resQ.pipe(
      mapQuery((r) => ({
        s: r.settings,
        a: r.annotations,
        c: r.credentials,
        sn: r.snapshots,
        m: r.matrix,
      })),
    ),
  );
};

// Scalar lists (non-null, nullable, nested, enum, unknown, any, Redacted) + callable args.
declare const sl: {
  readonly str: Query<ReadonlyArray<string>, NotFound>;
  readonly nil: Query<ReadonlyArray<string> | null>;
  readonly nest: Query<ReadonlyArray<ReadonlyArray<string | null> | null> | null>;
  readonly en: Query<ReadonlyArray<"READ" | "WRITE">>;
  readonly unk: Query<ReadonlyArray<unknown>>;
  readonly any: Query<ReadonlyArray<any>>;
  readonly red: Query<ReadonlyArray<Redacted.Redacted<string>>>;
};
// @ts-expect-error primitive scalar list does not expose item properties
type _NoScalarListProp = (typeof sl.str)["toUpperCase"];
// @ts-expect-error nullable scalar list does not expose item properties
type _NoNullableScalarListProp = (typeof sl.nil)["toUpperCase"];
const _scalarListChecks = () => {
  const c1 = sl.str({ limit: 10 });
  const c2 = sl.nil({ limit: 10 });
  type _Calls = AssertAll<
    [
      Equal<typeof c1, Query<ReadonlyArray<string>, NotFound>>,
      Equal<typeof c2, Query<ReadonlyArray<string> | null>>,
    ]
  >;
  planIs<ReadonlyArray<string>>()(c1);
  planIs<Array<string>>()(sl.str.pipe(mapQuery((xs) => xs.map((s) => s.toUpperCase()))));
  planIs<number>()(sl.nil.pipe(mapQuery((xs) => (xs ?? []).length)));
  planIs<Array<string>>()(
    sl.nest.pipe(mapQuery((rs) => (rs ?? []).flatMap((r) => (r ?? []).filter((x) => x !== null)))),
  );
  planIs<boolean>()(sl.en.pipe(mapQuery((xs) => xs.includes("WRITE"))));
  planIs<number>()(sl.unk.pipe(mapQuery((xs) => xs.length)));
  planIs<number>()(sl.any.pipe(mapQuery((xs) => xs.length)));
  planIs<number>()(sl.red.pipe(mapQuery((xs) => xs.length)));
};

// Merged envQuery/envListQuery: single/list/double map, filter, pages/items, OpaqueScalar, ofQuery, union.
type EnvItem = { readonly id: string; readonly name: string; readonly config: OpaqueScalar<S> };
type EnvOut = { readonly id: string; readonly name: string; readonly config: S };
declare const envQ: Query<EnvItem | null, NotFound>;
declare const envListQ: Query<ReadonlyArray<EnvItem>, NotFound>;
// @ts-expect-error mapped single object stays opaque inside Query
type _NoMappedObjectSubfield = (typeof deployment)["id"];
const _mappedChainedChecks = () => {
  const mutArr = service.stars.pipe(mapQuery((stars) => [{ stars }]));
  // @ts-expect-error mapped array of objects stays opaque inside Query
  type _NoMutSubfield = (typeof mutArr)["stars"];
  const envCfg = envQ.pipe(mapQuery((e) => e.config));
  // @ts-expect-error projected OpaqueScalar from single object stays opaque
  type _NoSingleOpaqueSubfield = (typeof envCfg)["entries"];
  const projected = envListQ.pipe(mapQuery((e) => ({ id: e.id, name: e.name, config: e.config })));
  // @ts-expect-error projected object list stays opaque
  type _NoProjSubfield = (typeof projected)["id"];
  const dbl = projected.pipe(mapQuery((xs) => xs.filter((i) => i.id !== "e2")));
  // @ts-expect-error double-mapped object array stays opaque
  type _NoDoubleSubfield = (typeof dbl)["id"];
  const filtDbl = dbl.pipe(filterQuery((i) => i.pipe(mapQuery((x) => x.name.length > 0))));
  const cfgs = envListQ.pipe(mapQuery((e) => e.config));
  // @ts-expect-error projected OpaqueScalar list stays opaque
  type _NoProjOpaqueSubfield = (typeof cfgs)["entries"];

  planIs<string>()(deployment.pipe(mapQuery((d) => d?.status ?? "NONE")));
  planIs<{ n: string; d: { readonly id: string; readonly status: string } | null }>()(
    deployment.pipe(flatMapQuery((d) => service.name.pipe(mapQuery((n) => ({ n, d }))))),
  );
  planIs<Array<{ stars: number }>>()(mutArr);
  planIs<ReadonlyArray<{ stars: number }>>()(
    mutArr.pipe(filterQuery((i) => i.pipe(mapQuery((v) => v.stars > 0)))),
  );
  planIs<S | null>()(envCfg);
  planIs<Array<string>>()(envCfg.pipe(mapQuery((c) => Object.keys(c?.entries ?? {}))));
  planIs<ReadonlyArray<EnvOut>>()(filtDbl);
  planIs<Array<number>>()(
    cfgs.pipe(mapQuery((cs) => cs.map((c) => Object.keys(c.entries ?? {}).length))),
  );
  planIs<ReadonlyArray<S>>()(
    cfgs.pipe(filterQuery((c) => c.pipe(mapQuery((x) => x.entries !== undefined)))),
  );
  planIs<ReadonlyArray<string>>()(
    ofQuery(["a", "b"]).pipe(filterQuery((s) => s.pipe(mapQuery((v) => v === "a")))),
  );
  planIs<{ id: string } | S>()(
    service.stars.pipe(
      mapQuery((n) => (n > 0 ? { id: "a" } : (null as unknown as OpaqueScalar<S>))),
    ),
  );
  streamIs<ReadonlyArray<EnvOut>>()(pagesQuery(dbl));
  streamIs<EnvOut>()(itemsQuery(dbl));
  streamIs<EnvOut>()(itemsQuery(filtDbl));
  streamIs<ReadonlyArray<S>>()(pagesQuery(cfgs));
  streamIs<S>()(itemsQuery(cfgs));
};

// UnwrapOpaqueScalar / OpaqueMapped edge cases + non-callable unknown/never queries.
type Obj = { readonly a: number };
type _EdgeCases = AssertAll<
  [
    StrictEqual<UnwrapOpaqueScalar<any>, any>,
    StrictEqual<UnwrapOpaqueScalar<unknown>, unknown>,
    StrictEqual<UnwrapOpaqueScalar<never>, never>,
    StrictEqual<UnwrapOpaqueScalar<OpaqueScalar<S> | null | undefined>, S | null | undefined>,
    StrictEqual<UnwrapOpaqueScalar<Redacted.Redacted<Dict>>, Redacted.Redacted<Dict>>,
    StrictEqual<UnwrapOpaqueScalar<Array<OpaqueScalar<S>>>, Array<S>>,
    StrictEqual<UnwrapOpaqueScalar<Array<string>>, Array<string>>,
    StrictEqual<UnwrapOpaqueScalar<readonly [OpaqueScalar<S>, string]>, readonly [S, string]>,
    StrictEqual<UnwrapOpaqueScalar<[OpaqueScalar<S>, number]>, [S, number]>,
    StrictEqual<OpaqueMapped<any>, any>,
    StrictEqual<OpaqueMapped<unknown>, unknown>,
    StrictEqual<OpaqueMapped<never>, never>,
    StrictEqual<OpaqueMapped<Obj | null | undefined>, OpaqueScalar<Obj> | null | undefined>,
    StrictEqual<OpaqueMapped<Array<Obj>>, Array<OpaqueScalar<Obj>>>,
    StrictEqual<OpaqueMapped<ReadonlyArray<Obj>>, ReadonlyArray<OpaqueScalar<Obj>>>,
    StrictEqual<OpaqueMapped<Array<Array<Obj>>>, Array<Array<OpaqueScalar<Obj>>>>,
    StrictEqual<OpaqueMapped<[Obj, string]>, [OpaqueScalar<Obj>, string]>,
    StrictEqual<OpaqueMapped<readonly [Obj, number]>, readonly [OpaqueScalar<Obj>, number]>,
    StrictEqual<OpaqueMapped<Obj | OpaqueScalar<S>>, OpaqueScalar<Obj> | OpaqueScalar<S>>,
  ]
>;
declare const edgeQ: {
  readonly env: Query<EnvItem, NotFound>;
  readonly optS: Query<OpaqueScalar<S> | null>;
  readonly unk: Query<unknown>;
  readonly nev: Query<never>;
  readonly any: Query<any>;
  readonly nil: Query<null>;
};
declare const effectSucceed: typeof Effect.succeed;
declare const effectMap: typeof Effect.map;
declare const fnIdentity: typeof Function.identity;
declare const handleProjected: (env: { readonly id: string }) => Effect.Effect<string, RateLimited>;
declare const mapOptS: (settings: S | null) => string;
const _callbackChecks = () => {
  // @ts-expect-error Query<unknown> is not callable
  edgeQ.unk({});
  // @ts-expect-error Query<never> is not callable
  edgeQ.nev({});
  const fmNamed = edgeQ.env.pipe(
    mapQuery((e) => ({ id: e.id })),
    flatMapQuery(handleProjected),
  );
  const fmPiped = edgeQ.env.pipe(flatMapQuery(effectSucceed));
  const fmDirect = flatMapQuery(edgeQ.env, effectSucceed);
  const mapPiped = edgeQ.optS.pipe(mapQuery(fnIdentity));
  const mapDirect = mapQuery(edgeQ.optS, fnIdentity);
  const fmEnvId = effectMap(queryFn(() => fmPiped)(), (e) => e.id);
  const runPiped = queryFn(() => mapPiped);
  const runDirect = queryFn(() => mapDirect);
  type _FnChecks = AssertAll<
    [
      Equal<PlanError<typeof fmNamed>, NotFound | RateLimited>,
      StrictEqual<Effect.Success<typeof fmEnvId>, string>,
      StrictEqual<Effect.Success<ReturnType<typeof runPiped>>, S | null>,
      StrictEqual<Effect.Success<ReturnType<typeof runDirect>>, S | null>,
    ]
  >;
  planExact<string>()(fmNamed);
  planExact<string>()(edgeQ.optS.pipe(mapQuery(mapOptS)));
  planExact<EnvItem>()(fmPiped);
  planExact<EnvItem>()(fmDirect);
  planExact<S>()(resQ.settings.pipe(flatMapQuery(ofQuery)));
  planExact<S | null>()(mapPiped);
  planExact<S | null>()(mapDirect);
  planExact<never>()(edgeQ.nev.pipe(mapQuery(fnIdentity)));
  planExact<any>()(edgeQ.any.pipe(mapQuery(fnIdentity)));
  planExact<unknown>()(edgeQ.unk.pipe(mapQuery(fnIdentity)));
  planExact<null>()(edgeQ.nil.pipe(mapQuery(fnIdentity)));
  planExact<never>()(edgeQ.nev.pipe(flatMapQuery(effectSucceed)));
  planExact<any>()(edgeQ.any.pipe(flatMapQuery(effectSucceed)));
  planExact<unknown>()(edgeQ.unk.pipe(flatMapQuery(effectSucceed)));
  planExact<null>()(edgeQ.nil.pipe(flatMapQuery(effectSucceed)));
};

// Exported generic TS5088/TS7056 declaration-emit guards (MapInput/MapOutput,
// OpaqueMapped, UnwrapOpaqueScalar on ReadonlyArray/Array, and generic callbacks).
const wrapMap = <V, E>(src: Query<V, E>) => src.pipe(mapQuery((v) => ({ v })));
const projectEnvs = <M>(
  src: Query<ReadonlyArray<EnvItem> | null, NotFound>,
  sel: (e: Query<EnvItem>) => M,
) => itemsQuery(src.pipe(mapQuery(sel)));
const unwrapReadonlyList = <T>(src: Query<ReadonlyArray<ReadonlyArray<T>>>) => ({
  fm: src.pipe(flatMapQuery((v) => ofQuery(v))),
  pages: pagesQuery(src),
  items: itemsQuery(src),
});
const unwrapMutableList = <T>(src: Query<ReadonlyArray<Array<T>>>, arr: Query<Array<T>>) => ({
  fm: arr.pipe(flatMapQuery((v) => ofQuery(v))),
  pages: pagesQuery(src),
  items: itemsQuery(src),
});
const genericCallbacks = <T>(src: Query<T>) => ({
  fm: src.pipe(flatMapQuery(effectSucceed)),
  map: src.pipe(mapQuery(fnIdentity)),
});
export type _WrapMap = typeof wrapMap;
export type _ProjectEnvs = typeof projectEnvs;
export type _UnwrapReadonlyList = typeof unwrapReadonlyList;
export type _UnwrapMutableList = typeof unwrapMutableList;
export type _GenericCallbacks = typeof genericCallbacks;
type _Keep = [
  typeof _opaqueChecks,
  typeof _scalarListChecks,
  typeof _mappedChainedChecks,
  typeof _callbackChecks,
];
