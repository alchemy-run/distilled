/**
 * A gRPC call that sends while it receives, from a Worker: workerd's own
 * `cloudflare:sockets` against a `node:http2` server. The unit tests in
 * packages/core use a stand-in for the socket.
 */

import { spawn, type ChildProcess } from "node:child_process";
import * as fs from "node:fs";
import * as http2 from "node:http2";
import { createRequire } from "node:module";
import * as net from "node:net";
import * as os from "node:os";
import * as path from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { descriptors } from "../../../packages/boxd/src/descriptors.ts";
import {
  decodeMessageOrThrow,
  encodeMessageOrThrow,
  frame,
  FrameReader,
} from "../../../packages/core/src/protobuf.ts";

const WORKERD = path.join(
  path.dirname(createRequire(import.meta.url).resolve("workerd/package.json")),
  "bin",
  "workerd",
);

const config = (port: number) => `using Workerd = import "/workerd/workerd.capnp";

const config :Workerd.Config = (
  services = [
    (name = "main", worker = .main),
    (name = "internet", network = (allow = ["public", "private"])),
  ],
  sockets = [ (name = "http", address = "127.0.0.1:${port}", http = (), service = "main") ],
);

const main :Workerd.Worker = (
  modules = [ (name = "main.mjs", esModule = embed "main.mjs") ],
  compatibilityDate = "2026-10-01",
);
`;

interface Call {
  /** The client ended its side. */
  ended: boolean;
  closed: boolean;
}
const calls: Call[] = [];

/** `cat`: sends stdin back, then exit code 7. No machine is named `gone`. */
const server = http2.createServer();
server.on("stream", (stream: http2.ServerHttp2Stream, headers: http2.IncomingHttpHeaders) => {
  const [request, response] = descriptors.methods[String(headers[":path"])]!;
  const call: Call = { ended: false, closed: false };
  calls.push(call);
  let trailers: Record<string, string> = { "grpc-status": "0" };
  const send = (chunk: object) =>
    stream.write(frame(encodeMessageOrThrow(descriptors, response, chunk)));
  stream.respond({ ":status": 200, "content-type": "application/grpc" }, { waitForTrailers: true });
  stream.on("wantTrailers", () => stream.sendTrailers(trailers));
  stream.on("error", () => {});
  stream.on("close", () => (call.closed = true));
  const reader = new FrameReader(1 << 24);
  stream.on("data", (bytes: Uint8Array) => {
    for (const payload of reader.pushOrThrow(new Uint8Array(bytes))) {
      const chunk = decodeMessageOrThrow(descriptors, request, payload) as Record<string, string>;
      if (chunk.vmId === "gone") {
        trailers = { "grpc-status": "5", "grpc-message": "no such machine" };
        stream.end();
      } else if (chunk.data) send({ data: chunk.data });
    }
  });
  stream.on("end", () => {
    if (stream.aborted || stream.writableEnded) return;
    call.ended = true;
    send({ exitCode: 7 });
    stream.end();
  });
});

const listen = (listener: net.Server | http2.Http2Server) =>
  new Promise<number>((resolve) =>
    listener.listen(0, "127.0.0.1", () => resolve((listener.address() as net.AddressInfo).port)),
  );
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let dir: string;
let worker: string;
let api: string;
let workerd: ChildProcess;

const get = async (program: string): Promise<unknown> => {
  const url = `${worker}${program}?api=${encodeURIComponent(api)}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  return response.json();
};

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "distilled-two-way-grpc-"));
  const { build } = await import("esbuild");
  await build({
    entryPoints: [path.join(import.meta.dirname, "../fixtures/two-way-grpc-worker.mjs")],
    outfile: path.join(dir, "main.mjs"),
    bundle: true,
    format: "esm",
    platform: "browser",
    conditions: ["bun", "workerd", "worker", "browser"],
    external: ["node:*", "cloudflare:*"],
    logLevel: "silent",
  });
  api = `http://127.0.0.1:${await listen(server)}`;
  const probe = net.createServer();
  const port = await listen(probe);
  await new Promise((resolve) => probe.close(resolve));
  worker = `http://127.0.0.1:${port}`;
  fs.writeFileSync(path.join(dir, "config.capnp"), config(port));
  workerd = spawn(WORKERD, ["serve", "config.capnp"], { cwd: dir, stdio: "inherit" });
  for (let i = 0; i < 100; i++) {
    if (
      await fetch(worker).then(
        (r) => r.ok,
        () => false,
      )
    )
      return;
    await sleep(100);
  }
  throw new Error("workerd did not start");
});

afterAll(() => {
  workerd?.kill();
  server.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

it("sends after the server has answered", async () => {
  expect(await get("/talk")).toEqual(["0", "1", "2", "3", 7]);
});

it("holds several calls open at once", async () => {
  const replies = await Promise.all(Array.from({ length: 5 }, () => get("/talk")));
  expect(replies).toEqual(Array.from({ length: 5 }, () => ["0", "1", "2", "3", 7]));
});

it("sends and receives past the flow-control windows", async () => {
  expect(await get("/big")).toBe(3_000_000);
});

it("fails with the service's typed error", async () => {
  expect(await get("/gone")).toBe("NotFound");
});

it("a call left early is cut, never ended", async () => {
  const before = calls.length;
  expect(await get("/leave")).toBe("left");
  for (let i = 0; i < 100 && calls[before]?.closed !== true; i++) await sleep(20);
  expect(calls[before]).toEqual({ ended: false, closed: true });
});
