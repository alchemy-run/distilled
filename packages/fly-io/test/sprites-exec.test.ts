import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Scope from "effect/Scope";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import { SpritesCredentials } from "../src/credentials.ts";
import {
  attachExecSession,
  attachPtySession,
  openExecSession,
  openPtySession,
  SpritesExecSocketError,
  type ExecOutputChunk,
  type ExecSession,
  type PtySession,
  type SpritesExecSocketContext as Ctx,
} from "../src/sprites-exec.ts";

const BASE = "wss://api.sprites.dev/v1/sprites/s/exec";
const enc = (s: string) => new TextEncoder().encode(s);
const dec = (b: Uint8Array) => new TextDecoder().decode(b);
const bin = (t: number, b?: string | number) =>
  new Uint8Array(b === undefined ? [t] : typeof b === "number" ? [t, b] : [t, ...enc(b)]);
const info = (id: string, tty = false) => ({ type: "session_info", session_id: id, tty });

class FakeWebSocket extends EventTarget {
  readyState = 0;
  closeCount = 0;
  onClose?: () => void;
  url = "";
  options: unknown;
  readonly sent: Array<string | Uint8Array> = [];
  emit(...frames: Array<Uint8Array | object>) {
    if (!this.readyState) {
      this.readyState = 1;
      this.dispatchEvent(new Event("open"));
    }
    for (const f of frames) {
      const data = f instanceof Uint8Array ? f.slice().buffer : JSON.stringify(f);
      this.dispatchEvent(new MessageEvent("message", { data }));
    }
    return this;
  }
  end(code: number, reason = "") {
    this.readyState = 3;
    this.dispatchEvent(new CloseEvent("close", { code, reason }));
  }
  send(d: string | Uint8Array) {
    this.sent.push(typeof d === "string" ? d : new Uint8Array(d));
  }
  close(code = 1000, reason = "") {
    this.closeCount += 1;
    this.onClose?.();
    if (this.readyState !== 3) this.end(code, reason);
  }
}

type Script = (ws: FakeWebSocket) => void;
type Eff<A, E = SpritesExecSocketError> = Effect.Effect<A, E, Ctx | Scope.Scope>;

const creds = Layer.succeed(SpritesCredentials, Effect.succeed({ token: Redacted.make("tok") }));
const wsLayer = (ctor: Effect.Success<typeof Socket.WebSocketConstructor>) =>
  Layer.mergeAll(creds, Layer.succeed(Socket.WebSocketConstructor, ctor));
const makeSocket = (script: Script) => {
  const sockets: Array<FakeWebSocket> = [];
  const layer = wsLayer((url, options) => {
    const ws = Object.assign(new FakeWebSocket(), { url, options });
    sockets.push(ws);
    queueMicrotask(() => script(ws));
    return ws as unknown as Socket.WebSocketLike;
  });
  return { layer, sockets };
};
const run = <A, E>(t: Script | Layer.Layer<Ctx>, eff: Eff<A, E>) =>
  Effect.runPromise(
    Effect.scoped(eff).pipe(Effect.provide(typeof t === "function" ? makeSocket(t).layer : t)),
  );
const failOf = async (t: Script | Layer.Layer<Ctx>, eff: Eff<unknown>) => {
  const err = await run(t, Effect.flip(eff));
  expect(err).toBeInstanceOf(SpritesExecSocketError);
  return err;
};
const textOf = (s: Stream.Stream<ExecOutputChunk | Uint8Array, SpritesExecSocketError>) =>
  Effect.map(Stream.runCollect(s), (xs) =>
    xs.map((x) => dec(x instanceof Uint8Array ? x : x.data)).join(""),
  );
const finish = (s: ExecSession | PtySession) =>
  Effect.all({ id: Effect.succeed(s.sessionId), text: textOf(s.output), code: s.wait });
const exec = (opts?: Partial<Parameters<typeof openExecSession>[0]>) =>
  openExecSession({ name: "s", cmd: ["sh"], ...opts });

describe("sprites-exec WebSocket client", () => {
  test("non-TTY binary framing, upgrade headers, reattach, duplicate session_info, and post-exit writes", async () => {
    const req = { cmd: ["sh", "-c", "cat"], dir: "/work", env: { FOO: "bar" }, user: "u" };
    const s1 = makeSocket((w) => w.emit(info("t1")));
    const res = await run(
      s1.layer,
      Effect.gen(function* () {
        const s = yield* exec(req);
        yield* s.writeStdin("hi\n");
        yield* s.closeStdin;
        yield* s.signal("TERM");
        s1.sockets[0]!.emit(bin(1, "hello\n"), bin(2, "warn\n"), bin(3, 0)).end(1000, "exit 0");
        const out = (yield* Stream.runCollect(s.output)).map((c) => `${c.stream}:${dec(c.data)}`);
        return { id: s.sessionId, out, code: yield* s.wait };
      }),
    );
    expect(res).toEqual({ id: "t1", code: 0, out: ["stdout:hello\n", "stderr:warn\n"] });
    expect(s1.sockets[0]?.url).toBe(
      `${BASE}?cmd=sh&cmd=-c&cmd=cat&dir=%2Fwork&user=u&env=FOO%3Dbar`,
    );
    const headers = { Authorization: "Bearer tok", "Sprites-Api-Version": "2026-12-01" };
    expect(s1.sockets[0]?.options).toEqual({ headers });
    expect(s1.sockets[0]?.sent).toEqual([
      bin(0, "hi\n"),
      bin(4),
      '{"type":"signal","signal":"TERM"}',
    ]);

    const reSock = makeSocket((w) =>
      w.emit(info("re"), info("re", true), bin(1, "ok"), bin(3, 42)),
    );
    const re = await run(
      reSock.layer,
      Effect.gen(function* () {
        const s = yield* attachExecSession({ name: "s", sessionId: "re", outputOffset: 128 });
        return { ...(yield* finish(s)), late: yield* Effect.result(s.writeStdin("late")) };
      }),
    );
    expect(re).toMatchObject({ id: "re", text: "ok", code: 42 });
    expect(Result.isFailure(re.late) && re.late.failure).toBeInstanceOf(SpritesExecSocketError);
    expect(reSock.sockets[0]?.url).toBe(`${BASE}/re?output_offset=128`);
  });

  test("PTY raw bytes, JSON resize, JSON exit code, reattach, and tty mode mismatch", async () => {
    const p1 = makeSocket((w) => w.emit(info("p1", true)));
    const opened = await run(
      p1.layer,
      Effect.gen(function* () {
        const p = yield* openPtySession({ name: "s", cmd: ["sh"], rows: 24, cols: 80 });
        yield* p.resize({ rows: 40, cols: 100 });
        yield* p.write("stty\n");
        p1.sockets[0]!.emit(enc("40 100\r\n"), { type: "exit", exit_code: 7 });
        return yield* finish(p);
      }),
    );
    expect(opened).toEqual({ id: "p1", text: "40 100\r\n", code: 7 });
    expect(p1.sockets[0]?.url).toContain("tty=true&rows=24&cols=80");
    expect(p1.sockets[0]?.sent).toEqual(['{"type":"resize","rows":40,"cols":100}', enc("stty\n")]);

    const p2W: Script = (w) =>
      w.emit(info("p2", true), enc("hi$ "), { type: "exit", exit_code: 0 });
    const pty = makeSocket(p2W);
    const req = { name: "s", sessionId: "p2", outputOffset: 16 };
    const att = await run(pty.layer, Effect.flatMap(attachPtySession(req), finish));
    expect(att).toEqual({ id: "p2", text: "hi$ ", code: 0 });
    const mm = await failOf(pty.layer, attachExecSession({ name: "s", sessionId: "p2" }));
    expect(mm.message).toContain("Expected non-TTY");
  });

  test("handshake errors, JSON error frames, close codes, and query-string redaction", async () => {
    const waitOf = (env?: Record<string, string>) => Effect.flatMap(exec({ env }), (x) => x.wait);
    expect((await failOf((w) => w.emit().end(1008, "expired"), exec())).closeCode).toBe(1008);
    const early = await failOf((w) => w.emit().end(1000, "exit 0"), exec());
    expect(early.message).toContain("before session_info");
    const badCtor = () => {
      throw new TypeError("bad");
    };
    await failOf(wsLayer(badCtor), exec());

    const fW: Script = (w) => w.emit(info("e1"), { type: "error", message: `err ${w.url}` });
    const flat = await failOf(fW, waitOf({ K: "s1" }));
    expect(flat.message).toContain(BASE);
    expect(flat.message).not.toMatch(/K=|s1/);
    const nW: Script = (w) => w.emit(info("e2"), { type: "error", error: { message: "no" } });
    expect((await failOf(nW, waitOf())).message).toBe("no");

    const cW: Script = (w) => w.emit().end(1006, `${w.url} https://p.local/u?t=leak`);
    const close = await failOf(cW, exec({ env: { S: "s2" } }));
    expect(close.message).toContain(BASE);
    expect(close.message).toContain("https://p.local/u");
    expect(close.message).not.toMatch(/S=|s2|leak/);
    expect(close.closeReason).toBe(`${BASE} https://p.local/u`);

    const done = Effect.flatMap(exec(), finish);
    expect((await run((w) => w.emit(info("r")).end(1000, "exit 42"), done)).code).toBe(42);
    const silent = await failOf((w) => w.emit(info("s")).end(1000, ""), waitOf());
    expect(silent).toMatchObject({ closeCode: 1000 });
    expect(silent.message).toContain("without reporting an exit status");
  });

  test("validates inputs before dialing and rejects invalid PTY resize", async () => {
    const noDial = makeSocket(() => {});
    const p = { name: "s", cmd: ["sh"] };
    const a = { name: "s", sessionId: "t" };
    for (const rows of [Number.NaN, 0]) await failOf(noDial.layer, openPtySession({ ...p, rows }));
    for (const cols of [-10, 1.5]) await failOf(noDial.layer, openPtySession({ ...p, cols }));
    for (const outputOffset of [-1, Number.NaN])
      await failOf(noDial.layer, attachExecSession({ ...a, outputOffset }));
    for (const call of [
      exec({ name: "" }),
      exec({ cmd: [] }),
      attachPtySession({ ...a, outputOffset: 2.5 }),
    ])
      await failOf(noDial.layer, call);
    expect(noDial.sockets).toHaveLength(0);

    const z = { name: "s", sessionId: "t0", outputOffset: 0 };
    const zSock = makeSocket((w) => w.emit(info("t0", true)));
    const badResize = Effect.flatMap(attachPtySession(z), (s) => s.resize({ rows: 0, cols: 80 }));
    const resizeErr = await failOf(zSock.layer, badResize);
    expect(resizeErr.message).toContain("rows");
    expect(zSock.sockets[0]?.sent).toEqual([]);
    expect(zSock.sockets[0]?.url).toBe(`${BASE}/t0?output_offset=0`);
  });

  test("Scope teardown: handshake failure, normal exit, early detach, and concurrent finish close", () => {
    const t2 = Effect.timeout("2 seconds");
    const openScoped = (script: Script) =>
      Effect.gen(function* () {
        const { layer, sockets } = makeSocket(script);
        const scope = yield* Scope.make();
        const s = yield* exec().pipe(Scope.provide(scope), Effect.provide(layer));
        return { scope, s, ws: sockets[0]! };
      });
    const errMsg = (r: Result.Result<unknown, SpritesExecSocketError>) =>
      Result.isFailure(r) && r.failure instanceof SpritesExecSocketError ? r.failure.message : r;

    return Effect.runPromise(
      Effect.gen(function* () {
        const mm = makeSocket((w) => w.emit(info("mm", true)));
        const mmRes = Effect.result(exec()).pipe(
          Effect.map((r) => [Result.isFailure(r), mm.sockets[0]?.closeCount]),
        );
        expect(yield* Effect.scoped(mmRes).pipe(Effect.provide(mm.layer))).toEqual([true, 1]);

        const ok = yield* openScoped((w) => w.emit(info("ok"), bin(1, "ok"), bin(3, 0)));
        expect(yield* finish(ok.s)).toEqual({ id: "ok", text: "ok", code: 0 });
        expect(ok.ws.closeCount).toBe(1);
        yield* Scope.close(ok.scope, Exit.void);
        expect(ok.ws.closeCount).toBe(1);

        const det = yield* openScoped((w) => w.emit(info("det")));
        const [w, o] = [Effect.result(det.s.wait), Effect.result(textOf(det.s.output))];
        const [dw, do_] = [yield* Effect.forkChild(w), yield* Effect.forkChild(o)];
        yield* Effect.yieldNow;
        yield* Scope.close(det.scope, Exit.void);
        const detFails = yield* Effect.all([Fiber.join(dw), Fiber.join(do_), w, o]).pipe(t2);
        expect(det.ws.closeCount).toBeGreaterThanOrEqual(1);
        expect(detFails.map(errMsg)).toEqual(Array(4).fill("Sprites exec session detached"));

        const { scope, s, ws } = yield* openScoped((w) => w.emit(info("race")));
        const rw = yield* Effect.forkChild(s.wait);
        const ro = yield* Effect.forkChild(textOf(s.output));
        ws.onClose = () => {
          ws.onClose = undefined;
          void Effect.runPromise(Scope.close(scope, Exit.void));
        };
        ws.emit(bin(1, "ok"), bin(3, 0));
        const r = yield* Effect.all({ code: Fiber.join(rw), text: Fiber.join(ro) }).pipe(t2);
        expect(r).toEqual({ code: 0, text: "ok" });
      }),
    );
  });
});
