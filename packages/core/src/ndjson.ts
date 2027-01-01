/**
 * Newline-delimited JSON (`application/x-ndjson`) framing for REST
 * server-streaming operations: the `framing` config of an
 * `API.makeStreaming` operation (see `StreamFraming` in core/protocol-rest).
 *
 * Each non-empty line is one frame. The operation's stream emits each line
 * as the server writes it, decoded as one element of the output's `items`.
 * A line that is not JSON, or that is longer than the `MaxMessageBytes` layer
 * allows (100 MiB by default, see core/max-message-bytes), fails with the
 * SDK's parse error. Only programs that call such an
 * operation bundle this module and `effect/Stream`.
 */

import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { capLines } from "./line-cap.ts";
import type { StreamFraming } from "./protocol-rest.ts";

const nonEmpty = (line: string): boolean => line.trim().length > 0;

/** The line as JSON, or `undefined` when it is not JSON. */
const parse = (line: string): { readonly json: unknown } | undefined => {
  try {
    return { json: JSON.parse(line) };
  } catch {
    return undefined;
  }
};

export const ndjson: StreamFraming = {
  mediaType: "application/x-ndjson",
  stream: (open) =>
    Stream.unwrap(
      Effect.withFiber((fiber) =>
        Effect.map(open, ({ body, item, invalid }) =>
          body.pipe(
            capLines(fiber.context, invalid),
            Stream.decodeText(),
            Stream.splitLines,
            Stream.filter(nonEmpty),
            Stream.mapEffect((line) => {
              const parsed = parse(line);
              return parsed === undefined ? Effect.fail(invalid(line)) : item(parsed.json, line);
            }),
          ),
        ),
      ),
    ),
};
