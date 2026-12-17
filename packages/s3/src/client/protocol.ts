import { type InvalidInput, unsendable } from "@distilled.cloud/core/protocol-http";
import { failUnlessLenient } from "@distilled.cloud/core/response-validation";
import type { SdkError } from "@distilled.cloud/core/sdk-error";
import * as Effect from "effect/Effect";
import { ParseError } from "../errors.ts";
import { readStreamAsText } from "../util/stream.ts";
import type { Operation } from "./operation.ts";
import type { Request } from "./request.ts";
import type { Response } from "./response.ts";

/**
 * A ProtocolHandler is created by a Protocol factory function
 * with the operation pre-bound, allowing one-time preprocessing
 * of schema metadata (like getEncodedPropertySignatures, etc.).
 */
/**
 * Result of deserializing an error response.
 * Contains the sanitized error code and any additional data fields.
 */
export interface DeserializedError {
  /** The sanitized error code (e.g., "ValidationException") */
  errorCode: string;
  /** Additional data fields from the error response */
  data: Record<string, unknown>;
}

/** What {@link ProtocolHandler.serialize} fails with. */
export type SerializeError = ParseError | InvalidInput | SdkError;

export interface ProtocolHandler {
  /**
   * Serialize an input object into a request. Fails with the `ParseError`
   * of an input that does not match the schema, the `InvalidInput` of a
   * path label that would address another resource or of an input no
   * request can carry, and `SdkError` when a lazily loaded module (an input
   * event stream's codec) does not load.
   */
  readonly serialize: (input: unknown) => Effect.Effect<Request, SerializeError>;

  /**
   * Deserialize a 2xx response whose body has been read as text, without
   * effects. A body the protocol cannot read comes back as {@link Unreadable},
   * and an error body as {@link ErrorDocument}.
   */
  readonly deserializeText: (response: TextResponse) => unknown;

  /**
   * Deserialize a 2xx response of an output with a streaming, event-stream
   * or blob member; `undefined` for outputs that are read as text (see
   * {@link deserialize}).
   */
  readonly deserializeStream?: (
    response: Response,
  ) => Effect.Effect<unknown, ParseError> | undefined;

  /**
   * Deserialize an error response and extract the error code and data.
   * @param response - The HTTP error response to deserialize
   * @returns Effect yielding the error code and additional data
   */
  deserializeError(response: Response): Effect.Effect<DeserializedError, ParseError>;
}

/** A handler whose implementation loads on first use; a failed load is an `SdkError`. */
export interface LazyHandler {
  readonly ready: Effect.Effect<ProtocolHandler, SdkError>;
}

/** A response whose body has been read as text. */
export interface TextResponse extends Response {
  body: string;
}

/**
 * A 2xx body a protocol could not read into its output shape (e.g. invalid
 * JSON). Strict mode fails with `error`; lenient mode returns `asRead`.
 */
export class Unreadable {
  readonly error: ParseError;
  readonly asRead: unknown;
  constructor(error: ParseError, asRead: unknown) {
    this.error = error;
    this.asRead = asRead;
  }
}

/**
 * A 2xx body that is an error document. S3 can answer `200 OK` and then fail
 * (CompleteMultipartUpload, CopyObject, UploadPartCopy), and sends the error
 * as the body. The call fails as an error response with this body; its
 * error class decides whether it is retried.
 */
export class ErrorDocument {
  readonly body: string;
  constructor(body: string) {
    this.body = body;
  }
}

/**
 * A Protocol is a factory function that takes an operation
 * and returns a ProtocolHandler with pre-computed metadata.
 *
 * This allows expensive operations like getEncodedPropertySignatures
 * to be done once at initialization time rather than on every request.
 */
export type Protocol = (operation: Operation) => ProtocolHandler | LazyHandler;

/** A protocol implementation: builds the handler directly. */
export type ProtocolImpl = (operation: Operation) => ProtocolHandler;

/** The loaded handler. */
export const loadHandler = (
  handler: ProtocolHandler | LazyHandler,
): Effect.Effect<ProtocolHandler, SdkError> =>
  "ready" in handler ? handler.ready : Effect.succeed(handler);

/**
 * The typed failure for what a serializer's builder threw, the `catch` of
 * its `Effect.try`: a `ParseError` as is, anything else as core's
 * `InvalidInput` of an input no request can carry (`unsendable`).
 */
export const serializeError = (e: unknown): ParseError | InvalidInput =>
  e instanceof ParseError ? e : unsendable(e);

/**
 * A 2xx response through the handler: `deserializeStream` for outputs
 * that stream, else the body (read as text) through `deserializeText`,
 * which may be {@link Unreadable}.
 */
export const readResponse = (
  protocol: ProtocolHandler,
  response: Response,
): Effect.Effect<unknown, ParseError> => {
  const fromText = (body: string): Effect.Effect<unknown, ParseError> =>
    Effect.succeed(protocol.deserializeText({ ...response, body }));
  const body = response.body;
  return (
    protocol.deserializeStream?.(response) ??
    (typeof body === "string" ? fromText(body) : Effect.flatMap(readStreamAsText(body), fromText))
  );
};

/**
 * {@link readResponse}, with an {@link Unreadable} body failing in strict
 * mode and returned as read in lenient mode.
 */
export const deserialize = (
  protocol: ProtocolHandler,
  response: Response,
): Effect.Effect<unknown, ParseError> =>
  Effect.flatMap(readResponse(protocol, response), (result) =>
    result instanceof Unreadable
      ? failUnlessLenient(result.error, result.asRead)
      : Effect.succeed(result),
  );

/** The handler with effect-returning `serializeRequest` / `deserializeResponse`, for tests. */
export const withEffects = (handler: ProtocolHandler) => ({
  ...handler,
  serializeRequest: handler.serialize,
  deserializeResponse: (response: Response) => deserialize(handler, response),
});
