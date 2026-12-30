/**
 * What the generated signaling operations share -- hand-written: the session's
 * service, and how a refusal or a missing reply fails.
 */

import type * as Duplex from "@distilled.cloud/core/duplex";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import * as Context from "effect/Context";
import type { LimrunParseError } from "./errors.ts";
import type { GuestSocketError } from "./guest-socket.ts";

/** The instance answered a request with an error. */
export class SignalingRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<SignalingRequestFailed>()("SignalingRequestFailed", {
    message: Schema.String,
    type: Schema.String,
  }) {}

/** The instance did not answer a request in time. */
export class SignalingTimeout
  extends /*@__PURE__*/ Schema.TaggedError<SignalingTimeout>()("SignalingTimeout", {
    message: Schema.String,
    type: Schema.String,
  }) {}

/** What every signaling operation fails with besides its own errors. */
export type SignalingOpError =
  | SignalingRequestFailed
  | SignalingTimeout
  | GuestSocketError
  | LimrunParseError;

/** A signaling session with one instance; `Signaling.connect` opens it. */
export class SignalingSession
  extends /*@__PURE__*/ Context.Service<SignalingSession, Duplex.Connection<SignalingOpError>>()(
    "LimrunSignalingSession",
  ) {}

export const SignalingProtocol: Duplex.Protocol<SignalingSession, SignalingOpError> = {
  connection: SignalingSession,
  refused: ({ type, message }) => new SignalingRequestFailed({ type, message }),
  timedOut: (type) =>
    new SignalingTimeout({ type, message: `the instance did not answer ${type} in time` }),
  timeout: "30 seconds",
};
