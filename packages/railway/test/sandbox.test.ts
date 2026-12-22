/** Unit tests for the Railway Sandbox WebSocket protocol and framing helpers. */

import * as Category from "@distilled.cloud/core/category";
import { CredentialsFromToken } from "@distilled.cloud/railway";
import {
  decodeFilesBinaryFrame,
  encodeFilesBinaryFrame,
  execCommand,
  FILES_CHUNK_BYTES,
  FILES_HEADER_BYTES,
  FRAME_READ_CHUNK,
  FRAME_READ_END,
  FRAME_WRITE_CHUNK,
  FRAME_WRITE_END,
  isNotFoundMessage,
  mintShellSession,
  openExecSession,
  openFilesSession,
  SandboxFileError,
  SandboxFileNotFound,
  SandboxSessionError,
  SandboxSocketError,
  SandboxUnauthorized,
  type ShellSession,
  toWebSocketUrl,
} from "@distilled.cloud/railway/Sandbox";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import { describe, expect, test } from "vitest";

describe("Railway Sandbox WebSocket protocol helpers", () => {
  describe("files binary framing", () => {
    test("encodes and decodes 12-byte big-endian headers and payloads", () => {
      const payload = new TextEncoder().encode("hello-files");
      const encoded = encodeFilesBinaryFrame({
        reqId: 42,
        frameType: FRAME_WRITE_CHUNK,
        seq: 7,
        payload,
      });

      expect(encoded.byteLength).toBe(FILES_HEADER_BYTES + payload.byteLength);
      const view = new DataView(encoded.buffer, encoded.byteOffset, encoded.byteLength);
      expect(view.getUint16(0, false)).toBe(42);
      expect(view.getUint16(2, false)).toBe(FRAME_WRITE_CHUNK);
      expect(view.getUint32(4, false)).toBe(7);
      expect(view.getUint32(8, false)).toBe(payload.byteLength);

      const decoded = decodeFilesBinaryFrame(encoded);
      expect(decoded).toBeDefined();
      expect(decoded!.reqId).toBe(42);
      expect(decoded!.frameType).toBe(FRAME_WRITE_CHUNK);
      expect(decoded!.seq).toBe(7);
      expect(new TextDecoder().decode(decoded!.payload)).toBe("hello-files");
    });

    test("round-trips empty 0-byte FRAME_WRITE_END and max u16/u32 header fields", () => {
      const empty = encodeFilesBinaryFrame({
        reqId: 65535,
        frameType: FRAME_WRITE_END,
        seq: 0x01020304,
        payload: new Uint8Array(0),
      });
      const decoded = decodeFilesBinaryFrame(empty);
      expect(decoded).toEqual({
        reqId: 65535,
        frameType: FRAME_WRITE_END,
        seq: 0x01020304,
        payload: new Uint8Array(0),
      });
    });

    test("decodes subarrays with non-zero byteOffset", () => {
      const frame = encodeFilesBinaryFrame({
        reqId: 1,
        frameType: FRAME_READ_CHUNK,
        seq: 2,
        payload: new Uint8Array([1, 2, 3, 4]),
      });
      const padded = new Uint8Array(frame.byteLength + 5);
      padded.set(frame, 5);
      const decoded = decodeFilesBinaryFrame(padded.subarray(5));
      expect(decoded).toEqual({
        reqId: 1,
        frameType: FRAME_READ_CHUNK,
        seq: 2,
        payload: new Uint8Array([1, 2, 3, 4]),
      });
    });

    test("returns undefined for truncated header or truncated payload", () => {
      expect(decodeFilesBinaryFrame(new Uint8Array(0))).toBeUndefined();
      expect(decodeFilesBinaryFrame(new Uint8Array(FILES_HEADER_BYTES - 1))).toBeUndefined();

      const valid = encodeFilesBinaryFrame({
        reqId: 3,
        frameType: FRAME_READ_END,
        seq: 0,
        payload: new Uint8Array([9, 8, 7]),
      });
      expect(decodeFilesBinaryFrame(valid.subarray(0, valid.byteLength - 1))).toBeUndefined();
    });
  });

  describe("toWebSocketUrl", () => {
    test("maps http/https to ws/wss and strips trailing slashes", () => {
      expect(toWebSocketUrl("https://ssh.railway.com:2226")).toBe("wss://ssh.railway.com:2226");
      expect(toWebSocketUrl("https://ssh.railway.com:2226///")).toBe("wss://ssh.railway.com:2226");
      expect(toWebSocketUrl("HTTP://localhost:2226/")).toBe("ws://localhost:2226");
      expect(toWebSocketUrl("wss://ssh.railway.com:2226/")).toBe("wss://ssh.railway.com:2226");
    });
  });

  describe("isNotFoundMessage", () => {
    test("recognizes Railway SFTP missing-file messages and excludes other errors", () => {
      expect(
        isNotFoundMessage(
          'sftp: "securejoin.OpenInRoot /tmp/does-not-exist-probe: openat2 /writeable/merged//tmp/does-not-exist-probe: no such file or directory" (SSH_FX_FAILURE)',
        ),
      ).toBe(true);
      expect(isNotFoundMessage('sftp: "file does not exist" (SSH_FX_NO_SUCH_FILE)')).toBe(true);
      expect(isNotFoundMessage("ENOENT: missing path")).toBe(true);
      expect(isNotFoundMessage("File Not Found")).toBe(true);
      expect(
        isNotFoundMessage('remove /tmp/probe-dir: sftp: "directory not empty" (SSH_FX_FAILURE)'),
      ).toBe(false);
    });

    test("SandboxFileNotFound carries the NotFoundError category", () => {
      const err = new SandboxFileNotFound({ path: "/tmp/missing", message: "not found" });
      expect(Category.isNotFoundError(err)).toBe(true);
    });
  });

  describe("mintShellSession", () => {
    test("wraps the returned session JWT in Redacted and sends account/project headers", async () => {
      const seenHeaders: Array<Record<string, string | undefined>> = [];
      const seenBodies: Array<string> = [];
      const mockHttp = Layer.succeed(
        HttpClient.HttpClient,
        HttpClient.make((request) =>
          Effect.sync(() => {
            seenHeaders.push({
              authorization: request.headers["authorization"],
              "project-access-token": request.headers["project-access-token"],
            });
            if (request.body._tag === "Uint8Array") {
              seenBodies.push(new TextDecoder().decode(request.body.body));
            }
            return HttpClientResponse.fromWeb(
              request,
              new Response(
                JSON.stringify({
                  token: "secret-ephemeral-jwt",
                  baseUrl: "https://ssh.railway.com:2226",
                  expiresInSec: 300,
                }),
                { status: 200, headers: { "content-type": "application/json" } },
              ),
            );
          }),
        ),
      );

      const session = await Effect.runPromise(
        mintShellSession({
          environmentId: "env-1",
          sandboxId: "sbx-1",
          scope: "shell",
        }).pipe(
          Effect.provide(mockHttp),
          Effect.provide(CredentialsFromToken({ token: Redacted.make("acct-tok") })),
        ),
      );

      expect(String(session.token)).toBe("<redacted>");
      expect(Redacted.value(session.token)).toBe("secret-ephemeral-jwt");
      expect(session.baseUrl).toBe("https://ssh.railway.com:2226");
      expect(session.expiresInSec).toBe(300);
      expect(session.scope).toBe("shell");
      expect(seenHeaders[0]).toEqual({
        authorization: "Bearer acct-tok",
        "project-access-token": undefined,
      });
      expect(JSON.parse(seenBodies[0]!)).toEqual({
        environmentId: "env-1",
        instanceId: "sbx-1",
        kind: "sandbox",
        scope: "shell",
      });

      await Effect.runPromise(
        mintShellSession({
          environmentId: "env-1",
          sandboxId: "sbx-1",
          scope: "files:read",
        }).pipe(
          Effect.provide(mockHttp),
          Effect.provide(
            CredentialsFromToken({
              token: Redacted.make("proj-tok"),
              tokenKind: "project",
            }),
          ),
        ),
      );

      expect(seenHeaders[1]).toEqual({
        authorization: undefined,
        "project-access-token": "proj-tok",
      });
    });

    test("maps 401/403 to SandboxUnauthorized and other failures to SandboxSessionError", async () => {
      const respond = (status: number, body: string) =>
        Layer.succeed(
          HttpClient.HttpClient,
          HttpClient.make((request) =>
            Effect.succeed(HttpClientResponse.fromWeb(request, new Response(body, { status }))),
          ),
        );

      const unauth = await Effect.runPromise(
        Effect.result(
          mintShellSession({
            environmentId: "env-1",
            sandboxId: "sbx-1",
            scope: "shell",
          }).pipe(
            Effect.provide(respond(401, JSON.stringify({ message: "expired", code: "UNAUTH" }))),
            Effect.provide(CredentialsFromToken({ token: Redacted.make("t") })),
          ),
        ),
      );
      expect(Result.isFailure(unauth)).toBe(true);
      if (Result.isFailure(unauth)) {
        expect(unauth.failure).toBeInstanceOf(SandboxUnauthorized);
        expect(Category.isAuthError(unauth.failure)).toBe(true);
        expect(unauth.failure).toMatchObject({ status: 401, code: "UNAUTH", message: "expired" });
      }

      const serverErr = await Effect.runPromise(
        Effect.result(
          mintShellSession({
            environmentId: "env-1",
            sandboxId: "sbx-1",
            scope: "files:read files:write",
          }).pipe(
            Effect.provide(respond(503, "upstream unavailable")),
            Effect.provide(CredentialsFromToken({ token: Redacted.make("t") })),
          ),
        ),
      );
      expect(Result.isFailure(serverErr)).toBe(true);
      if (Result.isFailure(serverErr)) {
        expect(serverErr.failure).toBeInstanceOf(SandboxSessionError);
        expect(serverErr.failure).toMatchObject({ status: 503 });
      }
    });

    test("redacts API tokens and URL query strings from HTTP error messages", async () => {
      const apiToken = "secret-api-token-xyz";
      const leakHttp = Layer.succeed(
        HttpClient.HttpClient,
        HttpClient.make((request) =>
          Effect.succeed(
            HttpClientResponse.fromWeb(
              request,
              new Response(
                JSON.stringify({
                  message: `bad token ${apiToken} at https://backboard.railway.com/api?token=${apiToken}`,
                  code: `ERR_${apiToken}`,
                }),
                { status: 401 },
              ),
            ),
          ),
        ),
      );

      const unauth = await Effect.runPromise(
        Effect.result(
          mintShellSession({
            environmentId: "env-1",
            sandboxId: "sbx-1",
            scope: "shell",
          }).pipe(
            Effect.provide(leakHttp),
            Effect.provide(CredentialsFromToken({ token: Redacted.make(apiToken) })),
          ),
        ),
      );
      expect(Result.isFailure(unauth)).toBe(true);
      if (Result.isFailure(unauth)) {
        expect(unauth.failure).toBeInstanceOf(SandboxUnauthorized);
        expect(unauth.failure.message).not.toContain(apiToken);
        expect(unauth.failure.message).not.toContain("?token=");
        expect(unauth.failure.message).toContain("[REDACTED]");
        expect(unauth.failure.code).toBe("ERR_[REDACTED]");
      }
    });
  });

  describe("WebSocket protocol state machines", () => {
    interface FakeConnection {
      readonly url: string;
      readonly protocols: unknown;
      closed?: number;
      readonly emit: (frame: string | Uint8Array) => void;
      readonly close: (code?: number, reason?: string) => void;
    }

    const makeFakeWsLayer = (
      onSend: (
        data: string | Uint8Array,
        emit: (frame: string | Uint8Array) => void,
        info: FakeConnection,
      ) => void,
    ) => {
      const connections: Array<FakeConnection> = [];
      const layer = Layer.succeed(Socket.WebSocketConstructor, (url, protocols) => {
        const listeners = new Map<string, Set<(event: any) => void>>();
        const dispatch = (type: string, event: any) => {
          for (const fn of listeners.get(type) ?? []) fn(event);
        };
        const emit = (frame: string | Uint8Array) => {
          const data = typeof frame === "string" ? frame : frame.slice().buffer;
          queueMicrotask(() => dispatch("message", { data }));
        };
        let wsRef: Socket.WebSocketLike | undefined;
        const close = (code?: number, reason?: string) => {
          if (!wsRef || wsRef.readyState === 3) return;
          record.closed = code ?? 1000;
          (wsRef as { readyState: number }).readyState = 3;
          queueMicrotask(() => dispatch("close", { code: code ?? 1000, reason: reason ?? "" }));
        };
        const record: FakeConnection = { url, protocols, emit, close };
        connections.push(record);
        const ws: Socket.WebSocketLike = {
          readyState: 0,
          binaryType: "arraybuffer",
          addEventListener(type: string, listener: any) {
            let set = listeners.get(type);
            if (!set) listeners.set(type, (set = new Set()));
            set.add(listener);
          },
          removeEventListener(type: string, listener: any) {
            listeners.get(type)?.delete(listener);
          },
          send(data: any) {
            const payload =
              typeof data === "string"
                ? data
                : data instanceof Uint8Array
                  ? data
                  : new Uint8Array(data);
            onSend(payload, emit, record);
          },
          close(code?: number, reason?: string) {
            close(code, reason);
          },
        } as unknown as Socket.WebSocketLike;
        wsRef = ws;
        queueMicrotask(() => {
          (ws as { readyState: number }).readyState = 1;
          dispatch("open", {});
        });
        return ws;
      });
      return { layer, connections };
    };

    const dummySession = (scope: ShellSession["scope"]): ShellSession => ({
      token: Redacted.make("ephemeral-jwt"),
      baseUrl: "https://ssh.railway.com:2226",
      expiresInSec: 300,
      scope,
    });

    test("execCommand negotiates capabilities, paces stdin credits, collects stdout/stderr, and exits", async () => {
      const stdinReceived: Array<string> = [];
      const textFrames: Array<Record<string, unknown>> = [];
      const { layer: wsLayer, connections } = makeFakeWsLayer((frame, emit) => {
        if (typeof frame === "string") {
          const msg = JSON.parse(frame) as Record<string, unknown>;
          textFrames.push(msg);
          if (msg.type === "exec_hello") {
            emit(
              JSON.stringify({
                type: "exec_capabilities",
                data: { version: 2, stdin_chunks: 1, stdin_chunk_bytes: 4 },
              }),
            );
          } else if (msg.type === "init_exec") {
            emit(
              JSON.stringify({
                type: "durable_session",
                data: { durable_session_name: "bold-diesel-sjj" },
              }),
            );
          } else if (msg.type === "stdin_close") {
            const out = new TextEncoder().encode(`echo:${stdinReceived.join("")}`);
            const outFrame = new Uint8Array(1 + out.byteLength);
            outFrame[0] = 0x01;
            outFrame.set(out, 1);
            emit(outFrame);

            const err = new TextEncoder().encode("warn\n");
            const errFrame = new Uint8Array(1 + err.byteLength);
            errFrame[0] = 0x03;
            errFrame.set(err, 1);
            emit(errFrame);

            emit(JSON.stringify({ type: "exit", data: { exit_code: 0 } }));
          }
          return;
        }
        if (frame[0] === 0x02) {
          stdinReceived.push(new TextDecoder().decode(frame.subarray(1)));
          emit(JSON.stringify({ type: "stdin_credit", data: { chunks: 1 } }));
        }
      });

      const result = await Effect.runPromise(
        execCommand({
          session: dummySession("shell"),
          command: "cat",
          cwd: "/tmp",
          env: { FOO: "bar" },
          stdin: "hello-world",
        }).pipe(Effect.provide(wsLayer)),
      );

      expect(connections[0]).toMatchObject({
        url: "wss://ssh.railway.com:2226/ws/exec",
        protocols: ["railway-shell", "ephemeral-jwt"],
      });
      expect(textFrames.map((m) => m.type)).toEqual(["exec_hello", "init_exec", "stdin_close"]);
      expect(stdinReceived).toEqual(["hell", "o-wo", "rld"]);
      expect(result).toMatchObject({
        sessionName: "bold-diesel-sjj",
        exitCode: 0,
        stdout: "echo:hello-world",
        stderr: "warn\n",
        timedOut: false,
      });
    });

    test("openExecSession awaits asynchronous durable_session for fresh and reattached sessions before sessionName and signal", async () => {
      let reattachConfirmed = false;
      let signalSentAfterConfirm = false;
      const { layer: wsLayer } = makeFakeWsLayer((frame, emit) => {
        if (typeof frame !== "string") return;
        const msg = JSON.parse(frame) as { type: string; data?: Record<string, unknown> };
        if (msg.type === "exec_hello") {
          emit(
            JSON.stringify({
              type: "exec_capabilities",
              data: { version: 2, stdin_chunks: 4, stdin_chunk_bytes: 16 },
            }),
          );
        } else if (msg.type === "init_exec" && msg.data?.command === "durable") {
          setTimeout(() => {
            emit(
              JSON.stringify({
                type: "durable_session",
                data: { durable_session_name: "async-durable-1" },
              }),
            );
          }, 15);
        } else if (
          msg.type === "init_exec" &&
          msg.data?.durable_session_name === "existing-session"
        ) {
          setTimeout(() => {
            reattachConfirmed = true;
            emit(
              JSON.stringify({
                type: "durable_session",
                data: { durable_session_name: "existing-session" },
              }),
            );
          }, 15);
        } else if (msg.type === "signal" && msg.data?.signal === "TERM") {
          signalSentAfterConfirm = reattachConfirmed;
        }
      });

      const names = await Effect.runPromise(
        Effect.scoped(
          Effect.gen(function* () {
            const durable = yield* openExecSession({
              session: dummySession("shell"),
              command: "durable",
            });
            const durableName = yield* durable.sessionName;

            const ephemeral = yield* openExecSession({
              session: dummySession("shell"),
              command: "ephemeral",
              ephemeral: true,
            });
            const ephemeralName = yield* ephemeral.sessionName;

            const reattached = yield* openExecSession({
              session: dummySession("shell"),
              sessionName: "existing-session",
            });
            yield* reattached.signal("TERM");
            const reattachedName = yield* reattached.sessionName;

            return { durableName, ephemeralName, reattachedName };
          }),
        ).pipe(Effect.provide(wsLayer)),
      );

      expect(signalSentAfterConfirm).toBe(true);
      expect(names).toEqual({
        durableName: "async-durable-1",
        ephemeralName: undefined,
        reattachedName: "existing-session",
      });
    });

    test("execCommand enforces timeoutSec (TERM -> exit) and bounds post-KILL wait for unresponsive processes", async () => {
      const termSignals: Array<string> = [];
      const { layer: termLayer } = makeFakeWsLayer((frame, emit) => {
        if (typeof frame !== "string") return;
        const msg = JSON.parse(frame) as { type: string; data?: { signal?: string } };
        if (msg.type === "exec_hello") {
          emit(
            JSON.stringify({
              type: "exec_capabilities",
              data: { stdin_chunks: 2, stdin_chunk_bytes: 16 },
            }),
          );
        } else if (msg.type === "init_exec") {
          emit(
            JSON.stringify({
              type: "durable_session",
              data: { durable_session_name: "term-test" },
            }),
          );
        } else if (msg.type === "signal" && msg.data?.signal) {
          termSignals.push(msg.data.signal);
          if (msg.data.signal === "TERM") {
            emit(JSON.stringify({ type: "exit", data: { exit_code: 143 } }));
          }
        }
      });

      const termResult = await Effect.runPromise(
        Effect.gen(function* () {
          const fiber = yield* execCommand({
            session: dummySession("shell"),
            command: "sleep 60",
            timeoutSec: 1,
          }).pipe(Effect.forkChild);
          yield* Effect.yieldNow;
          yield* TestClock.adjust(Duration.seconds(1));
          return yield* Fiber.join(fiber);
        }).pipe(Effect.provide(Layer.mergeAll(termLayer, TestClock.layer()))),
      );
      expect(termSignals).toEqual(["TERM"]);
      expect(termResult).toMatchObject({ exitCode: 143, timedOut: true, sessionName: "term-test" });

      const unresponsiveSignals: Array<string> = [];
      const { layer: hungLayer, connections: hungConns } = makeFakeWsLayer((frame, emit) => {
        if (typeof frame !== "string") return;
        const msg = JSON.parse(frame) as { type: string; data?: { signal?: string } };
        if (msg.type === "exec_hello") {
          emit(
            JSON.stringify({
              type: "exec_capabilities",
              data: { stdin_chunks: 2, stdin_chunk_bytes: 16 },
            }),
          );
        } else if (msg.type === "signal" && msg.data?.signal) {
          unresponsiveSignals.push(msg.data.signal);
        }
      });

      const hungResult = await Effect.runPromise(
        Effect.gen(function* () {
          const fiber = yield* Effect.result(
            execCommand({
              session: dummySession("shell"),
              command: "trap '' TERM; sleep 60",
              timeoutSec: 1,
            }),
          ).pipe(Effect.forkChild);
          yield* Effect.yieldNow;
          yield* TestClock.adjust(Duration.seconds(1));
          yield* Effect.yieldNow;
          yield* TestClock.adjust(Duration.seconds(2));
          yield* Effect.yieldNow;
          yield* TestClock.adjust(Duration.seconds(5));
          return yield* Fiber.join(fiber);
        }).pipe(Effect.provide(Layer.mergeAll(hungLayer, TestClock.layer()))),
      );

      expect(unresponsiveSignals).toEqual(["TERM", "KILL"]);
      expect(Result.isFailure(hungResult)).toBe(true);
      if (Result.isFailure(hungResult)) {
        expect(hungResult.failure).toBeInstanceOf(SandboxSocketError);
        expect(hungResult.failure.message).toContain("did not exit after TERM and KILL");
      }
      expect(hungConns[0]?.closed).toBeDefined();
    });

    test("execCommand and openExecSession surface remote stdin_error and redact secrets", async () => {
      const { layer: wsLayer } = makeFakeWsLayer((frame, emit) => {
        if (typeof frame === "string") {
          const msg = JSON.parse(frame) as { type: string };
          if (msg.type === "exec_hello") {
            emit(
              JSON.stringify({
                type: "exec_capabilities",
                data: { stdin_chunks: 1, stdin_chunk_bytes: 4 },
              }),
            );
          }
          return;
        }
        if (frame[0] === 0x02) {
          emit(
            JSON.stringify({
              type: "stdin_error",
              data: { message: "stdin rejected for ephemeral-jwt" },
            }),
          );
        }
      });

      const cmdOutcome = await Effect.runPromise(
        Effect.result(
          execCommand({
            session: dummySession("shell"),
            command: "cat",
            stdin: "abcdefgh",
          }).pipe(Effect.provide(wsLayer)),
        ),
      );
      expect(Result.isFailure(cmdOutcome)).toBe(true);
      if (Result.isFailure(cmdOutcome)) {
        expect(cmdOutcome.failure).toBeInstanceOf(SandboxSocketError);
        expect(cmdOutcome.failure.message).toBe("stdin rejected for [REDACTED]");
      }

      const interactiveOutcome = await Effect.runPromise(
        Effect.scoped(
          Effect.gen(function* () {
            const proc = yield* openExecSession({
              session: dummySession("shell"),
              command: "cat",
            });
            const writeRes = yield* Effect.result(proc.writeStdin("abcdefgh"));
            const closeRes = yield* Effect.result(proc.closeStdin);
            return { writeRes, closeRes };
          }),
        ).pipe(Effect.provide(wsLayer)),
      );
      expect(Result.isFailure(interactiveOutcome.writeRes)).toBe(true);
      expect(Result.isFailure(interactiveOutcome.closeRes)).toBe(true);
      if (Result.isFailure(interactiveOutcome.closeRes)) {
        expect(interactiveOutcome.closeRes.failure).toBeInstanceOf(SandboxSocketError);
        expect(interactiveOutcome.closeRes.failure.message).toBe("stdin rejected for [REDACTED]");
      }
    });

    test("safely validates fractional and huge stdin_chunks / stdin_chunk_bytes without deadlock or OOM", async () => {
      for (const caps of [
        { stdin_chunks: 0.5, stdin_chunk_bytes: 0.5 },
        { stdin_chunks: 1e9, stdin_chunk_bytes: Number.POSITIVE_INFINITY },
        { stdin_chunks: Number.NaN, stdin_chunk_bytes: -10 },
      ]) {
        const chunks: Array<string> = [];
        const { layer: wsLayer } = makeFakeWsLayer((frame, emit) => {
          if (typeof frame === "string") {
            const msg = JSON.parse(frame) as { type: string };
            if (msg.type === "exec_hello") {
              emit(JSON.stringify({ type: "exec_capabilities", data: caps }));
            } else if (msg.type === "stdin_close") {
              emit(JSON.stringify({ type: "exit", data: { exit_code: 0 } }));
            }
            return;
          }
          if (frame[0] === 0x02) {
            chunks.push(new TextDecoder().decode(frame.subarray(1)));
            emit(
              JSON.stringify({ type: "stdin_credit", data: { chunks: Number.POSITIVE_INFINITY } }),
            );
          }
        });

        const res = await Effect.runPromise(
          execCommand({
            session: dummySession("shell"),
            command: "cat",
            stdin: "safe-payload",
          }).pipe(Effect.provide(wsLayer)),
        );
        expect(res.exitCode).toBe(0);
        expect(chunks.join("")).toBe("safe-payload");
      }
    });

    test("unexpected socket close before exec_capabilities and mid-exec fails cleanly and redacts query strings", async () => {
      const { layer: preCapsLayer } = makeFakeWsLayer((frame, _emit, conn) => {
        if (typeof frame === "string" && JSON.parse(frame).type === "exec_hello") {
          conn.close(1006, "dropped wss://ssh.railway.com:2226/ws/exec?token=ephemeral-jwt");
        }
      });

      const preCaps = await Effect.runPromise(
        Effect.scoped(
          Effect.result(
            openExecSession({
              session: dummySession("shell"),
              command: "echo hi",
            }),
          ),
        ).pipe(Effect.provide(preCapsLayer)),
      );
      expect(Result.isFailure(preCaps)).toBe(true);
      if (Result.isFailure(preCaps)) {
        expect(preCaps.failure).toBeInstanceOf(SandboxSocketError);
        expect(preCaps.failure.closeCode).toBe(1006);
        expect(preCaps.failure.closeReason).not.toContain("?token=");
        expect(preCaps.failure.closeReason).not.toContain("ephemeral-jwt");
      }

      const { layer: midExecLayer } = makeFakeWsLayer((frame, emit, conn) => {
        if (typeof frame !== "string") return;
        const msg = JSON.parse(frame) as { type: string };
        if (msg.type === "exec_hello") {
          emit(
            JSON.stringify({
              type: "exec_capabilities",
              data: { stdin_chunks: 1, stdin_chunk_bytes: 16 },
            }),
          );
        } else if (msg.type === "init_exec") {
          setTimeout(() => conn.close(1011, "daemon crash"), 10);
        }
      });

      const midOutcome = await Effect.runPromise(
        Effect.scoped(
          Effect.gen(function* () {
            const proc = yield* openExecSession({
              session: dummySession("shell"),
              command: "sleep 10",
            });
            const waitRes = yield* Effect.result(proc.wait);
            const outRes = yield* Effect.result(Stream.runDrain(proc.output));
            const name = yield* proc.sessionName;
            return { waitRes, outRes, name };
          }),
        ).pipe(Effect.provide(midExecLayer)),
      );
      expect(Result.isFailure(midOutcome.waitRes)).toBe(true);
      expect(Result.isFailure(midOutcome.outRes)).toBe(true);
      expect(midOutcome.name).toBeUndefined();
    });

    test("interrupting writeStdin while awaiting credit does not leak credits or lock stdin", async () => {
      const received: Array<string> = [];
      const { layer: wsLayer, connections } = makeFakeWsLayer((frame, emit) => {
        if (typeof frame === "string") {
          const msg = JSON.parse(frame) as { type: string };
          if (msg.type === "exec_hello") {
            emit(
              JSON.stringify({
                type: "exec_capabilities",
                data: { stdin_chunks: 1, stdin_chunk_bytes: 4 },
              }),
            );
          } else if (msg.type === "stdin_close") {
            emit(JSON.stringify({ type: "exit", data: { exit_code: 0 } }));
          }
          return;
        }
        if (frame[0] === 0x02) {
          received.push(new TextDecoder().decode(frame.subarray(1)));
        }
      });

      const exitCode = await Effect.runPromise(
        Effect.scoped(
          Effect.gen(function* () {
            const proc = yield* openExecSession({
              session: dummySession("shell"),
              command: "cat",
            });
            // Consumes the 1 initial credit with "abcd", then blocks waiting for credit for "efgh".
            const blockedFiber = yield* proc.writeStdin("abcdefgh").pipe(Effect.forkChild);
            yield* Effect.sleep(Duration.millis(15));
            expect(received).toEqual(["abcd"]);

            yield* Fiber.interrupt(blockedFiber);
            // Grant 1 credit after interruption and verify the next write uses it cleanly.
            connections[0]!.emit(JSON.stringify({ type: "stdin_credit", data: { chunks: 1 } }));
            yield* proc.writeStdin("ijkl");
            yield* proc.closeStdin;
            return yield* proc.wait;
          }),
        ).pipe(Effect.provide(wsLayer)),
      );

      expect(exitCode).toBe(0);
      expect(received).toEqual(["abcd", "ijkl"]);
    });

    test("openFilesSession handles mkdir, write (empty + non-empty), stat, list, readText, rename, remove, and not-found", async () => {
      let activeWriteId: string | undefined;
      const writtenChunks: Array<Uint8Array> = [];
      const { layer: wsLayer, connections } = makeFakeWsLayer((frame, emit) => {
        if (typeof frame === "string") {
          const msg = JSON.parse(frame) as { type: string; id: string; data: any };
          switch (msg.type) {
            case "mkdir":
            case "rename":
            case "rm":
              emit(JSON.stringify({ type: "ok", id: msg.id }));
              break;
            case "write_start":
              activeWriteId = msg.id;
              writtenChunks.length = 0;
              emit(JSON.stringify({ type: "write_ready", id: msg.id }));
              break;
            case "stat":
              if (msg.data.path === "/tmp/missing") {
                emit(
                  JSON.stringify({
                    type: "error",
                    id: msg.id,
                    data: { message: 'sftp: "no such file or directory" (SSH_FX_FAILURE)' },
                  }),
                );
              } else {
                emit(
                  JSON.stringify({
                    type: "stat_result",
                    id: msg.id,
                    data: {
                      name: "a.txt",
                      size: 5,
                      mode: 420,
                      isDir: false,
                      modTime: "2026-12-22T04:05:29Z",
                    },
                  }),
                );
              }
              break;
            case "ls":
              emit(
                JSON.stringify({
                  type: "ls_result",
                  id: msg.id,
                  data: {
                    entries: [
                      {
                        name: "a.txt",
                        size: 5,
                        mode: 420,
                        isDir: false,
                        modTime: "2026-12-22T04:05:29Z",
                      },
                    ],
                  },
                }),
              );
              break;
            case "read": {
              const reqId = Number(msg.id);
              emit(
                encodeFilesBinaryFrame({
                  reqId,
                  frameType: FRAME_READ_CHUNK,
                  seq: 0,
                  payload: new TextEncoder().encode("hel"),
                }),
              );
              emit(
                encodeFilesBinaryFrame({
                  reqId,
                  frameType: FRAME_READ_END,
                  seq: 1,
                  payload: new TextEncoder().encode("lo"),
                }),
              );
              break;
            }
          }
          return;
        }
        const decoded = decodeFilesBinaryFrame(frame);
        if (decoded && activeWriteId && String(decoded.reqId) === activeWriteId) {
          writtenChunks.push(decoded.payload);
          if (decoded.frameType === FRAME_WRITE_END) {
            emit(JSON.stringify({ type: "ok", id: activeWriteId }));
            activeWriteId = undefined;
          }
        }
      });

      const outcome = await Effect.runPromise(
        Effect.scoped(
          Effect.gen(function* () {
            const files = yield* openFilesSession({
              session: dummySession("files:read files:write"),
            });
            yield* files.makeDir("/tmp/d");
            yield* files.write("/tmp/d/empty.txt", new Uint8Array(0));
            yield* files.write("/tmp/d/a.txt", "hello");
            const st = yield* files.stat("/tmp/d/a.txt");
            const entries = yield* files.list("/tmp/d");
            const text = yield* files.readText("/tmp/d/a.txt");
            yield* files.rename("/tmp/d/a.txt", "/tmp/d/b.txt");
            yield* files.remove("/tmp/d/b.txt");
            const missing = yield* Effect.result(files.stat("/tmp/missing"));
            return { st, entries, text, missing };
          }),
        ).pipe(Effect.provide(wsLayer)),
      );

      expect(connections[0]).toMatchObject({
        url: "wss://ssh.railway.com:2226/ws/files",
        protocols: ["railway-shell", "ephemeral-jwt"],
      });
      expect(outcome.st).toEqual({
        name: "a.txt",
        size: 5,
        mode: 420,
        isDir: false,
        modTime: "2026-12-22T04:05:29Z",
      });
      expect(outcome.entries).toHaveLength(1);
      expect(outcome.text).toBe("hello");
      expect(Result.isFailure(outcome.missing)).toBe(true);
      if (Result.isFailure(outcome.missing)) {
        expect(outcome.missing.failure).toBeInstanceOf(SandboxFileNotFound);
      }
    });

    test("openFilesSession handles write_start errors, >64 KiB chunked writes, and invalid modes", async () => {
      const seenFrames: Array<{ frameType: number; seq: number; size: number }> = [];
      const receivedBytes: Array<Uint8Array> = [];
      let sentFrames = 0;

      const { layer: wsLayer } = makeFakeWsLayer((frame, emit) => {
        sentFrames += 1;
        if (typeof frame === "string") {
          const msg = JSON.parse(frame) as { type: string; id: string; data: { path: string } };
          if (msg.type === "write_start") {
            if (msg.data.path === "/root/denied") {
              emit(
                JSON.stringify({
                  type: "error",
                  id: msg.id,
                  data: { message: "permission denied for ephemeral-jwt" },
                }),
              );
            } else {
              emit(JSON.stringify({ type: "write_ready", id: msg.id }));
            }
          } else if (msg.type === "mkdir") {
            emit(JSON.stringify({ type: "ok", id: msg.id }));
          }
          return;
        }
        const decoded = decodeFilesBinaryFrame(frame);
        if (decoded) {
          seenFrames.push({
            frameType: decoded.frameType,
            seq: decoded.seq,
            size: decoded.payload.byteLength,
          });
          receivedBytes.push(decoded.payload.slice());
          if (decoded.frameType === FRAME_WRITE_END) {
            emit(JSON.stringify({ type: "ok", id: String(decoded.reqId) }));
          }
        }
      });

      const bigPayload = new Uint8Array(FILES_CHUNK_BYTES * 2 + 17);
      for (let i = 0; i < bigPayload.byteLength; i++) bigPayload[i] = i & 0xff;

      const outcome = await Effect.runPromise(
        Effect.scoped(
          Effect.gen(function* () {
            const files = yield* openFilesSession({
              session: dummySession("files:read files:write"),
            });

            const badNeg = yield* Effect.result(files.write("/tmp/x", "hi", { mode: -1 }));
            const badFrac = yield* Effect.result(files.write("/tmp/x", "hi", { mode: 1.5 }));
            const badNan = yield* Effect.result(files.write("/tmp/x", "hi", { mode: Number.NaN }));
            const framesAfterValidation = sentFrames;

            const writeErr = yield* Effect.result(files.write("/root/denied", "nope"));
            // Session stays healthy after a remote file error.
            yield* files.makeDir("/tmp/still-alive");
            yield* files.write("/tmp/big.bin", bigPayload, { mode: 0o600 });

            return { badNeg, badFrac, badNan, framesAfterValidation, writeErr };
          }),
        ).pipe(Effect.provide(wsLayer)),
      );

      expect(outcome.framesAfterValidation).toBe(0);
      for (const bad of [outcome.badNeg, outcome.badFrac, outcome.badNan]) {
        expect(Result.isFailure(bad)).toBe(true);
        if (Result.isFailure(bad)) {
          expect(bad.failure).toBeInstanceOf(SandboxFileError);
        }
      }
      expect(Result.isFailure(outcome.writeErr)).toBe(true);
      if (Result.isFailure(outcome.writeErr)) {
        expect(outcome.writeErr.failure).toBeInstanceOf(SandboxFileError);
        expect(outcome.writeErr.failure.message).toBe("permission denied for [REDACTED]");
      }
      expect(seenFrames).toEqual([
        { frameType: FRAME_WRITE_CHUNK, seq: 0, size: FILES_CHUNK_BYTES },
        { frameType: FRAME_WRITE_CHUNK, seq: 1, size: FILES_CHUNK_BYTES },
        { frameType: FRAME_WRITE_END, seq: 2, size: 17 },
      ]);
      const reassembled = new Uint8Array(bigPayload.byteLength);
      let off = 0;
      for (const chunk of receivedBytes) {
        reassembled.set(chunk, off);
        off += chunk.byteLength;
      }
      expect(reassembled).toEqual(bigPayload);
    });

    test("openFilesSession preserves real close error on dead socket and fast-fails subsequent ops", async () => {
      const { layer: wsLayer } = makeFakeWsLayer((frame, _emit, conn) => {
        if (typeof frame === "string") {
          conn.close(1006, "upstream reset");
        }
      });

      const outcome = await Effect.runPromise(
        Effect.scoped(
          Effect.gen(function* () {
            const files = yield* openFilesSession({
              session: dummySession("files:read files:write"),
            });
            const first = yield* Effect.result(files.stat("/tmp/a"));
            const second = yield* Effect.result(files.stat("/tmp/b"));
            return { first, second };
          }),
        ).pipe(Effect.provide(wsLayer)),
      );

      expect(Result.isFailure(outcome.first)).toBe(true);
      expect(Result.isFailure(outcome.second)).toBe(true);
      if (Result.isFailure(outcome.first) && Result.isFailure(outcome.second)) {
        expect(outcome.first.failure).toBeInstanceOf(SandboxSocketError);
        expect((outcome.first.failure as SandboxSocketError).closeCode).toBe(1006);
        expect(outcome.second.failure).toBeInstanceOf(SandboxSocketError);
        expect((outcome.second.failure as SandboxSocketError).closeCode).toBe(1006);
      }
    });

    test("interrupting files.write mid-upload closes the socket so subsequent ops cannot reuse a poisoned connection", async () => {
      const { layer: wsLayer, connections } = makeFakeWsLayer((frame, emit) => {
        if (typeof frame === "string") {
          const msg = JSON.parse(frame) as { type: string; id: string };
          if (msg.type === "write_start") {
            // Deliberately hold off write_ready so the caller interrupts mid-upload.
            return;
          }
          emit(JSON.stringify({ type: "ok", id: msg.id }));
        }
      });

      const nextOp = await Effect.runPromise(
        Effect.scoped(
          Effect.gen(function* () {
            const files = yield* openFilesSession({
              session: dummySession("files:read files:write"),
            });
            const uploadFiber = yield* files
              .write("/tmp/interrupted.bin", "partial-data")
              .pipe(Effect.forkChild);
            yield* Effect.sleep(Duration.millis(15));
            yield* Fiber.interrupt(uploadFiber);
            return yield* Effect.result(files.stat("/tmp/other"));
          }),
        ).pipe(Effect.provide(wsLayer)),
      );

      expect(connections[0]?.closed).toBeDefined();
      expect(Result.isFailure(nextOp)).toBe(true);
      if (Result.isFailure(nextOp)) {
        expect(nextOp.failure).toBeInstanceOf(SandboxSocketError);
        expect(nextOp.failure.message).toContain("interrupted mid-upload");
      }
    });
  });
});
