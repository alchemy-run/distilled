/**
 * Google long-running operations (`google.longrunning.Operation` and the
 * Compute `Operation` shape).
 *
 * A call that starts one answers with the operation, and the work's outcome
 * arrives later on it: `done` (or Compute's `status: "DONE"`), and an `error`
 * when the work failed. {@link failure} turns that error into
 * {@link OperationFailed}, marked for retry like the HTTP status its code maps
 * to, so a retry policy treats a failed operation as it would the same failure
 * on a plain call:
 *
 * @example
 * ```ts
 * import * as Operation from "@distilled.cloud/gcp/Operation";
 *
 * const settle = (op: Operation.LongRunningOperation) => {
 *   const failed = Operation.failure(op);
 *   return failed ? Effect.fail(failed) : Effect.succeed(op);
 * };
 * ```
 */

import * as Category from "@distilled.cloud/core/category";
import { HTTP_STATUS_MAP } from "@distilled.cloud/core/errors";
import { GRPC_HTTP_STATUS } from "@distilled.cloud/core/protocol-grpc";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

/** The part of a long-running operation {@link failure} and {@link isDone} read. */
export interface LongRunningOperation {
  readonly name?: string;
  readonly done?: boolean;
  /** Compute operations report `status: "DONE"` instead of `done`. */
  readonly status?: string;
  /** Compute operations report the HTTP status of a failed operation here. */
  readonly httpErrorStatusCode?: number;
  readonly error?: {
    /** The `google.rpc.Code`. */
    readonly code?: number;
    readonly message?: string;
    /** Compute operations list their errors here. */
    readonly errors?: ReadonlyArray<{ readonly code?: string; readonly message?: string }>;
  };
}

/** Whether the operation has finished, with or without an error. */
export const isDone = (operation: LongRunningOperation): boolean =>
  operation.done === true || operation.status === "DONE";

const fields = {
  /** The operation's name. */
  operation: Schema.String,
  /** The `google.rpc.Code`, when the operation reports one. */
  code: /*@__PURE__*/ Schema.optional(Schema.Number),
  /** The HTTP status the failure maps to, when known. */
  status: /*@__PURE__*/ Schema.optional(Schema.Number),
  /** Compute's error code (e.g. `RESOURCE_NOT_FOUND`), when reported. */
  reason: /*@__PURE__*/ Schema.optional(Schema.String),
  message: Schema.String,
};

/**
 * A long-running operation finished with an error.
 *
 * It carries the categories and retry mark of the error class for the HTTP
 * status its code maps to (grpc-gateway's mapping, as the gRPC protocol uses):
 * `INTERNAL` (13) is a retryable server error like a 500, `UNAVAILABLE` (14)
 * like a 503, `RESOURCE_EXHAUSTED` (8) a throttling error like a 429, and
 * `INVALID_ARGUMENT` (3) a bad request that never retries.
 */
export class OperationFailed
  extends /*@__PURE__*/ Schema.TaggedError<OperationFailed>()("OperationFailed", fields)
{
  constructor(props: {
    readonly operation: string;
    readonly code?: number;
    readonly status?: number;
    readonly reason?: string;
    readonly message: string;
  }) {
    super(props);
    const status =
      props.status ?? (props.code === undefined ? undefined : GRPC_HTTP_STATUS[props.code]);
    const mapped =
      status === undefined
        ? undefined
        : (HTTP_STATUS_MAP as Readonly<Record<number, { prototype: object } | undefined>>)[status];
    if (mapped === undefined) return;
    // The marks live on the class's prototype; this error takes them from
    // the class of its status, so they follow the code of each instance.
    for (const key of [Category.categoriesKey, Category.retryableKey]) {
      if (key in mapped.prototype) {
        Object.defineProperty(this, key, {
          value: (mapped.prototype as Record<string, unknown>)[key],
          enumerable: false,
        });
      }
    }
  }
}

/**
 * The {@link OperationFailed} a finished operation reports, or `undefined`
 * when it succeeded or has not finished.
 */
export const failure = (operation: LongRunningOperation): OperationFailed | undefined => {
  const error = operation.error;
  if (error === undefined) return undefined;
  const first = error.errors?.[0];
  if (error.code === undefined && first === undefined && !error.message) return undefined;
  return new OperationFailed({
    operation: operation.name ?? "",
    code: error.code,
    status: error.code === undefined ? operation.httpErrorStatusCode : undefined,
    reason: first?.code,
    message: first?.message ?? error.message ?? "operation failed",
  });
};
