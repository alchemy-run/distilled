import type { StreamFraming } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Stream from "effect/Stream";

const contentType = "application/connect+json";
const headerSize = 5;
const endFlag = 2;
const maxMessageSize = 32 * 1024 * 1024;
const decoder = new TextDecoder("utf-8", { fatal: true });
const statusByCode = new Map([
  ["canceled", 499],
  ["unknown", 500],
  ["invalid_argument", 400],
  ["deadline_exceeded", 504],
  ["not_found", 404],
  ["already_exists", 409],
  ["permission_denied", 403],
  ["resource_exhausted", 429],
  ["failed_precondition", 400],
  ["aborted", 409],
  ["out_of_range", 400],
  ["unimplemented", 501],
  ["internal", 500],
  ["unavailable", 503],
  ["data_loss", 500],
  ["unauthenticated", 401],
]);

interface Frame {
  readonly flags: number;
  readonly text: string;
  readonly value: unknown;
}

const frameDecoder = () => {
  const header = new Uint8Array(headerSize);
  let headerOffset = 0;
  let body: Uint8Array | undefined;
  let bodyOffset = 0;
  let ended = false;

  return {
    *feed(chunk: Uint8Array): Generator<Frame, void> {
      let offset = 0;
      while (offset < chunk.length) {
        if (ended) throw new Error("Bytes after the Connect end-stream envelope");
        if (!body) {
          const count = Math.min(headerSize - headerOffset, chunk.length - offset);
          header.set(chunk.subarray(offset, offset + count), headerOffset);
          headerOffset += count;
          offset += count;
          if (headerOffset < headerSize) break;
          const flags = header[0];
          const size = new DataView(header.buffer).getUint32(1);
          if ((flags !== 0 && flags !== endFlag) || size > maxMessageSize) {
            throw new Error("Unsupported Connect envelope");
          }
          body = new Uint8Array(size);
        }
        const count = Math.min(body.length - bodyOffset, chunk.length - offset);
        body.set(chunk.subarray(offset, offset + count), bodyOffset);
        bodyOffset += count;
        offset += count;
        if (bodyOffset === body.length) {
          const text = decoder.decode(body);
          const flags = header[0]!;
          const value: unknown = JSON.parse(text);
          ended = flags === endFlag;
          headerOffset = 0;
          bodyOffset = 0;
          body = undefined;
          yield { flags, text, value };
        }
      }
    },
    ended: () => ended,
  };
};

export const connectStream: StreamFraming = {
  request(request) {
    const body = request.body;
    if (body._tag !== "Uint8Array") return request;
    const bytes = new Uint8Array(headerSize + body.body.length);
    new DataView(bytes.buffer).setUint32(1, body.body.length);
    bytes.set(body.body, headerSize);
    return HttpClientRequest.bodyUint8Array(request, bytes, contentType);
  },
  // The protocol collects a plain call from the same binary reader as .stream().
  collect: () => undefined,
  stream: (open) =>
    Stream.unwrap(
      open.pipe(
        Effect.map((response) => {
          const type = response.headers["content-type"]?.split(";", 1)[0]?.trim();
          if (type !== contentType)
            return Stream.fail(response.invalid("Unexpected Connect streaming content type"));
          const decoder = frameDecoder();
          const frames = response.body.pipe(
            Stream.flatMap((chunk) =>
              Stream.unfold(decoder.feed(chunk), (frames) =>
                Effect.try({
                  try: () => {
                    const frame = frames.next();
                    return frame.done ? undefined : ([frame.value, frames] as const);
                  },
                  catch: () => response.invalid("Invalid Connect stream envelope"),
                }),
              ),
            ),
            Stream.flatMap((frame) => {
              if (frame.flags !== endFlag)
                return Stream.fromEffect(response.item(frame.value, frame.text));
              if (
                frame.value === null ||
                typeof frame.value !== "object" ||
                Array.isArray(frame.value)
              ) {
                return Stream.fail(response.invalid("Invalid Connect end-stream envelope"));
              }
              if (!("error" in frame.value)) return Stream.empty;
              const error = frame.value.error;
              if (error === null || typeof error !== "object" || !hasErrorCode(error)) {
                return Stream.fail(response.invalid("Invalid Connect end-stream error"));
              }
              return Stream.fromEffect(
                response.failure(statusByCode.get(error.code) ?? 500, JSON.stringify(error)),
              );
            }),
          );
          const requireEnd = Stream.unwrap(
            Effect.sync(() =>
              decoder.ended()
                ? Stream.empty
                : Stream.fail(response.invalid("Missing Connect end-stream envelope")),
            ),
          );
          return Stream.concat(frames, requireEnd);
        }),
      ),
    ),
};

const hasErrorCode = (error: object): error is { code: string } =>
  "code" in error && typeof error.code === "string" && error.code.length > 0;
