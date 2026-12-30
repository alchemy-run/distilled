/**
 * Structure-member analysis for the SDK generators (dev-time only).
 *
 * The TS-facing name policy is the provider's (cloudflare camelCases wire
 * names, AWS keeps them) — supplied as `nameFn`. Wire-name resolution from
 * the smithy HTTP binding traits is generic smithy semantics.
 */

import { oneLine } from "./naming.ts";

/**
 * Structure-level marker: the object also carries keys it does not declare
 * (OpenAPI `additionalProperties` next to `properties`). The generator adds
 * `[key: string]: unknown` to the interface and an `unknown`-valued index
 * signature to the schema (`S.StructWithRest`).
 */
export const ADDITIONAL_PROPERTIES_TRAIT = "com.distilled.openapi#additionalProperties";

export const OPEN_ENUM_TRAIT = "com.distilled.codegen#openEnum";

/**
 * Smithy 2.0 `@default`: the value a member has when the wire leaves it out.
 * A response always carries such a member (proto3 fields without presence).
 */
export const DEFAULT_TRAIT = "smithy.api#default";

/**
 * Model metadata the proto converter sets for an SDK that reads proto3 JSON:
 * a message leaves out a member with `@default` when it holds that default.
 * The generator then emits the default on the member's schema, and the JSON
 * decode fills it in.
 */
export const PROTO3_JSON_METADATA = "com.distilled.proto#proto3Json";

/**
 * A server-streaming operation (gRPC server streaming, or a REST body
 * framed as NDJSON or SSE), whose output is `{ items }` with one message
 * per item; generated as `API.makeStreaming`, whose call returns the stream.
 * The proto converter sets it to `{}` (the gRPC transport frames the
 * stream). The OpenAPI converter (`serverStreaming`) sets `{ mediaType }`,
 * the media type the response is streamed as (`text/event-stream`), and
 * `envelope: true` when each SSE message is the whole event: the SDK must
 * name a framing for it.
 */
export const SERVER_STREAMING_TRAIT = "com.distilled.grpc#serverStreaming";

/**
 * An operation that streams only when its input asks, e.g. a REST route
 * that answers NDJSON for `stream: true` and JSON otherwise:
 * `{ "input": { "<member>": <value>, … }, "items": "<frame shape id>" }`.
 * The plain call keeps the operation's output and its input type leaves out
 * the `input` members; `.stream()` sets them over the caller's and emits
 * each frame as `items`. Generated as
 * `API.makeStreamable` with `streamInput` and `items` in its config. The
 * OpenAPI converter (`streamWhen`) sets it with the `mediaType` and
 * `envelope` of {@link SERVER_STREAMING_TRAIT}.
 */
export const STREAM_WHEN_TRAIT = "com.distilled.openapi#streamWhen";

/**
 * A gRPC operation whose request is a stream of messages: client streaming,
 * or bidirectional with {@link SERVER_STREAMING_TRAIT} too. Its input is
 * one request message. The proto converter sets it to `{}` under
 * `collectClientStreams`. A bidirectional one is generated as
 * `API.makeBidiStreaming`, whose call takes a stream of inputs; the
 * generator refuses a client-streaming one with a single response.
 */
export const CLIENT_STREAMING_TRAIT = "com.distilled.grpc#clientStreaming";

const streamTraitOf = (
  traits: Record<string, unknown> | undefined,
): { readonly mediaType?: unknown; readonly envelope?: unknown } | undefined =>
  (traits?.[SERVER_STREAMING_TRAIT] ?? traits?.[STREAM_WHEN_TRAIT]) as
    | { mediaType?: unknown; envelope?: unknown }
    | undefined;

/**
 * Whether an SSE stream's messages are whole events, `{ event, data, id? }`
 * (the trait's `envelope`), which the SDK frames with `Sse.make({ envelope:
 * true })`.
 */
export const streamsSseEvents = (traits: Record<string, unknown> | undefined): boolean =>
  streamTraitOf(traits)?.envelope === true;

/** The media type an OpenAPI streaming operation is streamed as, if its trait names one. */
export const streamMediaTypeOf = (
  traits: Record<string, unknown> | undefined,
): string | undefined => {
  const mediaType = streamTraitOf(traits)?.mediaType;
  return typeof mediaType === "string" ? mediaType : undefined;
};

/** The operation's request is a stream of messages (gRPC client or bidirectional streaming). */
export const streamsInput = (traits: Record<string, unknown> | undefined): boolean =>
  traits !== undefined && CLIENT_STREAMING_TRAIT in traits;

/** The operation streams: server streaming, or streaming when its input asks. */
export const streamsOutput = (traits: Record<string, unknown> | undefined): boolean =>
  traits !== undefined && (SERVER_STREAMING_TRAIT in traits || STREAM_WHEN_TRAIT in traits);

export interface MemberBase {
  /** Original smithy member name. */
  readonly name: string;
  /** TS-facing name (per `nameFn`, deduplicated within the structure). */
  readonly tsName: string;
  readonly target: string;
  readonly required: boolean;
  readonly doc: string | undefined;
  readonly traits: Record<string, any>;
}

/**
 * Base analysis of a structure's members: TS naming (with collision
 * dedup — a clashing name falls back to the original, then a numeric
 * suffix), required-ness, and one-line docs. Binding classification and
 * anything provider-specific layer on top via `traits`.
 */
export const memberBases = (
  def: any,
  nameFn: (memberName: string) => string = (n) => n,
): MemberBase[] => {
  const used = new Set<string>();
  return Object.entries(def.members ?? {}).map(([mn, m]: [string, any]) => {
    const traits = m.traits ?? {};
    let tsName = nameFn(mn);
    if (used.has(tsName)) tsName = mn;
    let k = 2;
    while (used.has(tsName)) tsName = `${nameFn(mn)}${k++}`;
    used.add(tsName);
    return {
      name: mn,
      tsName,
      target: m.target,
      required: "smithy.api#required" in traits,
      doc: oneLine(traits["smithy.api#documentation"]),
      traits,
    };
  });
};

/**
 * The wire name a bound member serializes under, per the smithy HTTP
 * binding traits: labels use the member name (URI placeholders), query and
 * header use the trait value when it's a non-empty string, everything else
 * uses `jsonName` when present.
 */
export const smithyWireName = (
  traits: Record<string, any>,
  memberName: string,
  binding: "label" | "query" | "header" | "other",
): string => {
  if (binding === "label") return memberName;
  if (binding === "query") {
    const v = traits["smithy.api#httpQuery"];
    return typeof v === "string" && v ? v : memberName;
  }
  if (binding === "header") {
    const v = traits["smithy.api#httpHeader"];
    return typeof v === "string" && v ? v : memberName;
  }
  return traits["smithy.api#jsonName"] ?? memberName;
};
