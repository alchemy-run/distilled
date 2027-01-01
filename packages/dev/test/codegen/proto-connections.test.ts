import { describe, expect, test } from "vitest";
import { MESSAGE_TRAIT } from "../../src/codegen/message-trait.ts";
import {
  convertStreamedRpcToSmithy,
  parseProto,
  protoDescriptors,
} from "../../src/codegen/proto.ts";

const files = [
  parseProto(
    `syntax = "proto3";
package test.v1;
message Chunk { string text = 1; }
message Write { int64 size = 1; }
service Api {
  rpc Get(Chunk) returns (Chunk);
  rpc Talk(stream Chunk) returns (stream Chunk);
  rpc Upload(stream Chunk) returns (Write);
}`,
    "api.proto",
  ),
];
const convert = (rpcName: string) =>
  convertStreamedRpcToSmithy({
    files,
    namespace: "com.test",
    protoService: "test.v1.Api",
    rpcName,
  });
const messages = (rpcName: string) =>
  Object.fromEntries(
    Object.entries(convert(rpcName).shapes).flatMap(([id, shape]: [string, any]) =>
      shape.type === "operation" ? [[id.split("#")[1], shape.traits[MESSAGE_TRAIT].kind]] : [],
    ),
  );

describe("an RPC that streams its request", () => {
  test("has messages for both sides when it streams its response too", () => {
    expect(messages("Talk")).toEqual({
      Write: "notification",
      Output: "event",
      End: "notification",
    });
  });

  test("has one request for its one response, and a proto message may share a name", () => {
    expect(messages("Upload")).toEqual({ Write: "notification", Finish: "request" });
  });

  test("is the only kind it converts", () => {
    expect(() => convert("Get")).toThrow("not an RPC that streams its request");
  });

  test("has descriptors only when asked for", () => {
    expect(Object.keys(protoDescriptors(files).methods)).toEqual(["/test.v1.Api/Get"]);
    expect(protoDescriptors(files, { streamedRequests: ["Talk", "Upload"] }).methods).toEqual({
      "/test.v1.Api/Get": ["test.v1.Chunk", "test.v1.Chunk"],
      "/test.v1.Api/Talk": ["test.v1.Chunk", "test.v1.Chunk", 1],
      "/test.v1.Api/Upload": ["test.v1.Chunk", "test.v1.Write"],
    });
  });
});
