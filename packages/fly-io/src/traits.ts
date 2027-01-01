/**
 * Fly.io SDK trait surface -- hand-written.
 *
 * Re-exports the generic protocol traits from core so generated operations
 * import everything from one place. REST services use the bare-payload and
 * sensitive-value traits.
 */

export {
  Body,
  Header,
  IdempotencyToken,
  Query,
  Label,
  Http,
  ResponseCode,
  HttpBody,
  FormDataFile,
  KeyDictionary,
  UnionCases,
  applyErrorMatchers,
  getErrorMatchers,
  type HttpTrait,
  type ErrorMatcher,
  bodySymbol,
  headerSymbol,
  querySymbol,
  labelSymbol,
  httpSymbol,
  responseCodeSymbol,
  httpBodySymbol,
  formDataFileSymbol,
  keyDictionarySymbol,
  unionCasesSymbol,
  errorMatchersSymbol,
} from "@distilled.cloud/core/trait";

export {
  BinaryResponse,
  RawResponse,
  RawResponseRoot,
  SensitiveValue,
  rawResponseSymbol,
  rawResponseRootSymbol,
  sensitiveValueSymbol,
} from "@distilled.cloud/core/protocol-rest";

export { execFrames } from "./exec-frames.ts";

import type { StreamFraming } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";

const nonEmptyLine = (line: string): boolean => line.trim().length > 0;

const parseJsonLine = (line: string): { readonly json: unknown } | undefined => {
  try {
    return { json: JSON.parse(line) };
  } catch {
    return undefined;
  }
};

const isSpritesErrorEvent = (json: unknown): boolean =>
  json !== null &&
  typeof json === "object" &&
  (json as { readonly type?: unknown }).type === "error";

const isNdjsonContentType = (contentType: string | undefined): boolean =>
  contentType?.split(";")[0]?.trim().toLowerCase() === "application/x-ndjson";

/**
 * Newline-delimited JSON (`application/x-ndjson`) framing for Sprites 2.0
 * streaming operations. Each non-empty line is one JSON frame; a frame with
 * `{ "type": "error", ... }` (such as HTTP 200 error events on
 * `POST`/`DELETE /v1/service-grants`) fails the stream through the protocol's
 * error envelope instead of yielding a silent success frame.
 */
export const spritesNdjson: StreamFraming = {
  mediaType: "application/x-ndjson",
  collect: (text, contentType) => {
    if (!isNdjsonContentType(contentType)) return undefined;
    const items: unknown[] = [];
    for (const line of text.split(/\r?\n/)) {
      if (!nonEmptyLine(line)) continue;
      const parsed = parseJsonLine(line);
      if (parsed === undefined || isSpritesErrorEvent(parsed.json)) {
        return { json: undefined, nonJson: true };
      }
      items.push(parsed.json);
    }
    return { json: { items }, nonJson: false };
  },
  stream: (open) =>
    Stream.unwrap(
      Effect.map(open, ({ body, item, invalid, error }) =>
        body.pipe(
          Stream.decodeText(),
          Stream.splitLines,
          Stream.filter(nonEmptyLine),
          Stream.mapEffect((line) => {
            const parsed = parseJsonLine(line);
            if (parsed === undefined) return Effect.fail(invalid(line));
            if (isSpritesErrorEvent(parsed.json)) return Effect.fail(error(parsed.json, line));
            return item(parsed.json, line);
          }),
        ),
      ),
    ),
};
