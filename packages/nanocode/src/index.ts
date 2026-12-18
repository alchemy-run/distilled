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
const Thinking = S.Literals(["none", "low", "medium", "high", "xhigh", "max"]);
export const TurnBody = S.Struct({
  ...Model.fields,
  request_id: S.String,
  prompt: S.String,
  thinking: S.optional(Thinking),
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
const PositiveInt = S.Int.check(S.isGreaterThan(0));
const Subagent = S.Struct({ ...Session.fields, agentId: PositiveInt });
const Page = S.Struct({
  after: S.optional(S.Int.check(S.isGreaterThanOrEqualTo(0))),
  limit: S.optional(PositiveInt),
});
const Question = S.String.check(S.isPattern(/\S/));
export const SideAnswer = S.Struct({ text: S.String, usage: S.NullOr(extra) });
export const AgentSummary = S.Struct({
  agent_id: S.Int,
  role: S.String,
  task: S.String,
  parent_agent_id: S.NullOr(S.Int),
  status: S.Union([
    S.Struct({ state: S.Literals(["pending", "running", "interrupted", "closing", "closed"]) }),
    S.Struct({ state: S.Literal("completed"), output: S.Unknown }),
    S.Struct({ state: S.Literal("failed"), error: S.String }),
  ]),
  model: S.optional(S.Union([S.String, S.Struct({ backend: S.String, model: S.String })])),
  thinking: S.optional(Thinking),
  reasoning_mode: S.Literals(["standard", "pro"]),
  budget_usd: S.optional(S.Number),
  last_output: S.optional(S.Unknown),
  completion_revision: S.optional(S.Int),
  usage: S.optional(extra),
});
export const AgentDirectoryEntry = S.Struct({
  ...AgentSummary.fields,
  can_manage: S.Boolean,
  can_message: S.Boolean,
  resuming: S.optional(S.Boolean),
});
export const AgentDirectoryPage = S.Struct({
  agents: S.Array(AgentDirectoryEntry),
  next_after_agent_id: S.NullOr(S.Int),
});
export const MessageReceipt = S.Struct({
  disposition: S.Literals(["queued", "started", "steered"]),
  from: S.Struct({ kind: S.Literal("user") }),
  message_id: S.Int,
  thread_id: S.Int,
  to_agent_id: S.Int,
});
const summaries = S.Struct({ agents: S.Array(AgentSummary) });
const subagent = ({ session, agentId }: typeof Subagent.Type) => [
  session,
  "subagents",
  String(agentId),
];
export const askSideQuestion = operation(
  "AskSideQuestion",
  S.Struct({ ...Session.fields, question: Question }),
  SideAnswer,
  ({ session, question }) => ({
    method: "POST",
    path: [session, "side_question"],
    body: { question },
  }),
);
export const listSubagents = operation(
  "ListSubagents",
  S.Struct({ ...Session.fields, ...Page.fields }),
  AgentDirectoryPage,
  ({ session, after, limit = 100 }) => ({
    method: "GET",
    path: [session, "subagents"],
    query: { after: after?.toString(), limit: String(limit) },
  }),
);
export const getSubagent = operation("GetSubagent", Subagent, AgentDirectoryEntry, (input) => ({
  method: "GET",
  path: subagent(input),
}));
export const listSubagentEvents = operation(
  "ListSubagentEvents",
  S.Struct({ ...Subagent.fields, ...Page.fields, subtree: S.optional(S.Boolean) }),
  LogPage,
  (input) => ({
    method: "GET",
    path: [...subagent(input), "events"],
    query: {
      after: input.after?.toString(),
      limit: input.limit?.toString(),
      subtree: input.subtree ? "1" : undefined,
    },
  }),
);
export const sendSubagentMessage = operation(
  "SendSubagentMessage",
  S.Struct({
    ...Subagent.fields,
    message: S.String,
    priority: S.optional(S.Literals(["deferred", "urgent"])),
  }),
  MessageReceipt,
  (input) => ({
    method: "POST",
    path: [...subagent(input), "messages"],
    body: { message: input.message, priority: input.priority },
  }),
);
export const askSubagentSideQuestion = operation(
  "AskSubagentSideQuestion",
  S.Struct({ ...Subagent.fields, question: Question }),
  SideAnswer,
  (input) => ({
    method: "POST",
    path: [...subagent(input), "side_question"],
    body: { question: input.question },
  }),
);
export const setSubagentBudget = operation(
  "SetSubagentBudget",
  S.Struct({
    ...Subagent.fields,
    budgetUsd: S.NullOr(S.Finite.check(S.isGreaterThanOrEqualTo(0))),
  }),
  S.Struct({ agent: AgentSummary }),
  (input) => ({
    method: "POST",
    path: [...subagent(input), "budget"],
    body: { budget_usd: input.budgetUsd },
  }),
);
export const interruptSubagent = operation("InterruptSubagent", Subagent, summaries, (input) => ({
  method: "POST",
  path: [...subagent(input), "interrupt"],
}));
export const closeSubagent = operation("CloseSubagent", Subagent, summaries, (input) => ({
  method: "POST",
  path: [...subagent(input), "close"],
}));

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
