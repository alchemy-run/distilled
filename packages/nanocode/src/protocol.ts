import * as API from "@distilled.cloud/core/api";
import type { Protocol } from "@distilled.cloud/core/protocol";
import { redactPlain } from "@distilled.cloud/core/sensitive";
import * as Sse from "@distilled.cloud/core/sse";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Request from "effect/http/HttpClientRequest";
import type { HttpClientResponse } from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import type * as Redacted from "effect/Redacted";
import * as S from "effect/Schema";
import * as Stream from "effect/Stream";
import { type NanocodeOpError, parseError, protocolError, serviceError } from "./errors.ts";

export interface Config {
  readonly baseUrl: string;
  readonly token?: Redacted.Redacted<string>;
}
export class Credentials extends Context.Service<Credentials, Effect.Effect<Config>>()(
  "@distilled.cloud/nanocode/Credentials",
) {
  static fromConfig = (config: Config) => Layer.succeed(Credentials, Effect.succeed(config));
}

interface Route {
  readonly method: "GET" | "POST";
  readonly path: readonly string[];
  readonly query?: Record<string, string | undefined>;
  readonly body?: unknown;
  readonly live?: boolean;
  readonly upgrade?: boolean;
}
function segmentOrThrow(value: string) {
  if (!value || value === "." || value === ".." || value.includes("\0"))
    throw new TypeError("Invalid Nanocode path component");
  return encodeURIComponent(value);
}

export const encode = (route: Route) =>
  Effect.gen(function* () {
    const { baseUrl, token } = yield* Effect.flatten(Credentials);
    const { method, path, query, body, live, upgrade } = yield* Effect.try({
      try: () => {
        return { ...route, path: route.path.map(segmentOrThrow).join("/") };
      },
      catch: protocolError,
    });
    let request = Request.make(method)(baseUrl.replace(/\/+$/, "") + "/sessions/" + path);
    if (query) request = Request.setUrlParams(request, query);
    if (token) request = Request.bearerToken(request, token);
    if (upgrade)
      request = Request.setHeaders(request, {
        upgrade: "websocket",
        "nanocode-wire": "zstd-stream",
      });
    request = Request.setHeader(request, "accept", live ? "text/event-stream" : "application/json");
    if (body instanceof Uint8Array)
      return Request.bodyUint8Array(request, body, "application/octet-stream");
    if (body === undefined) return request;
    return yield* Request.bodyJson(request, body).pipe(Effect.mapError(protocolError));
  });

type Codec = S.Codec<unknown, unknown, never, never>;
const json = <A extends Codec>(schema: A, response: HttpClientResponse) =>
  response.json.pipe(
    Effect.mapError((cause) => parseError(cause)),
    Effect.flatMap((body) =>
      S.decodeUnknownEffect(schema)(body).pipe(
        Effect.mapError((cause) =>
          parseError(redactPlain(schema.ast, cause), redactPlain(schema.ast, body)),
        ),
      ),
    ),
  );

export function operation<I extends Codec, O extends Codec>(
  operationName: string,
  input: I,
  output: O,
  route: (value: I["Type"]) => Route,
  read: (response: HttpClientResponse) => Effect.Effect<O["Type"], NanocodeOpError> = (response) =>
    json(output, response),
) {
  const protocol: Protocol<NanocodeOpError, Credentials> = {
    encode: ({ input: value }) =>
      S.decodeUnknownEffect(input)(value).pipe(
        Effect.mapError(protocolError),
        Effect.flatMap((data) => encode(route(data))),
      ),
    decode: ({ response }) =>
      response.status >= 200 && response.status < 300
        ? read(response)
        : response.text.pipe(
            Effect.mapError(protocolError),
            Effect.flatMap((body) =>
              Effect.fail(serviceError(response.status, body, response.headers)),
            ),
          ),
  };
  return API.make(() => ({ operationName, input, output, protocol }));
}

export const bytes = (response: HttpClientResponse) =>
  response.arrayBuffer.pipe(
    Effect.map((buffer) => new Uint8Array(buffer)),
    Effect.mapError(protocolError),
  );

const Failure = S.Struct({ status: S.Number, body: S.String });
const Frame = S.Struct({ event: S.String, data: S.Unknown, id: S.optional(S.String) });
export type Frame = typeof Frame.Type;
const framing = Sse.make({ envelope: true, error: ["error"] });
const failure = S.decodeUnknownOption(Failure);
export const Frames = S.declare<Stream.Stream<Frame, NanocodeOpError>>(
  (value): value is Stream.Stream<Frame, NanocodeOpError> => Stream.isStream(value),
);
export const frames = (response: HttpClientResponse) => {
  if (!response.headers["content-type"]?.includes("text/event-stream"))
    return Effect.fail(parseError("Expected text/event-stream"));
  const events = framing.stream<NanocodeOpError, never>(
    Effect.succeed({
      body: response.stream.pipe(Stream.mapError(protocolError)),
      item: Effect.succeed,
      invalid: parseError,
      error: (json: unknown, text: string) => {
        const result = failure(json);
        return result._tag === "Some"
          ? serviceError(result.value.status, result.value.body)
          : parseError(text);
      },
    }),
  );
  return Effect.succeed(
    events.pipe(
      Stream.mapEffect((value) =>
        S.decodeUnknownEffect(Frame)(value).pipe(
          Effect.mapError((cause) => parseError(cause, value)),
        ),
      ),
    ),
  );
};
export const streamTurnResponse = (report: Codec) => (response: HttpClientResponse) =>
  response.headers["content-type"]?.includes("text/event-stream")
    ? frames(response)
    : json(report, response).pipe(Effect.map((data) => Stream.make({ event: "report", data })));
