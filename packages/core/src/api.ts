import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import type * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Option from "effect/Option";
import { pipeArguments } from "effect/Pipeable";
import * as Ref from "effect/Ref";
import * as References from "effect/References";
import * as S from "effect/Schema";
import type * as AST from "effect/SchemaAST";
import * as Stream from "effect/Stream";
import { SingleShotGen } from "effect/Utils";
import { getAnn, getProps, rawResponseRootSymbol } from "./annotations.ts";
import { isThrottling } from "./category.ts";
import * as Pagination from "./pagination.ts";
import type { Operation, Protocol } from "./protocol.ts";
import { withResponseStatus } from "./response-status.ts";
import { takeLastRequest } from "./retry-state.ts";
import {
  type Backoff,
  BOUNDED_HINT_MAX_EXTRA_MS,
  defaultOptions,
  type Options as RetryOptions,
  type Policy as RetryPolicy,
  type RetryOverride,
  defaultWith,
  resolveServerRetryHintCapMs,
} from "./retry.ts";
import { SdkError } from "./sdk-error.ts";
import * as Send from "./send.ts";
import * as Telemetry from "./telemetry.ts";
import { httpSymbol, idempotencyTokenSymbol, type HttpTrait } from "./trait.ts";

//#region Protocol

/**
 * The view of an operation's config that protocols receive on every
 * encode/decode call. The object is the same memoized config instance for
 * every call to a given operation, so protocols can key per-operation
 * preprocessing (handler construction, error maps) off its identity in a
 * WeakMap.
 */
export interface ProtocolOperationConfig {
  readonly input?: S.Top;
  readonly output?: S.Top;
  readonly errors?: ReadonlyArray<ApiErrorClass>;
  /**
   * The wire operation name (e.g. the Smithy operation shape name). RPC-style
   * protocols address operations by name (AWS JSON's `X-Amz-Target`, AWS
   * Query's `Action=`) and unwrap responses by it; REST protocols ignore it.
   */
  readonly operationName?: string;
  /**
   * The smithy `smithy.api#endpoint` hostPrefix (e.g. `sync-` for Step
   * Functions' StartSyncExecution). Protocols prepend it to the resolved
   * endpoint host, substituting `{memberName}` labels from the input.
   */
  readonly endpointHostPrefix?: string;
  readonly pagination?: Pagination.PaginatedTrait;
  /**
   * How a server-streaming operation's body is framed, for protocols that
   * read it per operation (core/protocol-rest takes a `StreamFraming`, e.g.
   * `ndjson` from core/ndjson). Set only on the operations that stream, so
   * programs that call none never bundle the framing.
   */
  readonly framing?: unknown;
  /**
   * One frame of `.stream()`, for an operation whose plain call has its own
   * output and streams only when its input asks (see
   * {@link OperationConfig.streamInput}). Protocols decode each frame
   * against it instead of an element of the output's `items`.
   */
  readonly items?: S.Top;
}

/**
 * One operation as a protocol's {@link Protocol.call} sees it. Built once per
 * operation on its first call; the same object is passed on every call.
 */
export interface PreparedOperation {
  readonly config: ProtocolOperationConfig;
  readonly inputAst: AST.AST;
  readonly outputAst: AST.AST;
  readonly errors: ReadonlyArray<ApiErrorClass>;
  /** Per-operation slot owned by the operation's protocol (compiled codecs). */
  compiled?: unknown;
}

//#endregion

//#region Make

/**
 * Run `f` on the value of `effect` -- directly when `effect` is already a
 * successful `Exit` (e.g. a `Credentials` service holding
 * `Effect.succeed(config)`), so a resolved value costs no fiber step.
 */
export const withValue = <A, E, R, B, E2, R2>(
  effect: Effect.Effect<A, E, R>,
  f: (a: A) => Effect.Effect<B, E2, R2>,
): Effect.Effect<B, E | E2, R | R2> =>
  Exit.isExit(effect)
    ? Exit.isSuccess(effect)
      ? f(effect.value as A)
      : // A failed Exit never produces its value.
        (effect as Exit.Exit<never, E>)
    : Effect.flatMap(effect, f);

export type ApiErrorClass = {
  new (...args: any[]): {
    readonly _tag: string;
    readonly message: string;
  };
};

/**
 * The shape of a generated SDK operation -- usable two ways (mirrors the
 * distilled repo's OperationMethod):
 *
 * 1. Direct call: `yield* operation(input)` -- an Effect with requirements.
 * 2. Yield first: `const fn = yield* operation` -- captures the current
 *    context and returns a requirement-free call function.
 *
 * Generated service files annotate every exported operation with this type
 * explicitly (against their hand-emitted interfaces), so the compiler never
 * has to infer it back out of the schema generics.
 */
export type OperationMethod<I, O, E, R> = Effect.Effect<
  (input: I) => Effect.Effect<O, E, never>,
  never,
  R
> &
  ((input: I) => Effect.Effect<O, E, R>) &
  OperationSchemas<I, O>;

/**
 * An operation's request and response schemas, built on first access.
 * Generated modules export operations, errors and types; the schemas
 * themselves are module-private, so this is how to reach them as values.
 */
export interface OperationSchemas<I, O> {
  readonly input: S.Schema<I>;
  readonly output: S.Schema<O>;
}

// NOTE: request/response ASTs are handed to the protocol RAW (Suspend nodes
// included). Pre-resolving Suspends here would drop annotations that sit on
// intermediate nodes -- e.g. a bare-payload response whose payload type is
// itself a suspended schema carries its EnvelopePayloadRoot marker on the
// inner Suspend, and unwrapping it silently degrades decode to the struct
// path. The protocol helpers (core/protocol-http getAnn/getProps) descend
// Suspends themselves, and `Suspend.thunk` memoizes, so raw ASTs cost
// nothing extra.

/**
 * The operation's protocol, kept on `prepared` from its first call on (the
 * warm path reads it there).
 */
const protocolOf = (prepared: Prepared): Effect.Effect<Protocol<any, any>> =>
  Effect.succeed((prepared.service = prepared.cfg.protocol));

export interface OperationConfig<
  I extends S.Top,
  O extends S.Top,
  PE,
  PR,
  E extends readonly ApiErrorClass[] = readonly ApiErrorClass[],
  SE extends readonly ApiErrorClass[] = readonly ApiErrorClass[],
> {
  input?: I;
  output?: O;
  /** The errors declared on the operation: only this operation returns them. */
  errors?: E;
  /**
   * The errors declared on the operation's service: the same list on every
   * operation of the service. The protocol matches a failed response
   * against the operation's classes, then these.
   */
  serviceErrors?: SE;
  /**
   * What encodes and decodes this operation's wire format: a protocol
   * (core/protocol), an object whose type states the errors the protocol
   * declares (`PE`) and what its methods read (`PR`), so the operation's
   * type gets them from the protocol. It resolves call-dependent services
   * (credentials etc.) inside encode/decode, on the calling fiber.
   */
  protocol: Protocol<PE, PR>;
  /**
   * SDK-specific retry service tag (see `core/retry`). When provided and the
   * caller's context carries a policy under this tag, every call is retried
   * per that policy (e.g. `Layer.succeed(Cloudflare.Retry.Retry, factory)`).
   */
  retry?: Context.Key<any, RetryPolicy>;
  /**
   * The operation's `distilled.retry#policy` trait (the service's, with the
   * operation's on top): numbers that replace the default policy's when the
   * caller's context carries no policy. A caller's policy ignores it.
   */
  retryPolicy?: RetryOverride;
  /**
   * The wire operation name for RPC-style protocols (see
   * {@link ProtocolOperationConfig.operationName}).
   */
  operationName?: string;
  /**
   * Host prefix from the smithy endpoint trait (see
   * {@link ProtocolOperationConfig.endpointHostPrefix}).
   */
  endpointHostPrefix?: string;
  /** The service's `com.distilled.telemetry#service` trait (a module const). */
  telemetry?: Telemetry.ServiceTelemetry;
  /**
   * The operation's `com.distilled.telemetry#operation` trait, with its
   * input rules; only what differs from the service's rules when it names
   * its `op` (a string is just the op).
   */
  span?: Telemetry.SpanConfig | string;
  /** The body framing of a server-streaming operation (see {@link ProtocolOperationConfig.framing}). */
  framing?: unknown;
  /** One frame of `.stream()` (see {@link ProtocolOperationConfig.items}). */
  items?: S.Top;
  /**
   * Input members `.stream()` sets over the caller's, for an operation that
   * streams only when its input asks (Boat's `executeSandboxCommand` with
   * `stream: true`). The plain call never sends them.
   */
  streamInput?: Readonly<Record<string, unknown>>;
}

/**
 * Wrap one operation call with the caller-provided retry policy, if the
 * operation declares a retry tag and the context carries a policy for it.
 */
/**
 * Delay before retry `attempt` (0-based) under `b`, in milliseconds, or
 * `undefined` when the server asked for a wait over the hint cap.
 * `boundedHintMs` is the response's `x-amz-retry-after` /
 * `x-distilled-retry-after`.
 */
const backoffDelay = (
  b: Backoff,
  attempt: number,
  error: unknown,
  boundedHintMs: number | undefined,
  hintOf: RetryHint,
): Effect.Effect<number | undefined> => {
  const throttling = isThrottling(error);
  let t: number;
  if (b.fullJitter) {
    const base = throttling && b.throttlingBaseMs !== undefined ? b.throttlingBaseMs : b.baseMs;
    t = Math.random() * Math.min(base * b.factor ** attempt, b.capMs);
  } else {
    const base = Math.min(b.baseMs * b.factor ** attempt, b.capMs);
    const floored =
      b.minThrottleMs !== undefined && base < b.minThrottleMs && throttling
        ? b.minThrottleMs
        : base;
    t = floored + Math.random() * (b.jitterMs ?? 0);
  }
  if (!b.serverHint) return Effect.succeed(t);
  if (boundedHintMs !== undefined) {
    return Effect.succeed(Math.min(Math.max(boundedHintMs, t), t + BOUNDED_HINT_MAX_EXTRA_MS));
  }
  const hint = hintOf(error);
  if (hint === undefined) return Effect.succeed(t);
  const hintMs = Duration.toMillis(hint);
  return Effect.map(resolveServerRetryHintCapMs(), (capMs) =>
    hintMs > capMs ? undefined : Math.max(t, hintMs),
  );
};

const NO_BACKOFF: Backoff = { baseMs: 0, factor: 1, capMs: 0 };

export type RetryHint = (error: unknown) => Duration.Duration | undefined;

const retryAfterField: RetryHint = (error) => {
  const hint = (error as { retryAfter?: unknown } | null)?.retryAfter;
  return Duration.isDuration(hint) ? hint : undefined;
};

/**
 * The sleep before retry `attempt` (1-based). The retry is
 * recorded on the operation span; debug mode also makes the sleep a span.
 */
const backoffSleep = (
  delay: Duration.Input,
  attempt: number,
  error: unknown,
): Effect.Effect<void> =>
  Effect.withFiber((fiber) => {
    const context = fiber.context as Context.Context<any>;
    const delayMs = typeof delay === "number" ? delay : 0;
    Telemetry.retried(context, attempt, error, delayMs);
    return Telemetry.phase(context, "distilled.retry.backoff", Effect.sleep(delay), {
      "distilled.retry.attempt": attempt,
      "distilled.retry.delay_ms": Math.round(delayMs),
      "distilled.retry.reason": (error as { _tag?: string } | null)?._tag,
    });
  });

/**
 * Wrap one operation call with the caller-provided retry policy, if the
 * operation declares a retry tag. The call runs once with no retry
 * machinery; the policy is read only after a failure. Built-in policies are
 * {@link Backoff} data run by a small loop; a caller-supplied `schedule`
 * runs under `Effect.retry`, with the first failure replayed as attempt one
 * so delays and counts match running the whole call under it.
 *
 * With `TelemetryDebug.layer`, every try runs as `Attempt` span n.
 */
const applyRetry = (
  base: Effect.Effect<any, any, any>,
  cfg: OperationConfig<any, any, any, any, any>,
  debug: Telemetry.DebugHooks | undefined,
): Effect.Effect<any, any, any> =>
  cfg.retry === undefined
    ? debug === undefined
      ? base
      : debug.attempt(base, 1)
    : withRetry(base, cfg.retry, debug, cfg.retryPolicy);

/**
 * Run `base` under the policy that `retryKey` holds in the context, or the
 * default policy (with `override`'s numbers) when the context holds none.
 */
export const withRetry = <A, E, R>(
  base: Effect.Effect<A, E, R>,
  retryKey: Context.Key<any, RetryPolicy> | undefined,
  debug: Telemetry.DebugHooks | undefined,
  override?: RetryOverride,
  hintOf: RetryHint = retryAfterField,
): Effect.Effect<A, E, R> => {
  const first = debug === undefined ? base : debug.attempt(base, 1);
  const fallback = override === undefined ? defaultOptions : defaultWith(override);
  return Effect.catch(first, (error) =>
    Effect.flatMap(
      retryKey === undefined ? Effect.succeedNone : Effect.serviceOption(retryKey),
      (opt) => {
        if (Option.isNone(opt)) return retryWith(base, fallback, error, debug, hintOf);
        const policy = opt.value;
        if (typeof policy !== "function") return retryWith(base, policy, error, debug, hintOf);
        return Effect.flatMap(Ref.make<unknown>(error), (lastError) =>
          retryWith(
            Effect.tapError(base, (e) => Ref.set(lastError, e)),
            policy(lastError),
            error,
            debug,
            hintOf,
          ),
        );
      },
    ),
  ) as Effect.Effect<A, E, R>;
};

const retryWith = (
  base: Effect.Effect<any, any, any>,
  opts: RetryOptions,
  error: unknown,
  debug: Telemetry.DebugHooks | undefined,
  hintOf: RetryHint,
): Effect.Effect<any, any, any> => {
  const keepGoing = opts.while;
  if (!keepGoing || !keepGoing(error)) return Effect.fail(error);
  // Attempt n (2, 3, ...) of the call.
  const again = (n: number) => (debug === undefined ? base : debug.attempt(base, n));
  if (opts.schedule) {
    // Drive the caller's schedule through its own `step`, as Effect.retry
    // does, without importing the Schedule module into every bundle: the
    // first failure is the schedule's first input; a step that fails means
    // the schedule is done.
    const schedule = opts.schedule as unknown as {
      readonly step: Effect.Effect<
        (now: number, input: unknown) => Effect.Effect<readonly [unknown, Duration.Input], unknown>
      >;
    };
    return Effect.flatMap(schedule.step, (next) => {
      let attempt = 0;
      // A request whose body could be read only once is never sent again.
      const loop = (e: unknown): Effect.Effect<any, any, any> =>
        !keepGoing(e) || takeLastRequest().oneShot
          ? Effect.fail(e)
          : Effect.clockWith((clock) =>
              Effect.matchEffect(next(clock.currentTimeMillisUnsafe(), e), {
                onFailure: () => Effect.fail(e),
                onSuccess: ([, delay]) =>
                  Effect.flatMap(backoffSleep(delay, ++attempt, e), () =>
                    Effect.catch(again(attempt + 1), loop),
                  ),
              }),
            );
      return loop(error);
    });
  }
  const b = opts.backoff ?? NO_BACKOFF;
  const budget = b.budget;
  const step = (e: unknown, n: number): Effect.Effect<any, any, any> => {
    if (!keepGoing(e) || (b.maxRetries !== undefined && n >= b.maxRetries)) {
      return Effect.fail(e);
    }
    // Read now, on the fiber that sent the request that failed.
    const last = takeLastRequest();
    // Its body could be read only once: a retry would send it empty.
    if (last.oneShot) return Effect.fail(e);
    return Effect.flatMap(backoffDelay(b, n, e, last.hintMs, hintOf), (ms) => {
      if (ms === undefined) return Effect.fail(e);
      // No host: the request went out without `send` (`./send.ts`), so no
      // success would ever refill a bucket. Such calls are not budgeted.
      const budgeted = budget !== undefined && last.host !== "";
      const cost = budgeted ? budget.withdraw(last.host, isThrottling(e)) : undefined;
      if (budgeted && cost === undefined) {
        return b.longPoll ? Effect.flatMap(Effect.sleep(ms), () => Effect.fail(e)) : Effect.fail(e);
      }
      const next =
        cost === undefined
          ? again(n + 2)
          : Effect.map(again(n + 2), (value) => {
              budget!.refund(last.host, cost);
              return value;
            });
      return Effect.flatMap(backoffSleep(ms, n + 1, e), () =>
        Effect.catch(next, (failed) => step(failed, n + 1)),
      );
    });
  };
  return step(error, 0);
};

/**
 * Per-operation state. Kept to one small object per exported operation:
 * importing a service module creates every operation in it, so anything
 * allocated here is paid hundreds of times per import (EC2 has 807
 * operations) whether or not the operation is ever called.
 */
interface OperationState {
  readonly configFn: () => OperationConfig<any, any, any, any, any>;
  prepared?: Prepared;
  /** Paginated operations only. */
  readonly strategy?: Pagination.PaginationStrategy;
}

interface Prepared extends Operation {
  readonly cfg: OperationConfig<any, any, any, any, any>;
  /** The operation's protocol, from its first call on (see {@link protocolOf}). */
  service?: Protocol<any, any>;
  /** The operation span's facts, from the telemetry traits. */
  readonly info: Telemetry.OperationInfo;
  /** Input members marked `T.IdempotencyToken()`, with their format; read on the first call. */
  idempotencyTokens?: ReadonlyArray<readonly [name: string, format: unknown]>;
}

/** A UUIDv7 (RFC 9562): 48-bit Unix milliseconds, then version, variant and random bits. */
const uuidv7 = (): string => {
  const b = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const ms = Date.now();
  const high = Math.floor(ms / 2 ** 32);
  const low = ms % 2 ** 32;
  b[0] = high >>> 8;
  b[1] = high & 0xff;
  b[2] = low >>> 24;
  b[3] = (low >>> 16) & 0xff;
  b[4] = (low >>> 8) & 0xff;
  b[5] = low & 0xff;
  b[6] = (b[6]! & 0x0f) | 0x70;
  b[8] = (b[8]! & 0x3f) | 0x80;
  // Not core `crypto`'s `hex`: `crypto` bundles with the AWS group, and this
  // module is in `base`, which every SDK loads.
  let hex = "";
  for (const x of b) hex += x.toString(16).padStart(2, "0");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

/**
 * `input` with each missing idempotency token set to a new UUID. Called once
 * per call, outside the retry, so every attempt sends the same token; the
 * caller's own value and object are left as they are.
 */
const withIdempotencyTokens = (p: Prepared, input: unknown): unknown => {
  const tokens = (p.idempotencyTokens ??= getProps(p.inputAst).flatMap((prop) => {
    const format = getAnn(prop.type, idempotencyTokenSymbol);
    return typeof prop.name === "string" && format !== undefined
      ? [[prop.name, format] as const]
      : [];
  }));
  if (tokens.length === 0 || input === null || typeof input !== "object") return input;
  let filled: Record<string, unknown> | undefined;
  for (const [name, format] of tokens) {
    if ((input as Record<string, unknown>)[name] === undefined) {
      filled ??= { ...(input as Record<string, unknown>) };
      // `globalThis.crypto`, not `node:crypto`, so this runs in browsers too.
      filled[name] = format === "uuidv7" ? uuidv7() : globalThis.crypto.randomUUID();
    }
  }
  return filled ?? input;
};

const stateKey = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/api/OperationState");

// Lazily resolve the operation config + schema ASTs on first call, not at
// module-load time. Generated SDKs wrap each request/response schema in
// `Schema.suspend(() => ...)`; forcing them here (rather than when the
// `export const` is evaluated) keeps importing a service module cheap and
// only pays the schema-construction cost for operations that are actually
// called. Memoized so subsequent calls are free.
const prepare = (state: OperationState): Prepared => {
  if (state.prepared) return state.prepared;
  const cfg = state.configFn();
  const inputAst: AST.AST = cfg.input!.ast;
  return (state.prepared = {
    cfg,
    config: cfg,
    inputAst,
    info: Telemetry.operationInfo(cfg.telemetry, cfg.span, cfg.operationName, inputAst),
    outputAst: cfg.output!.ast,
    // What the protocol matches a failed response against: the operation's
    // declared classes, then its service's. The protocol receives them as
    // `DeclaredErrorClass` (core/protocol).
    errors:
      cfg.serviceErrors === undefined
        ? (cfg.errors ?? [])
        : [...(cfg.errors ?? []), ...cfg.serviceErrors],
    compiled: undefined,
    service: undefined,
  });
};

/**
 * {@link prepare} for the call paths: a config that can't be built (a
 * generated config that throws, a lazy service whose module doesn't match
 * its stub) fails the call with {@link SdkError} instead of crashing it.
 */
const prepareOr = (state: OperationState): Prepared | SdkError => {
  if (state.prepared) return state.prepared;
  try {
    return prepare(state);
  } catch (cause) {
    return new SdkError({
      message: `the operation could not be loaded: ${cause instanceof Error ? cause.message : String(cause)}`,
    });
  }
};

const stateOf = (op: unknown): OperationState => (op as Record<symbol, OperationState>)[stateKey]!;

/**
 * The defect boundary: what a failed operation fails with. Nothing thrown
 * while an operation runs crashes the fiber: a `throw` in a plain helper
 * under its protocol's `encode`, `decode`, `call` or `stream`, a
 * `JSON.parse`, a property read on a `null` the spec says is an object. It
 * becomes the failure of an {@link SdkError} that names the operation and
 * what was thrown, and carries the thrown value as its `cause`. Any other
 * cause (a typed failure, an interrupt) fails as it is.
 *
 * With a `callSite`, the failure also gets the operation as a stack frame
 * at the caller's line, so `Cause.pretty` prints
 * `at S3.GetObject (user.ts:12:5)`; no stack-frame context is provided per
 * call.
 *
 * A call that succeeds pays no Effect step of its own for the boundary: the
 * places that run an operation (the call, `.stream()`, `.pages()` and
 * `.items()`, {@link encodeRequest}) come here from the one failure handler
 * around them.
 */
const failed = (
  state: OperationState,
  cause: Cause.Cause<unknown>,
  callSite?: (() => string | undefined) | undefined,
): Effect.Effect<never, unknown> => {
  // Not loaded: nothing of the operation ran.
  const prepared = state.prepared;
  if (prepared === undefined) return Effect.failCause(cause);
  const name = prepared.info.name;
  const die = cause.reasons.find(Cause.isDieReason);
  if (die !== undefined) {
    const error = new SdkError({ message: `${name} threw: ${String(die.defect)}` });
    error.cause = die.defect;
    cause = Cause.fail(error);
  }
  if (callSite === undefined) return Effect.failCause(cause);
  return Effect.withFiber((fiber) =>
    Effect.failCause(
      Cause.annotate(
        cause,
        Context.make(Cause.StackTrace, {
          name,
          stack: callSite,
          parent:
            Context.getOrUndefined(Cause.annotations(cause), Cause.StackTrace) ??
            fiber.getRef(References.CurrentStackFrame),
        }),
        { overwrite: true },
      ),
    ),
  );
};

/**
 * The span facts an operation's calls carry (name, kind, fixed attributes,
 * input rules), as the runtime builds them from its generated config. For
 * tests and tooling.
 */
export const describeOperation = (op: unknown): Telemetry.OperationInfo =>
  prepare(stateOf(op)).info;

/**
 * The HTTP request a call to `op` with `input` would send, built by the
 * operation's protocol (`Protocol.encode`) and not sent: no retry, no span,
 * no response. It fails as the call would before sending (bad input,
 * credentials, endpoint), or with {@link SdkError} when the operation can't
 * be loaded; the operation's type does not tell those failures from a
 * response's, so the error is `unknown`. Presigning builds on it.
 */
export const encodeRequest = <I, O, E, R>(
  op: OperationMethod<I, O, E, R>,
  input: I,
): Effect.Effect<HttpClientRequest.HttpClientRequest, unknown, R> =>
  Effect.suspend(() => {
    const state = stateOf(op) as OperationState | undefined;
    if (state === undefined) return Effect.fail(new SdkError({ message: "not an operation" }));
    const prepared = prepareOr(state);
    if (prepared instanceof SdkError) return Effect.fail(prepared);
    const encode = (service: Protocol<any, any>) =>
      Effect.catchCause(
        Effect.suspend(() =>
          service.encode({
            input: withIdempotencyTokens(prepared, input),
            inputAst: prepared.inputAst,
            config: prepared.cfg,
          }),
        ),
        (cause) => failed(state, cause),
      );
    if (prepared.service !== undefined) return encode(prepared.service);
    return Effect.flatMap(protocolOf(prepared), encode);
  });

const defineState = (op: unknown, state: OperationState): OperationState => {
  Object.defineProperty(op, stateKey, { value: state });
  return state;
};

const runWith = (
  p: Prepared,
  protocol: Protocol<any, any>,
  input: unknown,
): Effect.Effect<any, any, any> => {
  if (protocol.call !== undefined) return protocol.call(p, input);
  const { cfg, inputAst, outputAst, errors } = p;
  return Effect.withFiber((fiber) => {
    const context = fiber.context as Context.Context<any>;
    const client = Context.get(context, HttpClient.HttpClient);
    return Effect.flatMap(protocol.encode({ input, inputAst, config: cfg }), (request) =>
      Effect.flatMap(
        Send.send(
          context,
          client,
          request,
          undefined,
          (getAnn(inputAst, httpSymbol) as HttpTrait | undefined)?.uri,
        ),
        (response) =>
          Effect.mapError(protocol.decode({ response, outputAst, errors, config: cfg }), (error) =>
            withResponseStatus(error, response.status),
          ),
      ),
    );
  });
};

const callUntraced = (
  p: Prepared,
  input: unknown,
  debug: Telemetry.DebugHooks | undefined,
): Effect.Effect<any, any, any> => {
  // Warm path: the operation has its protocol, so the call is whatever the
  // protocol returns, with no wrapper effects around it.
  if (p.service !== undefined) {
    return applyRetry(runWith(p, p.service, withIdempotencyTokens(p, input)), p.cfg, debug);
  }
  return Effect.suspend(() => {
    const callInput = withIdempotencyTokens(p, input);
    // The retry wraps only `runWith`, as on the warm path, so a protocol's
    // `call` runs once per call.
    return Effect.flatMap(
      debug === undefined
        ? protocolOf(p)
        : debug.phase("distilled.setup", protocolOf(p), {
            "distilled.setup.first_call": true,
          }),
      (service) => applyRetry(runWith(p, service, callInput), p.cfg, debug),
    );
  });
};

/**
 * The call in its operation span (recorded only when an
 * exporter is installed), whose stack frame is the caller (captured here,
 * synchronously, while the caller is still on the JS stack).
 *
 * The one `catchCause` around the call is where every failed call ends up
 * ({@link failed}). The whole call runs under it, the part that runs before
 * any Effect of the protocol does included.
 */
const withoutStreamInput = (
  fixed: Readonly<Record<string, unknown>> | undefined,
  input: unknown,
): unknown => {
  if (fixed === undefined || typeof input !== "object" || input === null) return input;
  const sent: Record<string, unknown> = { ...input };
  for (const name of Object.keys(fixed)) delete sent[name];
  return sent;
};

const callOperation = (
  state: OperationState,
  input: unknown,
  entry: Function,
): Effect.Effect<any, any, any> => {
  const callSite = Telemetry.captureCallSite(entry);
  return Effect.catchCause(
    Effect.withFiber((fiber) => {
      const debug = fiber.getRef(Telemetry.Debug);
      const prepared = prepareOr(state);
      if (prepared instanceof SdkError) return Effect.fail(prepared);
      return Telemetry.operationSpan(
        fiber,
        debug,
        prepared.info,
        callSite,
        withoutStreamInput(prepared.cfg.streamInput, input),
        (sent) => callUntraced(prepared, sent, debug),
        debug === undefined ? undefined : { input: prepared.inputAst, output: prepared.outputAst },
      );
    }),
    (cause) => failed(state, cause, callSite),
  );
};

/**
 * `const fn = yield* operation`: a requirement-free call function over the
 * current context. The captured context is a FALLBACK, not a snapshot:
 * entries present on the calling fiber at call time win, so per-call
 * overrides -- e.g. providing `Endpoint` with a discovered data-plane address
 * around one invocation -- take effect instead of being shadowed by the
 * context captured at yield time.
 */
const bindContext = (op: (input: unknown) => Effect.Effect<any, any, any>) =>
  Effect.map(
    Effect.context(),
    (context) => (input: unknown) =>
      // `Context` is contravariant, so `Context<never>` is not assignable
      // to the `Context<any>` updateContext expects -- the widening cast is
      // sound (the merge only ever adds entries).
      Effect.updateContext(op(input), (current): Context.Context<any> =>
        Context.merge(context, current),
      ),
  );

/**
 * Shared by every operation function (its prototype; it inherits from
 * `Function.prototype`, so operations stay ordinary callables). Makes the
 * operation yieldable -- `yield* operation` returns a requirement-free call
 * function, mirroring the distilled repo's OperationMethod -- and carries the
 * debug/introspection surface (`op.input` / `.output` / `.errors` /
 * `.operationName` / `.pagination`) as lazy getters, so importing a service
 * module doesn't force its suspended schemas.
 */
const OperationProto: object = /*@__PURE__*/ Object.setPrototypeOf(
  {
    [Symbol.iterator](this: any) {
      return new SingleShotGen(this.asEffect());
    },
    pipe(this: any) {
      return pipeArguments(this.asEffect(), arguments);
    },
    asEffect(this: any) {
      return bindContext(this);
    },
    get input() {
      return prepare(stateOf(this)).cfg.input;
    },
    get output() {
      return prepare(stateOf(this)).cfg.output;
    },
    get errors() {
      return prepare(stateOf(this)).cfg.errors ?? [];
    },
    get operationName() {
      return prepare(stateOf(this)).cfg.operationName;
    },
    get pagination() {
      return (prepare(stateOf(this)).cfg as PaginatedOperationConfig<any, any, any, any>)
        .pagination;
    },
  },
  Function.prototype,
);

const makeOperation = (
  state: OperationState,
  proto: object,
  run: (state: OperationState, input: unknown, entry: Function) => unknown = callOperation,
): any => {
  const fn = (input: unknown) => run(state, input, fn);
  defineState(fn, state);
  return Object.setPrototypeOf(fn, proto);
};

/**
 * What an operation `make` builds can fail with: its own errors, its
 * service's, its protocol's, the HTTP client's, and {@link SdkError}, which
 * `make` itself fails with when the operation's config can't be loaded or
 * its protocol can't stream.
 */
export type MadeError<
  E extends readonly ApiErrorClass[],
  SE extends readonly ApiErrorClass[],
  PE,
> =
  | InstanceType<E[number]>
  | InstanceType<SE[number]>
  | PE
  | HttpClientError.HttpClientError
  | SdkError;

export function make<
  I extends S.Top,
  O extends S.Top,
  PE,
  PR,
  const E extends readonly ApiErrorClass[] = readonly [],
  const SE extends readonly ApiErrorClass[] = readonly [],
>(
  configFn: () => OperationConfig<I, O, PE, PR, E, SE>,
): OperationMethod<
  S.Schema.Type<I>,
  S.Schema.Type<O>,
  MadeError<E, SE, PE>,
  PR | HttpClient.HttpClient
> {
  return makeOperation({ configFn }, OperationProto);
}

//#endregion

//#region MakePaginated

/**
 * STRUCTURAL fallback for the element type `.items()` yields: the array
 * element of the page response itself, or of its `result` member.
 *
 * It can only see shapes it was taught, so any other envelope
 * (`{ branches: [...] }`, `{ data: [...] }`, ...) lands on `unknown` -- which is
 * why generators pass the item type EXPLICITLY as
 * {@link PaginatedOperationMethod}'s `Item` argument, resolved from the
 * pagination trait's `items` path against the response shape. This default
 * only applies to hand-written operations.
 */
export type PaginatedItem<A> =
  A extends ReadonlyArray<infer Item>
    ? Item
    : A extends { result: ReadonlyArray<infer Item> }
      ? Item
      : A extends { result?: ReadonlyArray<infer Item> | null | undefined }
        ? Item
        : unknown;

/**
 * The callable half of a paginated operation: the operation call itself, plus
 * `.pages(input)` streaming every page response and `.items(input)` streaming
 * the individual items across pages.
 *
 * Used twice in {@link PaginatedOperationMethod} -- once with the operation's
 * requirements (`R`) for the direct-call style, once with `R = never` for the
 * value `yield* operation` hands back, which has the caller's context baked in.
 */
export interface PaginatedCall<I, O, E, R, Item> {
  (input: I): Effect.Effect<O, E, R>;
  readonly pages: (input: I) => Stream.Stream<O, E, R>;
  readonly items: (input: I) => Stream.Stream<Item, E, R>;
}

/**
 * A paginated operation: usable both ways an {@link OperationMethod} is, with
 * `.pages` / `.items` on BOTH -- the operation object for
 * `yield* op.items(input)`, and the requirement-free call function for
 * `const op = yield* operation; yield* op.items(input)` (distilled #145).
 */
export type PaginatedOperationMethod<I, O, E, R, Item = PaginatedItem<O>> = Effect.Effect<
  PaginatedCall<I, O, E, never, Item>,
  never,
  R
> &
  PaginatedCall<I, O, E, R, Item> &
  OperationSchemas<I, O>;

export interface PaginatedOperationConfig<
  I extends S.Top,
  O extends S.Top,
  PE,
  PR,
  E extends readonly ApiErrorClass[] = readonly ApiErrorClass[],
  SE extends readonly ApiErrorClass[] = readonly ApiErrorClass[],
> extends OperationConfig<I, O, PE, PR, E, SE> {
  /** How to advance between pages (mirrors the `smithy.api#paginated` trait). */
  pagination: Pagination.PaginatedTrait;
}

/** `.pages` / `.items` over any call function (the operation itself or a context-bound one). */
const streamsOf = (state: OperationState, call: (input: any) => Effect.Effect<any, any, any>) => {
  // The defect boundary of a stream of pages (see `failed`): each page is a
  // call with its own, and this one is for the code that runs between two
  // pages (the strategy that reads the next token, the items of a page).
  // Each pull runs under the handler: `Stream.catchCause` would do the same
  // and adds about 300 bytes to every bundle with a paginated operation.
  const guarded = (make: () => Stream.Stream<any, any, any>): Stream.Stream<any, any, any> =>
    Stream.transformPull(Stream.suspend(make), (pull) =>
      Effect.succeed(Effect.catchCause(pull, (cause) => failed(state, cause))),
    );
  const pagesOf = (prepared: Prepared, input: Record<string, unknown>) => {
    const cfg = prepared.cfg as PaginatedOperationConfig<any, any, any, any> & {
      strategy?: Pagination.PaginationStrategy;
    };
    // Data operations carry their strategy in the config.
    const paginate = state.strategy ?? cfg.strategy ?? Pagination.paginateWithDefaults;
    return paginate(call, input, cfg.pagination);
  };
  const pages = (input: Record<string, unknown>): Stream.Stream<any, any, any> =>
    guarded(() => {
      const prepared = prepareOr(state);
      return prepared instanceof SdkError ? Stream.fail(prepared) : pagesOf(prepared, input);
    });
  const items = (input: Record<string, unknown>): Stream.Stream<any, any, any> =>
    guarded(() => {
      const prepared = prepareOr(state);
      if (prepared instanceof SdkError) return Stream.fail(prepared);
      const p = (prepared.cfg as PaginatedOperationConfig<any, any, any, any>).pagination;
      if (!p.items) return pagesOf(prepared, input);
      // A bare-array response's schema is its sole member's value
      // (`RawResponseRoot`), so the member `items` names is the page itself.
      return getAnn(prepared.outputAst, rawResponseRootSymbol) !== undefined
        ? Pagination.extractArrayItems(pagesOf(prepared, input))
        : Pagination.extractItems(pagesOf(prepared, input), p.items);
    });
  return { pages, items };
};

/**
 * `.pages` / `.items` are getters that build the stream functions on first
 * access and cache them on the operation, so they cost nothing until used
 * and stay detachable (`const { items } = op` works).
 */
const streamGetter = (name: "pages" | "items") =>
  function (this: any) {
    const fns = streamsOf(stateOf(this), this);
    Object.defineProperties(this, {
      pages: { value: fns.pages, configurable: true },
      items: { value: fns.items, configurable: true },
    });
    return fns[name];
  };

const PaginatedOperationProto: object = /*@__PURE__*/ Object.create(OperationProto, {
  pages: { get: /*@__PURE__*/ streamGetter("pages"), configurable: true },
  items: { get: /*@__PURE__*/ streamGetter("items"), configurable: true },
  // `yield* operation` returns a fresh context-bound function; give it
  // `.pages` / `.items` too (distilled #145). Same fallback (not snapshot)
  // semantics as the plain operation.
  asEffect: {
    value(this: any) {
      const state = stateOf(this);
      return Effect.map(bindContext(this), (call) => Object.assign(call, streamsOf(state, call)));
    },
    configurable: true,
    writable: true,
  },
});

/**
 * Like {@link make}, plus `.pages()` / `.items()` streaming built on the
 * operation's pagination trait. The SDK can pass a provider-specific
 * {@link Pagination.PaginationStrategy} (e.g. Cloudflare stops page-mode
 * traversal on the first empty page); the default dispatches on
 * `pagination.mode`.
 */
export function makePaginated<
  I extends S.Top,
  O extends S.Top,
  PE,
  PR,
  const E extends readonly ApiErrorClass[] = readonly [],
  const SE extends readonly ApiErrorClass[] = readonly [],
>(
  configFn: () => PaginatedOperationConfig<I, O, PE, PR, E, SE>,
  strategy?: Pagination.PaginationStrategy,
): PaginatedOperationMethod<
  S.Schema.Type<I>,
  S.Schema.Type<O>,
  MadeError<E, SE, PE>,
  PR | HttpClient.HttpClient
> {
  return makeOperation(strategy ? { configFn, strategy } : { configFn }, PaginatedOperationProto);
}

//#endregion

//#region MakeStreaming

/** The message type of a server-streaming output, `{ items: Message[] }`. */
export type StreamedItem<O> = O extends { readonly items: ReadonlyArray<infer Item> }
  ? Item
  : O extends { readonly items?: ReadonlyArray<infer Item> | undefined }
    ? Item
    : unknown;

/**
 * The callable half of a server-streaming operation: the call is the
 * stream, which emits each message as it arrives. The request goes out when
 * the stream runs, and the connection closes when the stream ends or its
 * reader stops.
 */
export interface StreamingCall<I, E, R, Item> {
  (input: I): Stream.Stream<Item, E, R>;
}

/**
 * A server-streaming operation: an operation whose every success response is
 * a stream (gRPC server streaming, `application/x-ndjson`,
 * `text/event-stream`). Usable both ways an {@link OperationMethod} is: the
 * call returns the stream on both the operation and the requirement-free
 * call function `yield* operation` returns. Collect it with
 * `Stream.runCollect`.
 */
export type StreamingOperationMethod<I, O, E, R, Item = StreamedItem<O>> = Effect.Effect<
  StreamingCall<I, E, never, Item>,
  never,
  R
> &
  StreamingCall<I, E, R, Item> &
  OperationSchemas<I, O>;

/**
 * The callable half of an operation that streams only when its input asks:
 * the call, which returns its own output, plus `.stream(input)`, which sends
 * the input that asks for a stream and emits each frame as it arrives.
 */
export interface StreamableCall<I, O, E, R, Item> {
  (input: I): Effect.Effect<O, E, R>;
  readonly stream: (input: I) => Stream.Stream<Item, E, R>;
}

/**
 * An operation that streams only when its input asks (a `stream: true`
 * request member): the plain call is a normal call, and `.stream` is the
 * only way to stream. Its config sets `items` (one frame) and `streamInput`
 * (what `.stream()` sends); `I` leaves out the `streamInput` members.
 */
export type StreamableOperationMethod<I, O, E, R, Item> = Effect.Effect<
  StreamableCall<I, O, E, never, Item>,
  never,
  R
> &
  StreamableCall<I, O, E, R, Item> &
  OperationSchemas<I, O>;

/** The `.stream()` of an operation its protocol can't stream: fails with {@link SdkError}. */
export const cannotStream = (
  operation: Pick<PreparedOperation, "config">,
): Stream.Stream<never, SdkError> =>
  Stream.fail(
    new SdkError({
      message: `${operation.config.operationName ?? "this operation"}: its protocol can't stream`,
    }),
  );

/** `.stream(input)` over an operation's protocol. */
const streamOf = (state: OperationState, input: unknown): Stream.Stream<any, any, any> =>
  Stream.catchCause(
    Stream.unwrap(
      Effect.suspend(() => {
        const prepared = prepareOr(state);
        if (prepared instanceof SdkError) return Effect.succeed(Stream.fail(prepared));
        const fixed = prepared.cfg.streamInput;
        const sent = fixed === undefined ? input : { ...(input as object), ...fixed };
        const run = (service: Protocol<any, any>) =>
          service.stream === undefined ? cannotStream(prepared) : service.stream(prepared, sent);
        return prepared.service !== undefined
          ? Effect.succeed(run(prepared.service))
          : Effect.map(protocolOf(prepared), run);
      }),
    ),
    (cause) => Stream.fromEffect(failed(state, cause)),
  );

/** The call of an operation {@link makeStreaming} makes: its stream. */
const streamCall = (state: OperationState, input: unknown): Stream.Stream<any, any, any> =>
  streamOf(state, input);

const fallbackContext =
  (context: Context.Context<never>) =>
  (current: Context.Context<any>): Context.Context<any> =>
    Context.merge(context, current);

// `yield* operation` returns a context-bound call, with the same fallback
// (not snapshot) context as `bindContext`.
const StreamingOperationProto: object = /*@__PURE__*/ Object.create(OperationProto, {
  asEffect: {
    value(this: any) {
      return Effect.map(Effect.context(), (context) => {
        const merge = fallbackContext(context);
        return (input: unknown) =>
          Stream.updateContext(this(input) as Stream.Stream<any, any, any>, merge);
      });
    },
    configurable: true,
    writable: true,
  },
});

const StreamableOperationProto: object = /*@__PURE__*/ Object.create(OperationProto, {
  stream: {
    get(this: any) {
      const state = stateOf(this);
      const fn = (input: unknown) => streamOf(state, input);
      Object.defineProperty(this, "stream", { value: fn, configurable: true });
      return fn;
    },
    configurable: true,
  },
  asEffect: {
    value(this: any) {
      const state = stateOf(this);
      return Effect.map(Effect.context(), (context) => {
        const merge = fallbackContext(context);
        return Object.assign(
          (input: unknown) =>
            Effect.updateContext(this(input) as Effect.Effect<any, any, any>, merge),
          { stream: (input: unknown) => Stream.updateContext(streamOf(state, input), merge) },
        );
      });
    },
    configurable: true,
    writable: true,
  },
});

/**
 * Like {@link make}, for a server-streaming operation whose output is
 * `{ items }`: calling it returns the stream, which emits each message as
 * the protocol receives it (see {@link Protocol.stream}).
 */
export function makeStreaming<
  I extends S.Top,
  O extends S.Top,
  PE,
  PR,
  const E extends readonly ApiErrorClass[] = readonly [],
  const SE extends readonly ApiErrorClass[] = readonly [],
>(
  configFn: () => OperationConfig<I, O, PE, PR, E, SE>,
): StreamingOperationMethod<
  S.Schema.Type<I>,
  S.Schema.Type<O>,
  MadeError<E, SE, PE>,
  PR | HttpClient.HttpClient
> {
  return makeOperation({ configFn }, StreamingOperationProto, streamCall);
}

/**
 * Like {@link make}, for an operation that streams only when its input asks
 * (a `stream: true` request member): the plain call is a normal call with
 * its own output and never sends `streamInput`, and `.stream(input)` sends
 * `streamInput` over the input and emits each frame, decoded against
 * `items`. The generated input type leaves out the `streamInput` members.
 */
export function makeStreamable<
  I extends S.Top,
  O extends S.Top,
  PE,
  PR,
  const E extends readonly ApiErrorClass[] = readonly [],
  const SE extends readonly ApiErrorClass[] = readonly [],
>(
  configFn: () => OperationConfig<I, O, PE, PR, E, SE>,
): StreamableOperationMethod<
  S.Schema.Type<I>,
  S.Schema.Type<O>,
  MadeError<E, SE, PE>,
  PR | HttpClient.HttpClient,
  unknown
> {
  return makeOperation({ configFn }, StreamableOperationProto);
}

//#endregion

//#region MakeBidiStreaming

/**
 * The callable half of a bidirectional streaming operation: the call takes
 * the stream of request messages and is the stream of response messages.
 * The request goes out when the output stream runs; each input message is
 * sent as it is produced while responses are read, and the end of the input
 * ends the request. The input's failure fails the output with that same
 * failure; stopping the output cancels the call and the input.
 */
export interface BidiStreamingCall<I, E, R, Item> {
  <EI = never, RI = never>(input: Stream.Stream<I, EI, RI>): Stream.Stream<Item, E | EI, R | RI>;
}

/**
 * A bidirectional streaming operation (gRPC client and server streaming):
 * usable both ways an {@link OperationMethod} is, its call taking a
 * `Stream` of inputs and returning the stream of responses. It is never
 * retried: its request body can be read only once.
 */
export type BidiStreamingOperationMethod<I, O, E, R, Item = StreamedItem<O>> = Effect.Effect<
  BidiStreamingCall<I, E, never, Item>,
  never,
  R
> &
  BidiStreamingCall<I, E, R, Item> &
  OperationSchemas<I, O>;

/** The call of an operation its protocol can't stream requests for: fails with {@link SdkError}. */
const cannotDuplex = (
  operation: Pick<PreparedOperation, "config">,
): Stream.Stream<never, SdkError> =>
  Stream.fail(
    new SdkError({
      message: `${operation.config.operationName ?? "this operation"}: its protocol can't stream requests`,
    }),
  );

/** The call of an operation {@link makeBidiStreaming} makes: `Protocol.duplex`, never retried. */
const duplexCall = (state: OperationState, input: unknown): Stream.Stream<any, any, any> =>
  Stream.catchCause(
    Stream.unwrap(
      Effect.suspend(() => {
        const prepared = prepareOr(state);
        if (prepared instanceof SdkError) return Effect.succeed(Stream.fail(prepared));
        const run = (service: Protocol<any, any>) =>
          service.duplex === undefined
            ? cannotDuplex(prepared)
            : service.duplex(prepared, input as Stream.Stream<unknown, unknown, unknown>);
        return prepared.service !== undefined
          ? Effect.succeed(run(prepared.service))
          : Effect.map(protocolOf(prepared), run);
      }),
    ),
    (cause) => Stream.fromEffect(failed(state, cause)),
  );

/**
 * Like {@link makeStreaming}, for a bidirectional streaming operation whose
 * output is `{ items }`: calling it with a `Stream` of inputs returns the
 * stream of responses (see {@link Protocol.duplex}). It ignores `retry` and
 * call options, and fails with {@link SdkError} when its protocol has no
 * `duplex`.
 */
export function makeBidiStreaming<
  I extends S.Top,
  O extends S.Top,
  PE,
  PR,
  const E extends readonly ApiErrorClass[] = readonly [],
  const SE extends readonly ApiErrorClass[] = readonly [],
>(
  configFn: () => OperationConfig<I, O, PE, PR, E, SE>,
): BidiStreamingOperationMethod<
  S.Schema.Type<I>,
  S.Schema.Type<O>,
  MadeError<E, SE, PE>,
  PR | HttpClient.HttpClient
> {
  return makeOperation({ configFn }, StreamingOperationProto, duplexCall);
}

//#endregion

//#region Data operations

/**
 * Generated operations described by data instead of code.
 *
 * A service module holds each operation as one arrow that is both the
 * callable operation and the holder of its description:
 *
 *   export const getFile = API.op((i) => i === API.D ? ['{input:#1,...};__more', [__0, __4, ...]] : API.call(getFile, i));
 *
 * Called with {@link D}, it returns `[data, refs]`: `;`-separated entries
 * in a small expression language (below) and the values they name. `refs[0]`
 * is the schema-lite `at` (lazy schema wrapper). Schemas reached by more
 * than one operation live in shared holders, `function __d3() { return
 * [data, refs]; }`, named in `refs` so a bundler keeps only the holders an
 * operation reaches. Entry 0 of an operation is its config; the rest are
 * schemas and thunk bodies. Evaluating an entry calls the same
 * constructors the code form called, in the same order, so the result is
 * the same schema.
 *
 * Importing a module allocates one function per operation and one per
 * holder; the data stays text in the module source until first use. A
 * holder's refs may also be values built from module code on first use
 * (service traits, endpoint rules), which its value entries name.
 *
 * Grammar (`;` never appears outside an entry separator; strings escape it):
 *
 *   $N        refs[N]
 *   #N  #R:N  schema entry N of this holder / of the holder refs[R] (lazy, memoized)
 *   ~N  ~R:N  value entry N of this holder / of refs[R] (a constant, evaluated once)
 *   >N        thunk `() => entry N`
 *   "..." -1.5 true false null   JSON literal   u  undefined
 *   {k:e,"k":e}  object   [e,e]  array
 *   e(a,b)    call   e.name  member   e.name(a,b)  method call   e@"X"  e.annotate({ identifier: "X" })
 */
export const D: unique symbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/api/D") as any;

type DataFn = (i?: unknown) => any;

interface Source {
  readonly fn: DataFn;
  e?: string[];
  r?: ReadonlyArray<any>;
  b?: (j: number) => unknown;
  readonly c: unknown[];
  /** Data error classes: the built base class. */
  k?: Function;
}

const sources = /*@__PURE__*/ new WeakMap<DataFn, Source>();

const sourceOf = (fn: DataFn): Source => {
  let src = sources.get(fn);
  if (!src) sources.set(fn, (src = { fn, c: [] }));
  if (!src.e) {
    // Called with itself as `this`: a lazy error placeholder finds its data by it.
    const [s, r] = fn.call(fn, D);
    src.e = s.split(";");
    src.r = r;
  }
  return src;
};

/** Schema `j` of a holder, wrapped by `at` (lazy until first use). */
const schemaOf = (src: Source, j: number): unknown =>
  (src.c[j] ??= src.r![0]((src.b ??= (k: number) => evalEntry(src, k)), j));

/** A schema of a holder, for module-level code (error classes) that names one at import. */
export const schema = (fn: DataFn, j: number): any => schemaOf(sourceOf(fn), j);

const TOKEN = /"(?:[^"\\]|\\.)*"|[\w$.+-]*/y;
const NAME = /[\w$]*/y;

const evalEntry = (src: Source, j: number): any => {
  const s = src.e![j]!;
  const r = src.r!;
  let p = 0;
  const tok = (re = NAME): string => {
    re.lastIndex = p;
    const t = re.exec(s)![0];
    p += t.length;
    return t;
  };
  const list = (close: string): any[] => {
    const a: any[] = [];
    if (s[p] === close) p++;
    else
      do a.push(expr());
      while (s[p++] !== close);
    return a;
  };
  const expr = (): any => {
    let v: any;
    const c = s[p++]!;
    if (c === "{") {
      v = {};
      if (s[p] === "}") p++;
      else
        do {
          const k = tok(TOKEN);
          p++;
          // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- the text is the SDK's own generated data. A malformed entry is an SDK bug, and it fails the call with `SdkError`: `prepareOr` catches it while the operation loads, the defect boundary (`failed`) after that
          v[k[0] === '"' ? JSON.parse(k) : k] = expr();
        } while (s[p++] !== "}");
    } else if (c === "[") v = list("]");
    else if ("$#~>".includes(c)) {
      let h = src;
      let k = +tok();
      if (s[p] === ":") {
        p++;
        h = sourceOf(r[k]);
        k = +tok();
      }
      // A value entry is evaluated once, unwrapped.
      v =
        c === "$"
          ? r[k]
          : c === ">"
            ? () => evalEntry(src, k)
            : c === "#"
              ? schemaOf(h, k)
              : (h.c[k] ??= evalEntry(h, k));
    } else {
      p--;
      const t = tok(TOKEN);
      // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- the text is the SDK's own generated data. A malformed entry is an SDK bug, and it fails the call with `SdkError`: `prepareOr` catches it while the operation loads, the defect boundary (`failed`) after that
      v = t === "u" ? undefined : JSON.parse(t);
    }
    for (;;) {
      const d = s[p++];
      if (d === "(") v = v(...list(")"));
      // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- the text is the SDK's own generated data. A malformed entry is an SDK bug, and it fails the call with `SdkError`: `prepareOr` catches it while the operation loads, the defect boundary (`failed`) after that
      else if (d === "@") v = v.annotate({ identifier: JSON.parse(tok(TOKEN)) });
      else if (d === ".") {
        const name = tok();
        v = s[p] === "(" ? (p++, v[name](...list(")"))) : v[name];
      } else return (p--, v);
    }
  };
  return expr();
};

// A data operation gets its state on first use, from this inherited getter.
// Its descriptors are written inline: nothing keeps them after the prototype is made.
const dataState = function (this: DataFn): OperationState {
  return defineState(this, { configFn: () => evalEntry(sourceOf(this), 0) });
};
let dataProto: object | undefined;
let dataPaginatedProto: object | undefined;
let dataStreamingProto: object | undefined;
let dataStreamableProto: object | undefined;
/**
 * While a lazy service loads its full module (see {@link lazyService}), the module's
 * definitions go to it instead (kind 0 operation, 1 paginated, 2 error class,
 * 3 streaming, 4 streamable, 5 bidirectional streaming).
 */
let definer: ((fn: DataFn, kind: 0 | 1 | 2 | 3 | 4 | 5) => unknown) | undefined;

/** Runs `f` with `d` receiving the definitions it evaluates. */
const defining = (d: typeof definer, f: () => void): void => {
  const outer = definer;
  definer = d;
  try {
    f();
  } finally {
    definer = outer;
  }
};

/**
 * The data of an operation whose name recurs in its strings: `%` in them
 * stands for `stem` (a literal `%` is escaped).
 */
export const named = (stem: string, data: string, refs: unknown): [string, unknown] => [
  data.replaceAll("%", stem),
  refs,
];

const asOp = (fn: DataFn): any =>
  Object.setPrototypeOf(
    fn,
    (dataProto ??= Object.create(OperationProto, {
      [stateKey]: { get: dataState, configurable: true },
    })),
  );

const asOpPaginated = (fn: DataFn): any =>
  Object.setPrototypeOf(
    fn,
    (dataPaginatedProto ??= Object.create(PaginatedOperationProto, {
      [stateKey]: { get: dataState, configurable: true },
    })),
  );

const asOpStreaming = (fn: DataFn): any =>
  Object.setPrototypeOf(
    fn,
    (dataStreamingProto ??= Object.create(StreamingOperationProto, {
      [stateKey]: { get: dataState, configurable: true },
    })),
  );

const asOpStreamable = (fn: DataFn): any =>
  Object.setPrototypeOf(
    fn,
    (dataStreamableProto ??= Object.create(StreamableOperationProto, {
      [stateKey]: { get: dataState, configurable: true },
    })),
  );

/** An operation described by data (see the region header). */
export const op = (fn: DataFn): any => (definer ? definer(fn, 0) : asOp(fn));

/** A paginated operation described by data; its config may name a `strategy`. */
export const opPaginated = (fn: DataFn): any => (definer ? definer(fn, 1) : asOpPaginated(fn));

/** A server-streaming operation described by data. */
export const opStreaming = (fn: DataFn): any => (definer ? definer(fn, 3) : asOpStreaming(fn));

/** An operation that streams only when its input asks, described by data (see {@link makeStreamable}). */
export const opStreamable = (fn: DataFn): any => (definer ? definer(fn, 4) : asOpStreamable(fn));

/**
 * A bidirectional streaming operation described by data. Like
 * {@link makeBidiStreaming}, it shares the server-streaming prototype; only
 * its call path ({@link callBidiStreaming}) differs.
 */
export const opBidiStreaming = (fn: DataFn): any => (definer ? definer(fn, 5) : asOpStreaming(fn));

/** The call path of a data operation. */
export const call = (op: unknown, input: unknown): Effect.Effect<any, any, any> =>
  callOperation(stateOf(op), input, op as Function);

/** The call path of a server-streaming data operation (see {@link makeStreaming}). */
export const callStreaming = (op: unknown, input: unknown): Stream.Stream<any, any, any> =>
  streamCall(stateOf(op), input);

/** The call path of a bidirectional streaming data operation (see {@link makeBidiStreaming}). */
export const callBidiStreaming = (op: unknown, input: unknown): Stream.Stream<any, any, any> =>
  duplexCall(stateOf(op), input);

/**
 * Generated error classes described by data:
 *
 *   export const Oops = API.error(function Oops(i) {
 *     return API.newError(i, new.target, ['$1()("Oops",{...})', [...]]);
 *   });
 *
 * The function is the class callers see: `new Oops(props)` constructs, a
 * plain call returns the data. Entry 0 of the data is the expression the
 * class extended (e.g. `S.TaggedError()(...).pipe(category)`). The first
 * `new`, or the first read of a static the function does not own (`ast`,
 * `fields`, `identifier`, error matchers, ...), builds that base class and
 * puts it underneath: the function's statics and prototype then inherit
 * from it as `class Oops extends Base {}` did, so `instanceof`, `_tag`,
 * categories and subclasses behave as before. Until then an error class
 * costs one function. The `in` operator sees only `Function` members until
 * the class is built.
 */
const errorBase = (f: any): Function | undefined => {
  // `f` may be a subclass: find the data class it extends.
  while (f && Object.getPrototypeOf(f) !== lazyErrorStatics && !sources.get(f)?.k)
    f = Object.getPrototypeOf(f);
  if (!f) return undefined;
  const src = sourceOf(f);
  if (!src.k) {
    const base = evalEntry(src, 0) as Function;
    src.k = base;
    Object.setPrototypeOf(f, base);
    Object.setPrototypeOf(f.prototype, base.prototype);
  }
  return src.k;
};

// The statics of an unbuilt error class: `Function.prototype` members answer
// directly; any other read builds the class, then reads again. Made on first
// use, so bundles without data errors drop it.
let lazyErrorStatics: object | undefined;
const LazyErrorStatics = (): object =>
  (lazyErrorStatics ??= new Proxy(Object.create(Function.prototype), {
    get: (target, key, receiver) =>
      key in target || !errorBase(receiver)
        ? Reflect.get(target, key, receiver)
        : Reflect.get(receiver, key, receiver),
  }));

const asError = (fn: DataFn): any => Object.setPrototypeOf(fn, LazyErrorStatics());

/** An error class described by data (see {@link errorBase}). */
export const error = (fn: DataFn): any => (definer ? definer(fn, 2) : asError(fn));

/**
 * The body of a data error class: with `new`, an instance of the built
 * base whose prototype is `newTarget`'s; called plainly, the class's data.
 */
export const newError = (props: unknown, newTarget: Function | undefined, data: unknown): any =>
  newTarget ? Reflect.construct(errorBase(newTarget)!, [props], newTarget) : data;

//#endregion

//#region Lazy service modules

/**
 * A Node process that enables the `distilled-lazy` export condition loads a
 * service module as a stub (`lib/services.lazy/<name>.js`): one cheap
 * placeholder per operation and error class, no operation data. Its first use
 * loads the full module (`lib/services/<name>.js`, what every other condition
 * resolves) with `require(esm)`.
 *
 *   const { o, e, E } = API.lazyService(import.meta.url, "../services/sqs.js", "oop", [$0], at, len);
 *   export const { OverLimit, QueueDoesNotExist } = E;  // or OverLimit = e("OverLimit"), ...
 *   export const addPermission = o(), _1 = o(), listQueues = o();
 *
 * Generated stubs reach this through their package's `_bundle/lazy.js`,
 * which passes its own URL and the namespaces every stub imports.
 *
 * `kinds` has one letter per operation definition of the full module: `o`
 * plain, `p` paginated, `s` server-streaming, `t` streams when its input
 * asks, `b` bidirectional streaming. While the stub's load evaluates the
 * full module,
 * `op` / `opPaginated` / `error` hand back the stub's placeholders in
 * definition order instead of new values, and each placeholder takes the
 * data function it stands for: the full module's operations, error lists
 * and exports are the very objects the stub exported.
 *
 * With a slice index (below), a placeholder's first use evaluates only what
 * its operation reaches instead of the whole full module. A full module that
 * was imported directly (lib code names services through the package, so
 * it resolves the stub too; only an import by file path does) keeps
 * its own objects, separate from the stub's.
 */
interface LazyService {
  readonly url: string;
  readonly spec: string;
  readonly kinds: string;
  /** Namespaces of the full module's imports, when it has a slice index. */
  readonly ns: readonly any[] | undefined;
  /** Byte range of the slice index, a comment at the end of the full module. */
  readonly at: number | undefined;
  readonly len: number | undefined;
  /** The slice index (see {@link sliced}); false: load the whole module. */
  ix?: SliceIndex | false;
  readonly o: any[];
  readonly e: any[];
  /** Data functions by placeholder, filled while the full module loads. */
  od?: DataFn[];
  ed?: DataFn[];
  oi: number;
  ei: number;
}

/** The stub letter of each operation kind (see {@link lazyService}). */
const KIND_LETTERS = ["o", "p", "", "s", "t", "b"] as const;

const defineOrThrow = (svc: LazyService, fn: DataFn, kind: 0 | 1 | 2 | 3 | 4 | 5): any => {
  if (kind === 2) {
    const i = svc.ei++;
    if (i >= svc.e.length) throw new Error(`distilled: ${svc.spec}: error ${i} has no stub`);
    svc.ed![i] = fn;
    return svc.e[i];
  }
  const i = svc.oi++;
  if (i >= svc.o.length || svc.kinds[i] !== KIND_LETTERS[kind])
    throw new Error(`distilled: ${svc.spec}: operation ${i} does not match its stub`);
  svc.od![i] = fn;
  return svc.o[i];
};

const loadOrThrow = (svc: LazyService): void => {
  if (svc.od) return;
  svc.od = [];
  svc.ed = [];
  try {
    defining(
      (fn, kind) => defineOrThrow(svc, fn, kind),
      () =>
        (globalThis as any).process.getBuiltinModule("node:module").createRequire(svc.url)(
          svc.spec,
        ),
    );
  } catch (e) {
    svc.od = svc.ed = undefined;
    svc.oi = svc.ei = 0;
    throw e;
  }
  if (svc.oi !== svc.o.length || svc.ei !== svc.e.length)
    throw new Error(
      `distilled: ${svc.spec} defined ${svc.oi} of ${svc.o.length} operations and ${svc.ei} of ${svc.e.length} errors (was it imported directly before?)`,
    );
};

/**
 * Per-operation loading. bundle-lib ends a full module with a comment
 * holding its slice index (see scripts/lazy-services.ts): for every top-level
 * declaration, the byte range of its expression and the declarations it may
 * read. A placeholder's first use evaluates only its own data function and,
 * on demand, what that reaches -- one `Function` per declaration, the
 * module's imports and its dependencies passed in as parameters -- instead
 * of the whole module. Function declarations (the shared schema holders)
 * become forwarding functions compiled on their first call, so cycles
 * between them need no order. Without an index, or where code generation
 * from strings is disallowed, the whole module is loaded instead.
 */
interface SliceIndex {
  readonly file: string;
  /** Open while a burst of evaluations runs; closed in a microtask. */
  fd?: number;
  /** The index text, and where its sections start. */
  readonly raw: string;
  readonly imports: number;
  readonly importsAt: number;
  readonly tableAt: number;
  readonly linesAt: number;
  /** Split on first use. */
  specs?: string[];
  readonly importValues: unknown[];
  /** Values by declaration; `busy` marks one being evaluated. */
  readonly v: unknown[];
}

const busy = {};

const node = (m: string): any => (globalThis as any).process?.getBuiltinModule?.(m);

/** Reads `length` bytes at `position` of the full module. */
const read = (ix: { file: string; fd?: number }, position: number, length: number): string => {
  const fs = node("node:fs");
  if (ix.fd === undefined) {
    ix.fd = fs.openSync(ix.file, "r") as number;
    queueMicrotask(() => {
      fs.closeSync(ix.fd);
      ix.fd = undefined;
    });
  }
  const buf = (globalThis as any).Buffer.allocUnsafe(length);
  fs.readSync(ix.fd, buf, 0, length, position);
  return buf.toString("utf8", 0, length);
};

const indexOf = (file: string, raw: string): SliceIndex => {
  const importsAt = raw.indexOf("\n") + 1;
  const tableAt = raw.indexOf("\n", importsAt) + 1;
  return {
    file,
    raw,
    imports: parseInt(raw),
    importsAt,
    tableAt,
    linesAt: raw.indexOf("\n", tableAt) + 1,
    importValues: [],
    v: [],
  };
};

const fileOf = (svc: LazyService): string =>
  // A plain POSIX file URL is its path (URL parsing costs ~0.1 ms the first time).
  /^file:\/\/\/[^%?#]*$/.test(svc.url) && (globalThis as any).process.platform !== "win32"
    ? svc.url.slice(7, svc.url.lastIndexOf("/") + 1) + svc.spec
    : // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- the stub's own `import.meta.url` and the path its generator wrote (the SDK's own data); `sliced`, the one caller, calls this in its `try`
      node("node:url").fileURLToPath(new URL(svc.spec, svc.url));

const sliced = (svc: LazyService): SliceIndex | false => {
  if (svc.ix !== undefined) return svc.ix;
  svc.ix = false;
  if (svc.at === undefined || svc.od) return false;
  try {
    // oxlint-disable-next-line distilled/no-function-constructor -- probes whether the host allows it (a CSP may not)
    Function("");
    const file = fileOf(svc);
    svc.ix = indexOf(file, read({ file }, svc.at, svc.len!));
    svc.od = [];
    svc.ed = [];
  } catch {
    // Code from strings is blocked, or the slice can't be read: load the
    // whole module instead (`svc.ix` stays `false`).
    svc.ix = false;
  }
  return svc.ix;
};

/**
 * The first lazy service of a process reads its slice index right after it
 * is imported (in a microtask, so before the import settles), instead of on
 * its first call: that read also pays Node's one-time costs of the slice path
 * (~0.2 ms). Later services read theirs on first use; nothing else is read
 * ahead, so importing a whole provider holds one index.
 */
let primed = false;
const prime = (svc: LazyService): void => {
  primed = true;
  queueMicrotask(() => {
    const ix = sliced(svc);
    // The first read of an export through a module namespace is slow.
    if (ix && ix.imports > 0) importOf(svc, ix, 0);
  });
};

/** The index line of declaration `k`. */
const lineOf = (ix: SliceIndex, k: number): string => {
  const at = ix.tableAt + 5 * k;
  return ix.raw.slice(
    ix.linesAt + parseInt(ix.raw.slice(at, at + 5), 36),
    ix.linesAt + parseInt(ix.raw.slice(at + 5, at + 10), 36) - 1,
  );
};

const nameOf = (ix: SliceIndex, k: number): string => lineOf(ix, k).split("|")[0]!.split(" ")[3]!;

const importSpec = (ix: SliceIndex, j: number): string[] =>
  (ix.specs ??= ix.raw.slice(ix.importsAt, ix.tableAt - 1).split(" "))[j]!.split(":");

const importOf = (svc: LazyService, ix: SliceIndex, j: number): unknown => {
  if (j in ix.importValues) return ix.importValues[j];
  const [, source, name] = importSpec(ix, j);
  return (ix.importValues[j] = svc.ns![+source!][name!]);
};

/** A top-level name of the full module: imports first, then declarations. */
const refOf = (svc: LazyService, ix: SliceIndex, j: number): unknown =>
  j < ix.imports ? importOf(svc, ix, j) : valueOf(svc, ix, j - ix.imports);

/**
 * Evaluates declaration `k` that is not a data function in its generated
 * shape: compiled with its dependencies in scope; a function with plain
 * parameters from its body, so it is parsed once, bound to those values.
 */
const evaluate = (svc: LazyService, ix: SliceIndex, k: number): any => {
  const [head, fn, depText] = lineOf(ix, k).split("|");
  const deps = depText ? depText.split(" ").map((x) => parseInt(x, 36)) : [];
  const names = deps.map((j) =>
    j < ix.imports ? importSpec(ix, j)[0]! : nameOf(ix, j - ix.imports),
  );
  const values = deps.map((j) => refOf(svc, ix, j));
  const url = `\n//# sourceURL=${ix.file}#${nameOf(ix, k)}`;
  if (fn && fn[0] !== "(") {
    const [params, range] = fn.split(";");
    const [start, end, expr] = range!.split(" ").map((x) => parseInt(x, 36));
    return compileBody(
      ix,
      names,
      values,
      params ? params.split(",") : [],
      start!,
      end!,
      expr!,
      url,
    );
  }
  const [, start, end] = head!.split(" ").map((x) => parseInt(x, 36));
  let text: string;
  if (fn?.[0] === "(") {
    // Functions it passes compile on their first call (many never are): it
    // reads the text around them only.
    const args = fn.slice(1).split(",");
    const outer = { names: names.slice(), values: values.slice() };
    text = "";
    let at = start!;
    args.forEach((arg, i) => {
      const [a, b, bs, be, expr] = arg.split(" ").map((x) => parseInt(x, 36));
      const params = arg.split(" ")[5];
      let compiled: Function | undefined;
      names.push(`$lazy${i}`);
      values.push(function (this: unknown) {
        compiled ??= compileBody(
          ix,
          outer.names,
          outer.values,
          params ? params.split("+") : [],
          bs!,
          be!,
          expr!,
          url,
        );
        return compiled.apply(this, arguments);
      });
      text += `${read(ix, at, a! - at)}$lazy${i}`;
      at = b!;
    });
    text += read(ix, at, end! - at);
  } else text = read(ix, start!, end! - start!);
  // oxlint-disable-next-line distilled/no-function-constructor -- the distilled-lazy loader compiles one declaration of a bundled service
  return Function(...names, `"use strict";return(${text}\n)${url}`)(...values);
};

/**
 * A function with plain parameters, compiled from its body (parsed once)
 * with `names` in scope bound to `values`; its parameters shadow them.
 */
const compileBody = (
  ix: SliceIndex,
  names: string[],
  values: unknown[],
  own: string[],
  start: number,
  end: number,
  expr: number,
  url: string,
): Function => {
  const text = read(ix, start, end - start);
  const keep = names.map((n) => !own.includes(n));
  // oxlint-disable-next-line distilled/no-function-constructor -- the distilled-lazy loader compiles one declaration of a bundled service
  return Function(
    ...names.filter((_, i) => keep[i]),
    ...own,
    // A block: the body's own declarations shadow the names in scope, as they did.
    `"use strict";${expr ? `return(${text}\n)` : `{${text}\n}`}${url}`,
  ).bind(undefined, ...values.filter((_, i) => keep[i]));
};

/**
 * The data function of a data line (`=stem;start end;refs`): reads the data
 * and resolves its refs, compiling nothing.
 */
const dataFn = (svc: LazyService, ix: SliceIndex, fn: string): [string, unknown[]] => {
  const [stem, range, refs] = fn.slice(1).split(";");
  const sp = range!.indexOf(" ");
  const start = parseInt(range!, 36);
  const data = read(ix, start, parseInt(range!.slice(sp + 1), 36) - start);
  const values: unknown[] = [];
  if (refs)
    for (const x of refs.split(",")) {
      const j = parseInt(x, 36);
      values.push(j < ix.imports ? importOf(svc, ix, j) : slot(svc, ix, j - ix.imports, false));
    }
  return [stem ? data.replaceAll("%", stem) : data, values];
};

/**
 * The value declaration `k` of the full module has; with `own`, for an
 * operation or error class, its data function instead of its placeholder.
 */
const slot = (svc: LazyService, ix: SliceIndex, k: number, own: boolean): any => {
  if (!own) {
    if (k in ix.v) return ix.v[k] === busy ? undefined : ix.v[k];
    const ops = svc.o.length;
    if (k < ops) return (ix.v[k] = svc.o[k]);
    if (k < ops + svc.e.length) return (ix.v[k] = svc.e[k - ops]);
  }
  const at = ix.tableAt + 5 * k;
  const line = ix.raw.slice(
    ix.linesAt + parseInt(ix.raw.slice(at, at + 5), 36),
    ix.linesAt + parseInt(ix.raw.slice(at + 5, at + 10), 36) - 1,
  );
  const bar = line.indexOf("|");
  if (line[bar + 1] === "=") {
    const fn = dataFn.bind(undefined, svc, ix, line.slice(bar + 1)) as DataFn;
    return own ? fn : (ix.v[k] = fn);
  }
  if (own) return evaluate(svc, ix, k);
  if (line[0] === "1") {
    // A function declaration: compiled on its first call, so cycles need no order.
    let fn: Function | undefined;
    return (ix.v[k] = function (this: unknown) {
      return (fn ??= evaluate(svc, ix, k)).apply(this, arguments);
    });
  }
  ix.v[k] = busy;
  return (ix.v[k] = evaluate(svc, ix, k));
};

const valueOf = (svc: LazyService, ix: SliceIndex, k: number): unknown => slot(svc, ix, k, false);

/** The data function of placeholder `i` (`kind` 0: operation, 1: error class). */
const dataOfOrThrow = (svc: LazyService, kind: 0 | 1, i: number): DataFn => {
  const loaded = kind === 0 ? svc.od : svc.ed;
  if (loaded?.[i]) return loaded[i]!;
  const ix = sliced(svc);
  if (!ix) {
    loadOrThrow(svc);
    return (kind === 0 ? svc.od : svc.ed)![i]!;
  }
  return ((kind === 0 ? svc.od : svc.ed)![i] = slot(
    svc,
    ix,
    kind === 0 ? i : svc.o.length + i,
    true,
  ));
};

/**
 * The placeholders of a lazy service module (see the region header): `o()`
 * and `e()` make the next operation / error class. A placeholder finds its
 * data by its index; it closes over nothing of its own, so it costs one
 * function.
 */
export const lazyService = (
  url: string,
  spec: string,
  kinds: string,
  ns?: readonly any[],
  at?: number,
  len?: number,
): { readonly o: () => any; readonly e: (name: string) => any; readonly E: any } => {
  const svc: LazyService = { url, spec, kinds, ns, at, len, o: [], e: [], oi: 0, ei: 0 };
  if (!primed && at !== undefined) prime(svc);
  return {
    o: () => {
      const kind = kinds[svc.o.length];
      const f: DataFn = function op(x) {
        // oxlint-disable-next-line distilled/or-throw -- the stub exports this placeholder, so it keeps its name; a load that fails on the operation's first call is caught in `prepareOr`
        if (x === D) return dataOfOrThrow(svc, 0, svc.o.indexOf(op))(D);
        return kind === "s"
          ? callStreaming(op, x)
          : kind === "b"
            ? callBidiStreaming(op, x)
            : call(op, x);
      };
      svc.o.push(
        kind === "p"
          ? asOpPaginated(f)
          : kind === "s" || kind === "b"
            ? asOpStreaming(f)
            : kind === "t"
              ? asOpStreamable(f)
              : asOp(f),
      );
      return f;
    },
    e: (name: string) => {
      // A computed key names the function without a property of its own.
      const f = {
        [name]: function (this: unknown, x: unknown) {
          return new.target
            ? newError(x, new.target, undefined)
            : // oxlint-disable-next-line distilled/or-throw -- the stub exports this placeholder under the error's name; it runs in no Effect, and a load that fails under a call reaches the defect boundary
              dataOfOrThrow(svc, 1, svc.e.indexOf(this))(x);
        },
      }[name]!;
      svc.e.push(asError(f));
      return f;
    },
    // Destructured once by the stub: each property read makes the error class of that name.
    get E() {
      const e = this.e;
      return new Proxy({}, { get: (_, name) => e(name as string) });
    },
  };
};

/**
 * A service barrel's stand-in for `export * as sqs from "./sqs.js"` in Node:
 * a namespace whose module is loaded (`require(esm)`) on first access, so
 * importing a provider's barrel loads no service module. Reads, `in`,
 * `Object.keys` and spreading see the module's exports; it is read-only.
 */
interface LazyNamespace {
  readonly url: string;
  readonly spec: string;
  ns?: any;
}

const namespaceOf = (t: LazyNamespace): any =>
  (t.ns ??= (globalThis as any).process.getBuiltinModule("node:module").createRequire(t.url)(
    t.spec,
  ));

let lazyNamespaceHandler: ProxyHandler<LazyNamespace> | undefined;

export const lazyNamespace = (url: string, spec: string): any =>
  new Proxy<LazyNamespace>(
    { url, spec },
    (lazyNamespaceHandler ??= {
      get: (t, k) => namespaceOf(t)[k],
      has: (t, k) => k in namespaceOf(t),
      ownKeys: (t) => Reflect.ownKeys(namespaceOf(t)),
      getOwnPropertyDescriptor: (t, k) => {
        const d = Reflect.getOwnPropertyDescriptor(namespaceOf(t), k);
        // The target does not hold these: a proxy may only report them configurable.
        return d && { ...d, configurable: true };
      },
      getPrototypeOf: () => null,
      set: () => false,
      defineProperty: () => false,
      deleteProperty: () => false,
    }),
  );

//#endregion
