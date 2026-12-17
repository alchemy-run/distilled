import { expectTypeOf } from "vitest";
import type {
  AudioContent,
  AuthMethod,
  AvailableCommand,
  ContentBlock,
  ContentBlockOther,
  ElicitationPropertySchema,
  EmbeddedResource,
  ImageContent,
  MultiSelectItems,
  PromptRequest,
  ReplayFrom,
  ReplayFromStart,
  RequestPermissionOutcome,
  ResourceLink,
  SessionUpdate,
  StateUpdate,
  StateUpdateRunning,
  StringMultiSelectItems,
  TextContent,
} from "./__snapshots__/jsonrpc-open-union.example.ts";

type KnownArm = TextContent | ImageContent | AudioContent | ResourceLink | EmbeddedResource;
type OtherArm = Exclude<ContentBlock, KnownArm>;
type ClosedContentBlock = Exclude<ContentBlock, ContentBlockOther>;

declare function is<T>(value: T): void;
declare function send(block: ContentBlock): void;
declare function prompt(request: PromptRequest): void;
declare const anyString: string;
declare const block: ContentBlock;

export const cases = {
  "C1 a complete known arm compiles": () => {
    is<ContentBlock>({ type: "image", data: "AAAA", mimeType: "image/png" });
    send({ type: "image", data: "AAAA", mimeType: "image/png" });
    is<ContentBlock[]>([{ type: "image", data: "AAAA", mimeType: "image/png" }]);
    prompt({ sessionId: "s", prompt: [{ type: "image", data: "AAAA", mimeType: "image/png" }] });
    is<ContentBlock[]>([
      { type: "text", text: "hi", annotations: null, _meta: { k: 1 } },
      { type: "audio", data: "AAAA", mimeType: "audio/wav" },
      { type: "resource_link", name: "n", uri: "file:///a" },
      { type: "resource", resource: { uri: "file:///a", text: "t" } },
    ]);
  },

  "C2 a known tag with a required member missing is an error": () => {
    // @ts-expect-error
    is<ContentBlock>({ type: "image" });
    // @ts-expect-error
    send({ type: "image", data: "AAAA" });
    // @ts-expect-error
    is<ContentBlock[]>([{ type: "image", mimeType: "image/png" }]);
    // @ts-expect-error
    prompt({ sessionId: "s", prompt: [{ type: "image" }] });
  },

  "C3 a known tag with another arm's members is an error": () => {
    // @ts-expect-error
    is<ContentBlock>({ type: "text", data: "AAAA", mimeType: "image/png" });
    // @ts-expect-error
    send({ type: "text", data: "AAAA", mimeType: "image/png" });
    // @ts-expect-error
    prompt({ sessionId: "s", prompt: [{ type: "text", data: "AAAA", mimeType: "image/png" }] });
  },

  "C4 a known tag with a required member of the wrong type is an error": () => {
    // @ts-expect-error
    is<ContentBlock>({ type: "image", data: 1, mimeType: "image/png" });
    // @ts-expect-error
    send({ type: "image", data: 1, mimeType: "image/png" });
    // @ts-expect-error
    prompt({ sessionId: "s", prompt: [{ type: "image", data: 1, mimeType: "image/png" }] });
  },

  "C5 a known tag with an optional member of the wrong type is an error": () => {
    is<ContentBlock>({ type: "text", text: "hi", annotations: { priority: 1 } });
    // @ts-expect-error
    is<ContentBlock>({ type: "text", text: "hi", annotations: 5 });
    // @ts-expect-error
    send({ type: "text", text: "hi", annotations: 5 });
  },

  "C6 a known tag with an excess property is an error, as in the closed union": () => {
    // @ts-expect-error
    is<ClosedContentBlock>({ type: "image", data: "AAAA", mimeType: "image/png", bogus: 1 });
    // @ts-expect-error
    is<ContentBlock>({ type: "image", data: "AAAA", mimeType: "image/png", bogus: 1 });
    // @ts-expect-error
    send({ type: "image", data: "AAAA", mimeType: "image/png", bogus: 1 });
  },

  "C7 an unknown `_`-prefixed tag with any members compiles": () => {
    is<ContentBlock>({ type: "_vendor/thing", anything: 1, nested: { ok: true } });
    send({ type: "_vendor/thing", anything: 1, nested: { ok: true } });
    is<ContentBlock[]>([{ type: "_vendor/thing", anything: 1 }]);
    prompt({ sessionId: "s", prompt: [{ type: "_vendor/thing", anything: 1 }] });
  },

  "C8 by design, an unknown tag without `_` needs a guard": () => {
    // @ts-expect-error
    is<ContentBlock>({ type: "future_variant", anything: 1 });
    // @ts-expect-error
    send({ type: "future_variant", anything: 1 });
    // @ts-expect-error
    prompt({ sessionId: "s", prompt: [{ type: "future_variant", anything: 1 }] });
  },

  "C9 by design, a `string` tag needs a guard": () => {
    // @ts-expect-error
    is<ContentBlock>({ type: anyString, anything: 1 });
    // @ts-expect-error
    send({ type: anyString, anything: 1 });
    // @ts-expect-error
    prompt({ sessionId: "s", prompt: [{ type: anyString, anything: 1 }] });
  },

  "C10 a missing discriminator is an error": () => {
    // @ts-expect-error
    is<ContentBlock>({ text: "hi" });
    // @ts-expect-error
    send({ text: "hi" });
  },

  "C11 a non-string discriminator is an error": () => {
    // @ts-expect-error
    is<ContentBlock>({ type: 1, text: "hi" });
    // @ts-expect-error
    send({ type: null, text: "hi" });
    // @ts-expect-error
    prompt({ sessionId: "s", prompt: [{ type: true, text: "hi" }] });
  },

  "R1 comparing the tag narrows to the known arm": () => {
    if (block.type === "image") {
      expectTypeOf(block).toEqualTypeOf<ImageContent>();
      expectTypeOf(block.data).toEqualTypeOf<string>();
      expectTypeOf(block.mimeType).toEqualTypeOf<string>();
    }
  },

  "R2 a ternary on the tag narrows": () => {
    expectTypeOf(block.type === "image" ? block.data : "").toEqualTypeOf<string>();
  },

  "R3 a switch narrows each known case": () => {
    switch (block.type) {
      case "image":
        expectTypeOf(block).toEqualTypeOf<ImageContent>();
        break;
      case "text":
        expectTypeOf(block.text).toEqualTypeOf<string>();
        break;
      case "resource":
        expectTypeOf(block.resource.uri).toEqualTypeOf<string>();
        break;
    }
  },

  "R4 default after every known case is the catch-all arm, with unknown members": () => {
    switch (block.type) {
      case "text":
      case "image":
      case "audio":
      case "resource_link":
      case "resource":
        break;
      default:
        expectTypeOf(block).toEqualTypeOf<OtherArm>();
        expectTypeOf(block).not.toBeNever();
        expectTypeOf(block.type).toExtend<string>();
        expectTypeOf(block.anything).toBeUnknown();
    }
  },

  "R5 by design, the tag in default is OpenTag, not string": () => {
    switch (block.type) {
      case "text":
      case "image":
      case "audio":
      case "resource_link":
      case "resource":
        break;
      default:
        // @ts-expect-error
        expectTypeOf(block.type).toEqualTypeOf<string>();
    }
  },

  "R6 a switch over every known tag without default is not exhaustive": () => {
    // @ts-expect-error
    const exhaustive = (b: ContentBlock): string => {
      switch (b.type) {
        case "text":
        case "image":
        case "audio":
        case "resource_link":
        case "resource":
          return "known";
      }
    };
    return exhaustive;
  },

  "R7 the tag of the whole union is a string": () => {
    expectTypeOf(block.type).toExtend<string>();
    expectTypeOf(block.type.toUpperCase()).toEqualTypeOf<string>();
  },

  "R8 by design, the tag of the whole union is not exactly string": () => {
    // @ts-expect-error
    expectTypeOf<ContentBlock["type"]>().toEqualTypeOf<string>();
  },

  "R9 the known tags survive in the tag type": () => {
    expectTypeOf<Extract<ContentBlock["type"], "image" | "text">>().toEqualTypeOf<
      "image" | "text"
    >();
  },

  "R10 a type guard and Extract give the known arm": () => {
    const isImage = (b: ContentBlock): b is ImageContent => b.type === "image";
    if (isImage(block)) expectTypeOf(block).toEqualTypeOf<ImageContent>();
    expectTypeOf<Extract<ContentBlock, { type: "image" }>>().toEqualTypeOf<ImageContent>();
  },

  "R11 `!==` removes the known arm, and its else is that arm": () => {
    if (block.type !== "image") {
      expectTypeOf<Extract<typeof block, ImageContent>>().toBeNever();
    } else {
      expectTypeOf(block).toEqualTypeOf<ImageContent>();
    }
  },

  "R12 comparing with a `_`-prefixed tag gives the catch-all arm": () => {
    if (block.type === "_vendor/thing") {
      expectTypeOf(block).toEqualTypeOf<OtherArm>();
      expectTypeOf(block.payload).toBeUnknown();
    }
  },

  "R13 by design, comparing with an unknown tag without `_` needs a widened tag": () => {
    // @ts-expect-error
    if (block.type === "future_variant") return;
    if ((block.type as string) === "future_variant") expectTypeOf(block).not.toBeNever();
  },

  "R14 comparing with a string variable compiles": () => {
    if (block.type === anyString) expectTypeOf(block).not.toBeNever();
  },

  "R15 a block from default can be forwarded unchanged": () => {
    switch (block.type) {
      case "text":
      case "image":
      case "audio":
      case "resource_link":
      case "resource":
        break;
      default:
        send(block);
        prompt({ sessionId: "s", prompt: [block, { type: "text", text: "see above" }] });
    }
  },

  "R16 the catch-all tag does not claim every unknown tag starts with `_`": () => {
    expectTypeOf<OtherArm["type"]>().not.toEqualTypeOf<`_${string}`>();
  },

  "A1 every known arm is assignable to the union": () => {
    expectTypeOf<KnownArm>().toExtend<ContentBlock>();
  },

  "A2 the catch-all arm is assignable to the union": () => {
    expectTypeOf<OtherArm>().not.toBeNever();
    expectTypeOf<OtherArm>().toExtend<ContentBlock>();
  },

  "A3 the union passes through a generic identity": () => {
    const identity = <T>(value: T): T => value;
    const constrained = <T extends ContentBlock>(value: T): ContentBlock => value;
    send(identity(block));
    send(constrained(block));
    send(identity<ContentBlock>({ type: "text", text: "hi" }));
  },

  "A4 a mixed array of arms and literals is accepted": () => {
    is<Array<ContentBlock>>([
      {} as TextContent,
      {} as ImageContent,
      {} as OtherArm,
      block,
      { type: "text", text: "hi" },
    ]);
  },

  "A5 a value of the closed union is assignable": () => {
    send({} as ClosedContentBlock);
    is<ContentBlock[]>([] as ClosedContentBlock[]);
  },

  "A6 JSON.parse output, asserted or guarded, is accepted": () => {
    send(JSON.parse("{}") as ContentBlock);
    const isContentBlock = (value: unknown): value is ContentBlock =>
      typeof value === "object" && value !== null && "type" in value;
    const parsed: unknown = JSON.parse("{}");
    if (isContentBlock(parsed)) send(parsed);
  },

  "A7 a guard can produce the catch-all arm from a wire value": () => {
    const isOther = (value: { type: string; [key: string]: unknown }): value is OtherArm =>
      !["text", "image", "audio", "resource_link", "resource"].includes(value.type);
    const wire: { type: string; [key: string]: unknown } = JSON.parse("{}");
    if (isOther(wire)) send(wire);
  },

  "A8 spreading a value and overriding a shared member stays assignable": () => {
    send({ ...block, _meta: null });
  },

  "E1 a string-tagged object becomes the catch-all arm with one assertion": () => {
    send({ type: anyString, anything: 1 } as OtherArm);
  },

  "E2 by design, an unknown literal tag cannot be asserted to the catch-all arm": () => {
    // @ts-expect-error
    send({ type: "future_variant", anything: 1 } as OtherArm);
  },

  "E3 an assertion on the tag alone is enough": () => {
    send({ type: anyString as OtherArm["type"], anything: 1 });
    send({ type: "future_variant" as OtherArm["type"], anything: 1 });
  },

  "E4 a guard on the tag lets a string tag through": () => {
    const isUnknownTag = (tag: string): tag is OtherArm["type"] =>
      !["text", "image", "audio", "resource_link", "resource"].includes(tag);
    if (isUnknownTag(anyString)) send({ type: anyString, anything: 1 });
  },

  "G1 a union with one known arm is strict for it and open otherwise": () => {
    is<ReplayFrom>({ type: "start" });
    is<ReplayFrom>({ type: "_vendor/checkpoint", id: 7 });
    // @ts-expect-error
    is<ReplayFrom>({ type: "start", _meta: 5 });
    is<AvailableCommand>({ type: "command", name: "n", description: "d" });
    // @ts-expect-error
    is<AvailableCommand>({ type: "command", name: "n" });
    const replay = {} as ReplayFrom;
    if (replay.type === "start") expectTypeOf(replay).toEqualTypeOf<ReplayFromStart>();
    else expectTypeOf(replay).not.toBeNever();
  },

  "G2 a union with an untagged arm keeps it and is strict for the tagged one": () => {
    is<MultiSelectItems>({ anyOf: [{ const: "a", title: "A" }] });
    is<MultiSelectItems>({ type: "string", enum: ["a"] });
    is<MultiSelectItems>({ type: "_vendor/items", source: "x" });
    // @ts-expect-error
    is<MultiSelectItems>({ type: "string" });
    // @ts-expect-error
    is<MultiSelectItems>({});
    const items = {} as MultiSelectItems;
    if ("type" in items && items.type === "string") {
      expectTypeOf(items).toEqualTypeOf<StringMultiSelectItems>();
      expectTypeOf(items.enum).toEqualTypeOf<Array<string>>();
    }
  },

  "G3 a catch-all arm with its own required members still requires them": () => {
    is<AuthMethod>({ type: "agent", methodId: "m", name: "n" });
    is<AuthMethod>({ type: "_vendor/sso", methodId: "m", name: "n", tenant: "t" });
    // @ts-expect-error
    is<AuthMethod>({ type: "_vendor/sso" });
    // @ts-expect-error
    is<AuthMethod>({ type: "agent", methodId: "m", name: "n", description: 5 });
    // @ts-expect-error
    is<AuthMethod>({ type: "terminal", methodId: "m", name: "n", args: "not-a-list" });
  },

  "G4 a known arm with an index signature stays open, its siblings strict": () => {
    is<StateUpdate>({ state: "idle", anything: 1 });
    is<StateUpdate>({ state: "running" });
    // @ts-expect-error
    is<StateUpdate>({ state: "running", background: 5 });
    const state = {} as StateUpdate;
    if (state.state === "running") expectTypeOf(state).toEqualTypeOf<StateUpdateRunning>();
  },

  "G5 arms whose members are all optional are still checked": () => {
    is<ElicitationPropertySchema>({ type: "string", minLength: 1 });
    is<ElicitationPropertySchema>({ type: "number" });
    // @ts-expect-error
    is<ElicitationPropertySchema>({ type: "string", minLength: "x" });
    const schema = {} as ElicitationPropertySchema;
    if (schema.type === "array") expectTypeOf(schema.items).toEqualTypeOf<MultiSelectItems>();
  },

  "G6 other discriminators and a 24-arm union behave the same, nested too": () => {
    is<RequestPermissionOutcome>({ outcome: "selected", optionId: "a" });
    is<RequestPermissionOutcome>({ outcome: "_vendor/deferred", until: 5 });
    // @ts-expect-error
    is<RequestPermissionOutcome>({ outcome: "selected" });
    const outcome = {} as RequestPermissionOutcome;
    if (outcome.outcome === "selected") expectTypeOf(outcome.optionId).toEqualTypeOf<string>();
    is<SessionUpdate>({
      sessionUpdate: "agent_message_chunk",
      messageId: "m",
      content: { type: "text", text: "hi" },
    });
    is<SessionUpdate>({
      sessionUpdate: "agent_message_chunk",
      messageId: "m",
      // @ts-expect-error
      content: { type: "text" },
    });
    // @ts-expect-error
    is<SessionUpdate>({ sessionUpdate: "agent_message_chunk", messageId: "m" });
    is<SessionUpdate>({ sessionUpdate: "_vendor/progress", percent: 50 });
    is<SessionUpdate>({ sessionUpdate: "state_update", state: "_vendor/paused" });
    // @ts-expect-error
    is<SessionUpdate>({ sessionUpdate: "state_update", state: "running", background: 5 });
    const update = {} as SessionUpdate;
    if (update.sessionUpdate === "agent_message_chunk") {
      expectTypeOf(update.content).toEqualTypeOf<ContentBlock>();
      if (update.content.type === "text") {
        expectTypeOf(update.content.text).toEqualTypeOf<string>();
      }
    }
    switch (update.sessionUpdate) {
      case "plan_removed":
        expectTypeOf(update.planId).toEqualTypeOf<string>();
        break;
      case "terminal_output_chunk":
        expectTypeOf(update.data).toEqualTypeOf<string>();
        break;
    }
  },
};
