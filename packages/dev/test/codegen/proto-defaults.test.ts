import { stripTypeScriptTypes } from "node:module";
import * as API from "@distilled.cloud/core/api";
import { restProtocol } from "@distilled.cloud/core/protocol-rest";
import * as S from "@distilled.cloud/core/schema-lite";
import * as T from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import { describe, expect, test } from "vitest";
import { generateService, type SdkSpec } from "../../src/codegen/generator.ts";
import { PROTO_PRELUDE, TS_PROTO_PRELUDE } from "../../src/codegen/prelude.ts";
import {
  convertProtoToSmithy,
  parseProto,
  type ProtoConvertOptions,
} from "../../src/codegen/proto.ts";
import { runValidationModes } from "../../src/testing.ts";

const file = parseProto(`
syntax = "proto3";
package example.v1;

import "google/protobuf/timestamp.proto";
import "google/protobuf/wrappers.proto";

service Machines {
  rpc GetMachine(GetMachineRequest) returns (Machine);
}

message GetMachineRequest {
  string id = 1;
  bool verbose = 2;
  Site site = 3;
  Filter filter = 4;
}

message Filter {
  string query = 1;
}

message Site {
  string name = 1;
}

message Machine {
  string name = 1;
  bool ready = 2;
  int32 cpus = 3;
  int64 disk_bytes = 4;
  double load = 5;
  bytes digest = 6;
  State state = 7;
  repeated string tags = 8;
  map<string, string> labels = 9;
  repeated Disk disks = 10;
  Disk boot = 11;
  Site site = 12;
  optional string note = 13;
  optional int32 exit_code = 14;
  optional State wanted = 15;
  google.protobuf.StringValue owner = 16;
  google.protobuf.Int32Value quota = 17;
  google.protobuf.BoolValue locked = 18;
  google.protobuf.Timestamp created_at = 19;
  oneof source {
    string image = 20;
    int32 snapshot = 21;
    Disk disk = 22;
  }
}

message Disk {
  string id = 1;
  int64 size = 2;
}

enum State {
  STATE_UNSPECIFIED = 0;
  STATE_READY = 1;
}
`);

const spec: SdkSpec = {
  prelude: PROTO_PRELUDE,
  tsPrelude: TS_PROTO_PRELUDE,
  unionStyle: "untagged",
  operationDecl: {
    contextType: "ExampleContext",
    commonErrorType: "ExampleError",
    commonErrorClasses: [],
    protocol: "ExampleProtocol",
  },
};

const generate = (options?: Partial<ProtoConvertOptions>): string =>
  generateService(
    convertProtoToSmithy({
      files: [file],
      namespace: "com.example",
      serviceName: "Machines",
      protoService: "example.v1.Machines",
      ...options,
    }).model,
    spec,
  ).code;

const sent: Array<string> = [];
const ExampleProtocol = restProtocol({
  credentials: Effect.succeed({}),
  baseUrl: () => "https://api.example.test",
  headers: () => ({}),
  unknownError: (info) => info,
  parseError: (info) => info,
});

const evaluate = (code: string): Record<string, any> => {
  const js = stripTypeScriptTypes(code)
    .replace(/^import [^;]*;$/gm, "")
    .replace(/^export /gm, "");
  return new Function("API", "S", "T", "ExampleProtocol", `${js}\nreturn { getMachine };`)(
    API,
    S,
    T,
    ExampleProtocol,
  );
};

const getMachine = (body: unknown, input: Record<string, unknown> = { id: "m1" }) =>
  runValidationModes(evaluate(generate()).getMachine(input), (request) => {
    if (request.body._tag === "Uint8Array") sent.push(new TextDecoder().decode(request.body.body));
    return { body: JSON.stringify(body) };
  });

const defaults = {
  name: "",
  ready: false,
  cpus: 0,
  diskBytes: 0n,
  load: 0,
  digest: "",
  state: "STATE_UNSPECIFIED",
  tags: [],
  labels: {},
  disks: [],
};

describe("proto3 defaults in a JSON response", () => {
  test("only fields without presence decode to a default", async () => {
    const results = await getMachine({});
    for (const mode of ["lenient", "additionalProperties", "strict"] as const) {
      expect(results[mode]).toMatchObject({ _tag: "Success" });
      expect(results[mode]).toHaveProperty("success", defaults);
    }
  });

  test("a message that is present gets its own defaults, one that is absent stays absent", async () => {
    const { strict } = await getMachine({ boot: {}, disks: [{}, { id: "d2" }], site: {} });
    expect(strict).toHaveProperty("success", {
      ...defaults,
      boot: { id: "", size: 0n },
      disks: [
        { id: "", size: 0n },
        { id: "d2", size: 0n },
      ],
      site: { name: "" },
    });
  });

  test("a field with presence keeps a default value the server sent", async () => {
    const body = { note: "", exitCode: 0, wanted: "STATE_UNSPECIFIED", quota: 0, snapshot: 0 };
    const { strict } = await getMachine(body);
    expect(strict).toHaveProperty("success", { ...defaults, ...body });
  });

  test("a request sends no default the caller left out", async () => {
    sent.length = 0;
    await getMachine({}, { id: "m1", site: {}, filter: {} });
    const body = JSON.stringify({ id: "m1", site: {}, filter: {} });
    expect(sent).toEqual([body, body, body]);
  });

  test("a shape only requests reach carries no default", () => {
    const code = generate();
    expect(code).toMatch(/export const Filter = [^;]*"query": S\.optional\(S\.String\),/);
    expect(code).toMatch(
      /export const Site = [^;]*"name": S\.optional\(S\.String\)\.pipe\(S\.withDecodingDefaultKey\(""\)\),/,
    );
  });

  test("a binary SDK carries none: its codec fills them from the descriptors", () => {
    expect(generate({ binary: true })).not.toContain("withDecodingDefaultKey");
  });
});
