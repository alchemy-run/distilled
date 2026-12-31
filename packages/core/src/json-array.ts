/**
 * JSON array framing for REST server-streaming operations: the body is one
 * JSON array, `[{...}, {...}, ...]`, and each element is one frame. Google's REST
 * endpoints answer a gRPC server-streaming method this way. It is the
 * `framing` config of an operation (see `StreamFraming` in
 * core/protocol-rest).
 *
 * The array is read as its bytes arrive: an element is emitted as soon as it
 * closes, decoded as one frame, so a caller never holds the whole body. A
 * body that is not one JSON array fails with the SDK's parse error; an empty
 * body is an empty stream. Only programs that call such an operation bundle
 * this module and `effect/Stream`.
 */

import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import type { StreamFraming } from "./protocol-rest.ts";

/** The text as JSON, or `undefined` when it is not JSON. */
const parse = (text: string): { readonly json: unknown } | undefined => {
  try {
    return { json: JSON.parse(text) };
  } catch {
    return undefined;
  }
};

const isSpace = (c: string): boolean => c === " " || c === "\n" || c === "\r" || c === "\t";

/** Why the body is not one JSON array, for the parse error. */
interface Malformed {
  readonly malformed: string;
}

/**
 * Splits the text of one JSON array, fed in chunks, into the text of its
 * elements. It tracks only strings and nesting: each element is checked as
 * JSON when it is decoded.
 */
export const makeSplitter = () => {
  let phase: "before" | "inside" | "after" = "before";
  /** Nesting inside the current element: 0 between elements and in a scalar. */
  let depth = 0;
  let inString = false;
  let escaped = false;
  /** The current element's text from earlier chunks. */
  let carry = "";
  let inElement = false;
  /** The current element is a string or container that has closed. */
  let closed = false;
  /** An element must follow: after `[` or `,`. */
  let needElement = true;
  let afterComma = false;

  const feed = (chunk: string): ReadonlyArray<string> | Malformed => {
    const out: string[] = [];
    let from = 0;
    const end = (i: number): string => {
      const text = (carry + chunk.slice(from, i)).trim();
      carry = "";
      inElement = false;
      closed = false;
      return text;
    };
    for (let i = 0; i < chunk.length; i++) {
      const c = chunk[i]!;
      if (phase === "before") {
        if (isSpace(c)) continue;
        if (c !== "[") return { malformed: `the body starts with "${c}", not [` };
        phase = "inside";
        continue;
      }
      if (phase === "after") {
        if (isSpace(c)) continue;
        return { malformed: `text after the closing ]: "${c}"` };
      }
      if (inString) {
        if (escaped) escaped = false;
        else if (c === "\\") escaped = true;
        else if (c === '"') {
          inString = false;
          closed = depth === 0;
        }
        continue;
      }
      if (depth > 0) {
        if (c === '"') inString = true;
        else if (c === "{" || c === "[") depth++;
        else if (c === "}" || c === "]") closed = --depth === 0;
        continue;
      }
      // Between elements, or in a scalar element.
      if (c === "," || c === "]") {
        if (inElement) out.push(end(i));
        else if (c === "," || afterComma) return { malformed: `an empty element before ${c}` };
        if (c === "]") phase = "after";
        needElement = c === ",";
        afterComma = c === ",";
        continue;
      }
      if (isSpace(c)) continue;
      if (closed) return { malformed: `no , between two elements` };
      if (!inElement) {
        if (!needElement) return { malformed: `no , between two elements` };
        inElement = true;
        needElement = false;
        afterComma = false;
        from = i;
      }
      if (c === '"') inString = true;
      else if (c === "{" || c === "[") depth++;
      else if (c === "}") return { malformed: "an unmatched }" };
    }
    if (inElement) {
      carry += chunk.slice(from);
      from = chunk.length;
    }
    return out;
  };

  /** Why the body ended before its array did, or `undefined` when it is whole (or empty). */
  const finish = (sawAny: boolean): string | undefined =>
    phase === "after" || (phase === "before" && !sawAny) ? undefined : "the array never closes";

  return { feed, finish };
};

export const jsonArray: StreamFraming = {
  mediaType: "application/json",
  stream: (open) =>
    Stream.unwrap(
      Effect.map(open, ({ body, item, invalid }) =>
        Stream.suspend(() => {
          const splitter = makeSplitter();
          let sawAny = false;
          return body.pipe(
            Stream.decodeText(),
            Stream.mapEffect((chunk) => {
              if (chunk.trim().length > 0) sawAny = true;
              const split = splitter.feed(chunk);
              return "malformed" in split
                ? Effect.fail(invalid(split.malformed))
                : Effect.succeed(split);
            }),
            Stream.flattenIterable,
            Stream.mapEffect((text) => {
              const parsed = parse(text);
              return parsed === undefined ? Effect.fail(invalid(text)) : item(parsed.json, text);
            }),
            Stream.concat(
              Stream.suspend(() => {
                const unfinished = splitter.finish(sawAny);
                return unfinished === undefined ? Stream.empty : Stream.fail(invalid(unfinished));
              }),
            ),
          );
        }),
      ),
    ),
};
