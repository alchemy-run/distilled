/**
 * What the generated process messages share -- hand-written: the socket's
 * service and its error.
 */

import * as Category from "@distilled.cloud/core/category";
import type * as Duplex from "@distilled.cloud/core/duplex";
import * as Context from "effect/Context";
import * as Schema from "effect/Schema";

/** The process socket failed, or the runtime reported an error. */
export class ProcessError extends Schema.TaggedError<ProcessError>()("ProcessError", {
  message: Schema.String,
  error: Schema.optional(Schema.String),
}).pipe(Category.withServerError) {}

/** An open socket to a sandbox's processes. */
export class ProcessConnection
  extends /*@__PURE__*/ Context.Service<ProcessConnection, Duplex.Connection<ProcessError>>()(
    "ArchilProcessConnection",
  ) {}

export const ProcessProtocol: Duplex.Protocol<ProcessConnection, ProcessError> = {
  connection: ProcessConnection,
  refused: ({ message, body }) => {
    const error = (body as { readonly error?: unknown } | null)?.error;
    return new ProcessError({ message, ...(typeof error === "string" ? { error } : {}) });
  },
  timedOut: (type) => new ProcessError({ message: `Archil did not answer ${type} in time` }),
};
