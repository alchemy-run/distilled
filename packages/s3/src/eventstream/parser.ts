/**
 * Event Stream Parser
 *
 * Converts a ReadableStream of bytes into an Effect Stream of typed events.
 * Handles message framing, CRC validation, and event parsing.
 */

import { toBase64 } from "@distilled.cloud/core/base64";
import { ResponseValidation } from "@distilled.cloud/core/response-validation";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Ref from "effect/Ref";
import type * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { decodeFailure, decodeOrThrow, fitsWire, holdsSensitive } from "../util/codec.ts";
import { bodyStream, type StreamBody } from "../util/stream.ts";
import {
  decodeMessage,
  EventParseError,
  EventStreamDecodeError,
  getMessageLength,
  MAX_MESSAGE_LENGTH,
  MIN_MESSAGE_LENGTH,
  parseEvent,
  type StreamEvent,
} from "./codec.ts";

// ============================================================================
// Parser Types
// ============================================================================

/** Errors that can occur during event stream parsing */
export type EventStreamParseError = EventStreamDecodeError | EventParseError;

// ============================================================================
// Stream Parser
// ============================================================================

/**
 * Parse a ReadableStream of bytes into an Effect Stream of events.
 *
 * This handles:
 * - Buffering partial messages
 * - Message framing and CRC validation
 * - Event type parsing
 */
export const parseEventStream = (
  input: StreamBody,
): Stream.Stream<StreamEvent, EventStreamParseError> => {
  // The body's chunks, read in the caller's fiber
  const chunkStream: Stream.Stream<Uint8Array, EventStreamDecodeError> = Stream.mapError(
    bodyStream(input),
    (e) => new EventStreamDecodeError({ message: `Failed to read from stream: ${e}` }),
  );

  // Process chunks with buffering to extract complete messages
  return Stream.unwrap(
    Effect.gen(function* () {
      // Create a mutable buffer ref
      const bufferRef = yield* Ref.make(new Uint8Array(0));

      return chunkStream.pipe(
        // Append each chunk to the buffer and extract complete messages
        Stream.mapEffect((chunk: Uint8Array) =>
          Effect.gen(function* () {
            // Append chunk to buffer
            const currentBuffer = yield* Ref.get(bufferRef);
            const newBuffer = new Uint8Array(currentBuffer.length + chunk.length);
            newBuffer.set(currentBuffer);
            newBuffer.set(chunk, currentBuffer.length);
            yield* Ref.set(bufferRef, newBuffer);

            // Extract all complete messages
            const events: StreamEvent[] = [];
            let buffer = yield* Ref.get(bufferRef);

            while (true) {
              // Refuse an oversized message as soon as its length arrives,
              // before buffering the rest of it.
              if (buffer.length >= 4) {
                const announced = new DataView(
                  buffer.buffer,
                  buffer.byteOffset,
                  buffer.byteLength,
                ).getUint32(0, false);
                if (announced < MIN_MESSAGE_LENGTH) {
                  return yield* new EventStreamDecodeError({
                    message: `Message length ${announced} is below the ${MIN_MESSAGE_LENGTH}-byte minimum`,
                  });
                }
                if (announced > MAX_MESSAGE_LENGTH) {
                  return yield* new EventStreamDecodeError({
                    message: `Message length ${announced} is over the ${MAX_MESSAGE_LENGTH}-byte maximum`,
                  });
                }
              }
              const messageLength = getMessageLength(buffer);
              if (messageLength === 0) {
                break;
              }

              // Extract and decode the message
              const messageData = buffer.subarray(0, messageLength);
              const [message] = yield* decodeMessage(messageData);

              // Parse the message into a typed event
              const event = yield* parseEvent(message);
              events.push(event);

              // Remove processed message from buffer
              buffer = buffer.subarray(messageLength);
            }

            // Update buffer with remaining data
            yield* Ref.set(bufferRef, buffer);

            return events;
          }),
        ),
        // Flatten the arrays of events
        Stream.flatMap((events) => Stream.fromIterable(events)),
        // Add finalizer to check for incomplete data
        Stream.concat(
          Stream.unwrap(
            Effect.gen(function* () {
              const remainingBuffer = yield* Ref.get(bufferRef);
              if (remainingBuffer.length > 0) {
                return Stream.fail(
                  new EventStreamDecodeError({
                    message: `Stream ended with ${remainingBuffer.length} bytes of incomplete message data`,
                  }),
                );
              }
              return Stream.empty;
            }),
          ),
        ),
      );
    }),
  );
};

// ============================================================================
// Event Stream to Union Transformation
// ============================================================================

/**
 * Parsed event in tagged union format: { EventType: payload }
 */
export type ParsedEvent = Record<string, unknown>;

/**
 * Payload parser function - protocol-specific (JSON, XML, etc.)
 */
export type PayloadParser = (payload: Uint8Array) => unknown;

/**
 * Raw text payload parser - returns payload as { payload: string }
 * Useful when caller wants to handle parsing themselves
 */
export const rawPayloadParser: PayloadParser = (payload: Uint8Array) => {
  const text = new TextDecoder().decode(payload);
  return text ? { payload: text } : {};
};

/**
 * Default JSON payload parser
 */
export const jsonPayloadParser: PayloadParser = (payload: Uint8Array) => {
  const text = new TextDecoder().decode(payload);
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    // If payload isn't valid JSON, return as raw text
    return { payload: text };
  }
};

/**
 * Transform a stream of StreamEvents into typed union members.
 *
 * Converts internal event types to the Smithy union format:
 * - MessageEvent -> { eventType: parsedPayload }
 * - ExceptionEvent -> { exceptionType: parsedPayload }
 * - ErrorEvent -> { UnmodeledError: { errorCode, errorMessage } }
 *
 * @param eventStream - Stream of raw StreamEvents from parseEventStream
 * @param payloadParser - Function to parse the payload bytes (default: JSON)
 */
export const transformEventStreamToUnion = (
  eventStream: Stream.Stream<StreamEvent, EventStreamParseError>,
  payloadParser: PayloadParser = jsonPayloadParser,
  eventPayloadMap?: Record<string, string>,
): Stream.Stream<ParsedEvent, EventStreamParseError> =>
  eventStream.pipe(
    Stream.map((streamEvent) => {
      if (streamEvent._tag === "MessageEvent") {
        // Normal message event - parse payload and wrap in tagged union
        const eventType = streamEvent.eventType;
        // Smithy `eventPayload` member: the raw wire payload IS that single
        // member's value (a blob), not a JSON document of the event struct.
        // Bind the bytes to the member in wire (base64) form so the event
        // schema decode produces the generated type (Uint8Array / Redacted).
        const payloadMember = eventPayloadMap?.[eventType];
        if (payloadMember !== undefined) {
          return {
            [eventType]: {
              // The base64 wire form that blob schemas decode from.
              [payloadMember]: toBase64(streamEvent.payload),
            },
          };
        }
        const payload = payloadParser(streamEvent.payload);
        return { [eventType]: payload };
      } else if (streamEvent._tag === "ExceptionEvent") {
        // Modeled exception - parse payload and wrap in tagged union
        const errorType = streamEvent.exceptionType;
        const payload = payloadParser(streamEvent.payload);
        return { [errorType]: payload };
      } else {
        // ErrorEvent - unmodeled error, use standard structure
        return {
          UnmodeledError: {
            errorCode: streamEvent.errorCode,
            errorMessage: streamEvent.errorMessage,
          },
        };
      }
    }),
  );

/**
 * Decode each parsed union event through the operation's event schema (the
 * Smithy union of event types). The payload parser alone only produces plain
 * JSON/XML values -- member transformations declared on the schema never run,
 * so blob members stay base64 strings (instead of `Uint8Array` /
 * `Redacted<Uint8Array>` for sensitive blobs) and timestamps stay numbers.
 * Running the schema decode makes the runtime values match the generated
 * types (e.g. Bedrock `InvokeModelWithResponseStream`'s `chunk.bytes`).
 *
 * An event that matches no member of the union (`UnmodeledError`, an event
 * type newer than the schema) is passed through raw in every mode. A modeled
 * event that fails to decode goes through the lenient decode in lenient mode,
 * so its sensitive members stay `Redacted`, and ends the stream with
 * {@link EventParseError} in the validating modes (`ResponseValidation`,
 * read from the consuming fiber), whose message leaves out the value it found
 * when the union can hold a secret.
 */
export const decodeEventStreamUnion = (
  eventStream: Stream.Stream<ParsedEvent, EventStreamParseError>,
  eventSchema: Schema.Schema<unknown> | undefined,
): Stream.Stream<ParsedEvent, EventStreamParseError> => {
  if (!eventSchema) return eventStream;
  const ast = eventSchema.ast as any;
  const lenient = Stream.map(eventStream, (event) => {
    try {
      // oxlint-disable-next-line distilled/or-throw -- a plain try: Effect.try would add an Effect step to every event
      return decodeOrThrow(ast, event, true) as ParsedEvent;
    } catch {
      // oxlint-disable-next-line distilled/or-throw -- lenient: it keeps a value that does not fit as read, and throws nothing
      return fitsWire(ast, event) ? (decodeOrThrow(ast, event) as ParsedEvent) : event;
    }
  });
  return Stream.unwrap(
    Effect.map(Effect.context<never>(), (context) =>
      Context.get(context, ResponseValidation) === "lenient"
        ? lenient
        : Stream.mapEffect(eventStream, (event) => {
            try {
              // oxlint-disable-next-line distilled/or-throw -- a plain try: Effect.try would add an Effect step to every event
              return Effect.succeed(decodeOrThrow(ast, event, true) as ParsedEvent);
            } catch (error) {
              return fitsWire(ast, event)
                ? Effect.fail(
                    new EventParseError({
                      message: `Event does not match its schema: ${decodeFailure(error, holdsSensitive(ast))}`,
                    }),
                  )
                : Effect.succeed(event);
            }
          }),
    ),
  );
};

/**
 * Parse a ReadableStream of bytes into a Stream of typed union events.
 *
 * This is the high-level API that combines:
 * 1. parseEventStream - decode wire format to StreamEvents
 * 2. transformEventStreamToUnion - convert to typed union members
 * 3. decodeEventStreamUnion - run the event schema so runtime values match
 *    the generated types (blobs -> Uint8Array, sensitive blobs -> Redacted)
 *
 * @param input - ReadableStream of event stream bytes
 * @param payloadParser - Function to parse event payloads (default: JSON)
 * @param eventSchema - The Smithy union schema for the stream's events
 */
export const parseEventStreamToUnion = (
  input: StreamBody,
  payloadParser: PayloadParser = jsonPayloadParser,
  eventSchema?: Schema.Schema<unknown>,
  eventPayloadMap?: Record<string, string>,
): Stream.Stream<ParsedEvent, EventStreamParseError> =>
  decodeEventStreamUnion(
    transformEventStreamToUnion(parseEventStream(input), payloadParser, eventPayloadMap),
    eventSchema,
  );
