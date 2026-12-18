/**
 * @example
 * ```ts
 * import * as Nanocode from "@distilled.cloud/nanocode";
 * import * as Effect from "effect/Effect";
 * import * as FetchHttpClient from "effect/http/FetchHttpClient";
 * import * as Layer from "effect/Layer";
 * import * as Redacted from "effect/Redacted";
 *
 * const Live = Layer.mergeAll(
 *   FetchHttpClient.layer,
 *   Nanocode.Credentials.fromConfig({
 *     baseUrl: process.env.NANOCODE_URL!,
 *     token: Redacted.make(process.env.NANOCODE_TOKEN!),
 *   }),
 * );
 *
 * const program = Nanocode.getTurn({ session: "one/two", requestId: "first" });
 * const report = await program.pipe(Effect.provide(Live), Effect.runPromise);
 * console.log(report.status);
 * ```
 */

export {
  Conflict,
  RunnerLeaseMoved,
  SteeringUnavailable,
  Forbidden,
  NotFound,
  ServiceUnavailable,
  Unauthorized,
  NanocodeProtocolError,
  NanocodeParseError,
  UnknownNanocodeError,
  type NanocodeOpError,
} from "./errors.ts";
import { SensitiveValue } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import * as Request from "effect/http/HttpClientRequest";
import * as S from "effect/Schema";
import { protocolError } from "./errors.ts";
import { encode, bytes, frames, Frames, operation, streamTurnResponse } from "./protocol.ts";
export { Credentials, type Config, type Frame } from "./protocol.ts";

const Session = S.Struct({ session: S.String });
const Turn = S.Struct({ ...Session.fields, requestId: S.String });
const Cursor = S.Struct({ ...Session.fields, after: S.optional(S.Number) });
const Model = S.Struct({
  provider: S.String,
  model: S.String,
  payer: S.optional(S.Literals(["deployment", "wallet", "plan"])),
  hand: S.optional(S.String),
});
export const TurnBody = S.Struct({
  ...Model.fields,
  request_id: S.String,
  prompt: S.String,
  thinking: S.optional(S.Literals(["none", "low", "medium", "high", "xhigh", "max"])),
  web_search: S.optional(S.Boolean),
  images: S.optional(S.Array(S.String)),
  steer: S.optional(S.Boolean),
  project_instructions: S.optional(S.String),
  claude_orchestration: S.optional(S.Literals(["direct", "code_mode"])),
  codex_orchestration: S.optional(S.Literals(["direct", "code_mode", "jobs"])),
});
const Submission = S.Struct({ ...Cursor.fields, body: TurnBody });
const extra = S.Record(S.String, S.Unknown);
export const TurnReport = S.StructWithRest(
  S.Struct({
    request_id: S.String,
    status: S.String,
    ok: S.optional(
      S.NullOr(S.StructWithRest(S.Struct({ message: S.optional(S.String) }), [extra])),
    ),
  }),
  [extra],
);
export const LoggedEvent = S.Struct({
  seq: S.Number,
  request_id: S.NullOr(S.String),
  created_at: S.Number,
  event: S.Unknown,
});
export const LogPage = S.Struct({
  events: S.Array(LoggedEvent),
  has_more: S.Boolean,
  next_cursor: S.Number,
});
const metrics = S.StructWithRest(S.Struct({ object_id: S.String, attached_hands: S.Number }), [
  extra,
]);
const directory = S.Struct({
  path: S.String,
  entries: S.Array(S.Struct({ kind: S.String, name: S.String, mtime: S.Number, size: S.Number })),
});
const file = S.Struct({ path: S.String, type: S.String, name: S.String, size: S.Number });
const hands = S.Struct({
  hands: S.Array(S.Struct({ connection: S.String, name: S.String })),
  tools_only: S.Boolean,
});
const hand = S.Struct({ token: S.RedactedFromValue(S.String).pipe(SensitiveValue()) });
const cursor = (after = 0) => ({ live: "1", after: String(after) });
const fileParts = (path: string) =>
  path === "" || path === "/" ? [] : path.replace(/^\//, "").split("/");
const turn = ({ session, requestId }: typeof Turn.Type) => [session, "turns", requestId];

export const getSession = operation("GetSession", Session, metrics, ({ session }) => ({
  method: "GET",
  path: [session],
}));
export const warmSession = operation(
  "WarmSession",
  S.Struct({ ...Session.fields, body: Model }),
  S.Void,
  ({ session, body }) => ({ method: "POST", path: [session, "warm"], body }),
  () => Effect.void,
);
export const createTurn = operation("CreateTurn", Submission, TurnReport, ({ session, body }) => ({
  method: "POST",
  path: [session, "turns"],
  body,
}));
export const streamTurn = operation(
  "StreamTurn",
  Submission,
  Frames,
  ({ session, body, after }) => ({
    method: "POST",
    path: [session, "turns"],
    query: cursor(after),
    body,
    live: true,
  }),
  streamTurnResponse(TurnReport),
);
export const getTurn = operation("GetTurn", Turn, TurnReport, (input) => ({
  method: "GET",
  path: turn(input),
}));
export const cancelTurn = operation("CancelTurn", Turn, TurnReport, (input) => ({
  method: "POST",
  path: [...turn(input), "cancel"],
}));
export const listEvents = operation("ListEvents", Cursor, LogPage, ({ session, after }) => ({
  method: "GET",
  path: [session, "events"],
  query: { after: String(after ?? 0) },
}));
export const streamEvents = operation(
  "StreamEvents",
  Cursor,
  Frames,
  ({ session, after }) => ({
    method: "GET",
    path: [session, "events"],
    query: cursor(after),
    live: true,
  }),
  frames,
);
export const uploadFile = operation(
  "UploadFile",
  S.Struct({
    ...Session.fields,
    name: S.String,
    replace: S.optional(S.Boolean),
    body: S.Uint8Array,
  }),
  file,
  ({ session, name, replace, body }) => ({
    method: "POST",
    path: [session, "files"],
    query: replace ? { name, replace: "1" } : { name },
    body,
  }),
);
export const listFiles = operation(
  "ListFiles",
  S.Struct({ ...Session.fields, path: S.optional(S.String) }),
  directory,
  ({ session, path }) => ({
    method: "GET",
    path: [session, "files", ...fileParts(path ?? "")],
    query: { list: "" },
  }),
);
export const getFile = operation(
  "GetFile",
  S.Struct({ ...Session.fields, path: S.String }),
  S.Uint8Array,
  ({ session, path }) => ({ method: "GET", path: [session, "files", ...fileParts(path)] }),
  bytes,
);
export const getBlob = operation(
  "GetBlob",
  S.Struct({ ...Session.fields, digest: S.String }),
  S.Uint8Array,
  ({ session, digest }) => ({ method: "GET", path: [session, "blobs", digest] }),
  bytes,
);
export const createHand = operation("CreateHand", Session, hand, ({ session }) => ({
  method: "POST",
  path: [session, "hands"],
}));
export const listHands = operation("ListHands", Session, hands, ({ session }) => ({
  method: "GET",
  path: [session, "hands"],
}));
/** Supply a host that preserves the upgraded socket. The caller owns its lifetime. */
export const attachHand = <A, E, R>(
  { session, name }: { session: string; name?: string },
  upgrade: (request: globalThis.Request) => Effect.Effect<A, E, R>,
) =>
  encode({
    method: "GET",
    path: name === undefined ? [session, "hands"] : [session, "hands", name],
    upgrade: true,
  }).pipe(
    Effect.flatMap((req) => Request.toWeb(req).pipe(Effect.mapError(protocolError))),
    Effect.flatMap(upgrade),
  );
