import assert from "node:assert/strict";
import { InvalidInput } from "@distilled.cloud/core/errors";
import * as ResponseValidation from "@distilled.cloud/core/response-validation";
import * as S from "@distilled.cloud/core/schema-lite";
import type { Operation } from "@distilled.cloud/s3/client/operation";
import { withEffects } from "@distilled.cloud/s3/client/protocol";
import type { Response } from "@distilled.cloud/s3/client/response";
import { encodeMessage, stringHeader } from "@distilled.cloud/s3/eventstream/codec";
import { restXmlProtocol as restXml } from "@distilled.cloud/s3/protocols/rest-xml";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { describe, it } from "vitest";
import * as Credentials from "../../src/credentials.ts";
import * as Endpoint from "../../src/endpoint.ts";
import { ParseError } from "../../src/errors.ts";
import { awsQueryProtocol as awsQuery } from "../../src/protocols/aws-query.ts";
import { ec2QueryProtocol as ec2Query } from "../../src/protocols/ec2-query.ts";
import * as Region from "../../src/region.ts";
import * as Retry from "../../src/retry.ts";
import * as S3Control from "../../src/services/s3-control.ts";
import * as S3 from "../../src/services/s3.ts";
import * as SigV4 from "../../src/sigv4.ts";
import * as T from "../../src/traits.ts";

// The handlers with effect-returning serializeRequest / deserializeResponse.
const awsQueryProtocol = (op: Operation) => withEffects(awsQuery(op));
const ec2QueryProtocol = (op: Operation) => withEffects(ec2Query(op));
const restXmlProtocol = (op: Operation) => withEffects(restXml(op));

const response = (body: string, status = 200): Response => ({
  body,
  status,
  statusText: "",
  headers: {},
});
const input = S.Any.annotate({ identifier: "ListRequest" });
const output = S.Struct({
  name: S.String,
  count: S.Number,
  enabled: S.Boolean,
  items: S.Array(S.String),
}).annotate({ identifier: "ListResponse" });
const operation = { input, output, errors: [] };

for (const [name, protocol] of Object.entries({
  awsQueryProtocol,
  ec2QueryProtocol,
  restXmlProtocol,
})) {
  describe(name, () => {
    const handler = protocol(operation);
    const members =
      "<name> a&amp;b&#x1F600; </name><count> 02 </count><enabled> true </enabled><items><member>x</member><member>y</member></items>";
    const body =
      name === "awsQueryProtocol"
        ? `<ListResponse xmlns="urn:test"><ListResult>${members}</ListResult></ListResponse>`
        : `<ListResponse xmlns="urn:test">${members}</ListResponse>`;

    it("decodes response wrappers and schema-directed primitives/lists", () => {
      assert.deepEqual(Effect.runSync(handler.deserializeResponse(response(body))), {
        name: " a&b😀 ",
        count: 2,
        enabled: true,
        items: ["x", "y"],
      });
    });

    it("reads UTF-8 XML split across HTTP chunks", async () => {
      const bytes = new TextEncoder().encode(body.replace("&#x1F600;", "😀"));
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          // One byte per chunk includes splits inside the emoji's UTF-8 sequence.
          for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
          controller.close();
        },
      });
      assert.deepEqual(
        await Effect.runPromise(handler.deserializeResponse({ ...response(""), body: stream })),
        {
          name: " a&b😀 ",
          count: 2,
          enabled: true,
          items: ["x", "y"],
        },
      );
    });

    it("accepts empty successful response bodies", () => {
      assert.deepEqual(Effect.runSync(handler.deserializeResponse(response(""))), {});
    });

    for (const method of ["deserializeResponse", "deserializeError"] as const) {
      it(`${method} reports malformed XML as ParseError, not a defect`, () => {
        const result = Effect.runSync(
          Effect.flip(
            handler[method](
              response(
                "<ListResponse><bad></ListResponse>",
                method === "deserializeError" ? 400 : 200,
              ),
            ),
          ).pipe(Effect.provide(ResponseValidation.strict)),
        );
        assert.ok(result instanceof ParseError);
      });
    }

    it("deserializeResponse returns malformed XML as read in lenient mode", () => {
      assert.equal(
        Effect.runSync(handler.deserializeResponse(response("<ListResponse><bad></ListResponse>"))),
        "<ListResponse><bad></ListResponse>",
      );
    });

    it("decodes the protocol's error envelope", () => {
      const error = "<Error><Code>Denied</Code><Message>A &amp; B &#65;</Message></Error>";
      const body =
        name === "ec2QueryProtocol"
          ? `<Response><Errors>${error}</Errors><RequestID>req</RequestID></Response>`
          : name === "awsQueryProtocol"
            ? `<ErrorResponse>${error}<RequestId>req</RequestId></ErrorResponse>`
            : error;
      assert.deepEqual(Effect.runSync(handler.deserializeError(response(body, 400))), {
        errorCode: "Denied",
        data: {
          Message: "A & B A",
          ...(name === "ec2QueryProtocol"
            ? { RequestID: "req" }
            : name === "awsQueryProtocol"
              ? { RequestId: "req" }
              : {}),
        },
      });
    });
  });
}

describe("REST XML bindings", () => {
  it("decodes attributes, renamed elements, flattened lists, and empty strings", () => {
    const output = S.Struct({
      id: S.String.pipe(T.XmlAttribute()),
      key: S.String.pipe(T.XmlName("Key")),
      values: S.Array(S.String).pipe(T.XmlFlattened(), T.XmlName("item")),
      empty: S.String,
    }).annotate({ identifier: "R" });
    const handler = restXmlProtocol({ input, output, errors: [] });
    assert.deepEqual(
      Effect.runSync(
        handler.deserializeResponse(
          response('<R id="001"><Key> key </Key><item>a</item><item>b</item><empty/></R>'),
        ),
      ),
      {
        id: "001",
        key: " key ",
        values: ["a", "b"],
        empty: "",
      },
    );
  });

  it("decodes structured HTTP payloads", () => {
    const output = S.Struct({
      payload: S.Struct({ Key: S.String }).annotate({ identifier: "Data" }).pipe(T.HttpPayload()),
    });
    const handler = restXmlProtocol({ input, output, errors: [] });
    assert.deepEqual(
      Effect.runSync(handler.deserializeResponse(response("<Data><Key>a&amp;b</Key></Data>"))),
      { payload: { Key: "a&b" } },
    );
  });

  it("decodes S3 unwrapped text with a namespace attribute", () => {
    const output = S.Struct({ LocationConstraint: S.String })
      .annotate({ identifier: "LocationConstraint" })
      .pipe(T.S3UnwrappedXmlOutput());
    const handler = restXmlProtocol({ input, output, errors: [] });
    assert.deepEqual(
      Effect.runSync(
        handler.deserializeResponse(
          response('<LocationConstraint xmlns="urn:s3">eu-west-1</LocationConstraint>'),
        ),
      ),
      { LocationConstraint: "eu-west-1" },
    );
    assert.deepEqual(
      Effect.runSync(handler.deserializeResponse(response('<LocationConstraint xmlns="urn:s3"/>'))),
      {},
    );
  });

  it("retains S3 empty-body and HTML error handling", () => {
    const handler = restXmlProtocol(operation);
    assert.deepEqual(Effect.runSync(handler.deserializeError(response("", 404))), {
      errorCode: "NotFound",
      data: {},
    });
    assert.deepEqual(
      Effect.runSync(
        handler.deserializeError(
          response("<html><li>Code: SlowDown</li><li>Message: retry</li></html>", 503),
        ),
      ),
      { errorCode: "SlowDown", data: { Message: "retry" } },
    );
  });
});

it("AWS Query decodes maps and empty list wrappers", () => {
  const output = S.Struct({
    tags: S.Record(S.String, S.String),
    items: S.Array(S.String),
  });
  const handler = awsQueryProtocol({ input, output, errors: [] });
  assert.deepEqual(
    Effect.runSync(
      handler.deserializeResponse(
        response(
          "<R><ListResult><tags><entry><key>a</key><value> x </value></entry><entry><key>b</key><value/></entry></tags><items/></ListResult></R>",
        ),
      ),
    ),
    { tags: { a: " x ", b: "" }, items: [] },
  );
});

it("REST XML event payloads retain the synchronous raw-text fallback", async () => {
  const output = S.Struct({
    events: T.EventStream(S.Unknown).pipe(T.HttpPayload()),
  });
  const handler = restXmlProtocol({ input, output, errors: [] });
  const frames = await Promise.all(
    ["<R>a&amp;b</R>", "<R>", ""].map((xml) =>
      Effect.runPromise(
        encodeMessage({
          headers: {
            ":message-type": stringHeader("event"),
            ":event-type": stringHeader("Record"),
          },
          payload: new TextEncoder().encode(xml),
        }),
      ),
    ),
  );
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const frame of frames) controller.enqueue(frame);
      controller.close();
    },
  });
  const result = Effect.runSync(handler.deserializeResponse({ ...response(""), body })) as {
    events: Stream.Stream<unknown, Error>;
  };
  const events = await Effect.runPromise(Stream.runCollect(result.events));
  assert.deepEqual(JSON.parse(JSON.stringify(events)), [
    { Record: { R: "a&b" } },
    { Record: { payload: "<R>" } },
    { Record: {} },
  ]);
});

// Public AWS example keys and a dummy session token; requests use an in-memory HTTP client.
const credentials = {
  accessKeyId: Redacted.make("AKIAIOSFODNN7EXAMPLE"),
  secretAccessKey: Redacted.make("wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"),
  region: "us-east-1" as Region.RegionName,
  sessionToken: Redacted.make("SESSION+/="),
};

const capture = <A, E>(
  operation: Effect.Effect<A, E, Credentials.Credentials | HttpClient.HttpClient>,
  body?: string,
  // Pinned by default; pass `Region.of(...)` to let the endpoint rules resolve it.
  endpoint: Layer.Layer<never> = Endpoint.of("https://s3.us-east-1.amazonaws.com"),
) =>
  Effect.gen(function* () {
    const requests: HttpClientRequest.HttpClientRequest[] = [];
    const client = HttpClient.make((request) =>
      Effect.sync(() => {
        requests.push(request);
        return HttpClientResponse.fromWeb(
          request,
          new Response(
            body ??
              (request.method === "POST"
                ? '<InitiateMultipartUploadResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Bucket>examplebucket</Bucket><Key>reports/part.md</Key><UploadId>upload-id</UploadId></InitiateMultipartUploadResult>'
                : ""),
            {
              headers: {
                "content-type": "application/xml",
                etag: '"object-etag"',
              },
            },
          ),
        );
      }),
    );
    const output = yield* operation.pipe(
      Effect.provide(
        Layer.mergeAll(
          Layer.succeed(HttpClient.HttpClient, client),
          Layer.succeed(Credentials.Credentials, Effect.succeed(credentials)),
          endpoint,
        ),
      ),
    );
    assert.equal(requests.length, 1);
    return { output, request: requests[0]! };
  });

const captureSigned = <A, E>(
  operation: Effect.Effect<A, E, Credentials.Credentials | HttpClient.HttpClient>,
) =>
  Effect.gen(function* () {
    const { request } = yield* capture(operation);
    assert.match(request.headers["x-amz-date"], /^\d{8}T\d{6}Z$/);
    const signedHeaderNames = request.headers.authorization
      .split("SignedHeaders=")[1]!
      .split(",")[0]!
      .split(";");

    // Re-sign the exact headers sent to the HTTP transport.
    const signed = yield* SigV4.sign({
      method: request.method,
      url: request.url,
      headers: Object.fromEntries(signedHeaderNames.map((name) => [name, request.headers[name]])),
      accessKeyId: Redacted.value(credentials.accessKeyId),
      secretAccessKey: credentials.secretAccessKey,
      sessionToken: credentials.sessionToken,
      service: "s3",
      region: credentials.region,
      datetime: request.headers["x-amz-date"],
    });
    for (const [name, value] of Object.entries(signed.headers)) {
      assert.equal(request.headers[name], value);
    }
    assert.equal(request.headers.authorization, signed.headers.authorization);
    assert.equal(request.headers["x-amz-security-token"], "SESSION+/=");
    assert.equal(request.headers["x-amz-content-sha256"], "UNSIGNED-PAYLOAD");
    return request;
  });

const bucket = { Bucket: "examplebucket" };
const xmlns = "http://s3.amazonaws.com/doc/2006-03-01/";

const notificationXml = (content: string) =>
  `<NotificationConfiguration xmlns="${xmlns}">${content}</NotificationConfiguration>`;

const getNotifications = (body: string) =>
  capture(S3.getBucketNotificationConfiguration(bucket), body);

describe("AwsProtocol REST-XML empty values", () => {
  for (const element of [
    "<EventBridgeConfiguration/>",
    "<EventBridgeConfiguration></EventBridgeConfiguration>",
    `<EventBridgeConfiguration xmlns="${xmlns}"/>`,
  ]) {
    it(`preserves the modeled empty structure in ${element}`, async () => {
      const { output } = await Effect.runPromise(getNotifications(notificationXml(element)));
      assert.deepEqual(output.EventBridgeConfiguration, {});
      assert.equal(output.QueueConfigurations, undefined);
      assert.equal(output.TopicConfigurations, undefined);
      assert.equal(output.LambdaFunctionConfigurations, undefined);
    });
  }

  for (const body of [notificationXml(""), `<NotificationConfiguration xmlns="${xmlns}"/>`]) {
    it(`does not invent EventBridgeConfiguration in ${body}`, async () => {
      const { output } = await Effect.runPromise(getNotifications(body));
      assert.equal(output.EventBridgeConfiguration, undefined);
      assert.deepEqual(output, {});
    });
  }

  it("serializes EventBridgeConfiguration {} and decodes it back", async () => {
    const { request } = await Effect.runPromise(
      capture(
        S3.putBucketNotificationConfiguration({
          ...bucket,
          NotificationConfiguration: {
            EventBridgeConfiguration: {},
            QueueConfigurations: [],
            TopicConfigurations: [],
            LambdaFunctionConfigurations: [],
          },
        }),
        "",
      ),
    );
    assert.equal(request.method, "PUT");
    assert.equal(new URL(request.url).searchParams.has("notification"), true);
    assert.equal(request.headers["content-type"], "application/xml");
    const web = await Effect.runPromise(HttpClientRequest.toWeb(request));
    const body = await web.text();
    assert.equal(body, notificationXml("<EventBridgeConfiguration></EventBridgeConfiguration>"));
    const { output } = await Effect.runPromise(getNotifications(body));
    assert.deepEqual(output.EventBridgeConfiguration, {});
  });

  it("serializes an absent EventBridgeConfiguration without an element", async () => {
    const { request } = await Effect.runPromise(
      capture(
        S3.putBucketNotificationConfiguration({
          ...bucket,
          NotificationConfiguration: {},
        }),
        "",
      ),
    );
    const web = await Effect.runPromise(HttpClientRequest.toWeb(request));
    assert.equal(await web.text(), notificationXml(""));
  });

  it("preserves empty strings without coercing empty numbers or booleans", async () => {
    const { output } = await Effect.runPromise(
      capture(
        S3.listObjectsV2(bucket),
        `<ListBucketResult xmlns="${xmlns}"><Name>examplebucket</Name><Prefix/><Delimiter></Delimiter><MaxKeys/><IsTruncated/><KeyCount>0</KeyCount></ListBucketResult>`,
      ),
    );
    assert.equal(output.Name, "examplebucket");
    assert.equal(output.Prefix, "");
    assert.equal(output.Delimiter, "");
    assert.equal(output.MaxKeys, undefined);
    assert.equal(output.IsTruncated, undefined);
    assert.equal(output.KeyCount, 0);
    assert.equal(output.Contents, undefined);
  });

  for (const [content, expected] of [
    ["<RoutingRules/>", []],
    ["<RoutingRules></RoutingRules>", []],
    ["", undefined],
  ] as const) {
    it(`reads an empty wrapped list as [] and an absent one as undefined: ${content}`, async () => {
      const { output } = await Effect.runPromise(
        capture(
          S3.getBucketWebsite(bucket),
          `<WebsiteConfiguration xmlns="${xmlns}"><IndexDocument><Suffix>index.html</Suffix></IndexDocument>${content}</WebsiteConfiguration>`,
        ),
      );
      assert.deepEqual(output.IndexDocument, { Suffix: "index.html" });
      assert.deepEqual(output.RoutingRules, expected);
    });
  }

  it("preserves empty structures with optional members inside a list", async () => {
    const { output } = await Effect.runPromise(
      capture(
        S3.getBucketWebsite(bucket),
        `<WebsiteConfiguration xmlns="${xmlns}"><RoutingRules><RoutingRule><Condition/><Redirect/></RoutingRule></RoutingRules></WebsiteConfiguration>`,
      ),
    );
    assert.deepEqual(output.RoutingRules, [{ Condition: {}, Redirect: {} }]);
  });

  it("reads an empty map as {} and an empty timestamp as empty", async () => {
    const { output } = await Effect.runPromise(
      capture(
        S3Control.getAccessPoint({
          AccountId: "123456789012",
          Name: "example-access-point",
        }),
        "<GetAccessPointResult><Name>example-access-point</Name><Endpoints/><CreationDate/><PublicAccessBlockConfiguration/></GetAccessPointResult>",
      ),
    );
    assert.equal(output.Name, "example-access-point");
    assert.deepEqual(output.Endpoints, {});
    assert.equal(String(output.CreationDate), "");
    assert.deepEqual(output.PublicAccessBlockConfiguration, {});
  });
});

describe("AwsProtocol REST-XML 2xx bodies that are not the output", () => {
  const complete = S3.completeMultipartUpload({ ...bucket, Key: "k", UploadId: "u" });
  const errorXml = "<Error><Code>InternalError</Code><Message>Please try again.</Message></Error>";

  for (const [name, body] of [
    ["an <Error> body", `<?xml version="1.0" encoding="UTF-8"?>\n${errorXml}`],
    [
      "an <Error> body after keep-alive whitespace",
      `<?xml version="1.0" encoding="UTF-8"?>\n   \n${errorXml}`,
    ],
  ] as const) {
    it(`fails a 200 with ${name} as S3's error`, async () => {
      const error = await Effect.runPromise(Effect.flip(capture(complete, body).pipe(Retry.none)));
      assert.equal(error._tag, "InternalError");
      assert.equal(error.message, "Please try again.");
    });
  }

  it("keeps the real 200 status on an error code the operation does not declare", async () => {
    const body = "<Error><Code>SomethingNew</Code><Message>m</Message></Error>";
    const error = await Effect.runPromise(Effect.flip(capture(complete, body).pipe(Retry.none)));
    assert.equal(error._tag, "UnknownAwsError");
    assert.equal((error as { status?: number }).status, 200);
    assert.equal((error as { code?: string }).code, "SomethingNew");
  });

  for (const [name, body] of [
    ["another root element", `<Something xmlns="${xmlns}"><Bucket>b</Bucket></Something>`],
    ["an HTML page", "<html><head><title>Proxy</title></head><body>hello</body></html>"],
  ] as const) {
    it(`fails a 200 with ${name} with ParseError`, async () => {
      const error = await Effect.runPromise(
        Effect.flip(
          capture(S3.listObjectsV2(bucket), body).pipe(Effect.provide(ResponseValidation.strict)),
        ),
      );
      assert.ok(error instanceof ParseError);
      assert.match(error.message, /root element <ListBucketResult>/);
    });
  }

  it("reads the output's own root element as before", async () => {
    const { output } = await Effect.runPromise(
      capture(
        complete,
        `<CompleteMultipartUploadResult xmlns="${xmlns}"><Bucket>b</Bucket><Key>k</Key></CompleteMultipartUploadResult>`,
      ),
    );
    assert.equal(output.Bucket, "b");
    assert.equal(output.Key, "k");
  });
});

const object = { Bucket: "examplebucket", Key: "reports/part.md" };

describe("Region.fromEnv", () => {
  it("fails the operation with MissingRegion when no region is set", async () => {
    const saved = [process.env.AWS_REGION, process.env.AWS_DEFAULT_REGION];
    delete process.env.AWS_REGION;
    delete process.env.AWS_DEFAULT_REGION;
    try {
      const error = await Effect.runPromise(
        Effect.flip(capture(S3.headBucket({ Bucket: "b" }), undefined, Region.fromEnv())),
      );
      assert.equal(error._tag, "Alchemy::AWS::MissingRegion");
    } finally {
      if (saved[0] !== undefined) process.env.AWS_REGION = saved[0];
      if (saved[1] !== undefined) process.env.AWS_DEFAULT_REGION = saved[1];
    }
  });
});

// A dotted name cannot be virtual-hosted, so the endpoint rules pick path
// style and the resolved endpoint already ends in `/{Bucket}`.
describe("AwsProtocol S3 path-style addressing", () => {
  const dotted = { Bucket: "my.dotted.bucket" };
  const region = Region.of("us-east-1");

  it("puts a dotted bucket in the path once", async () => {
    const { request } = await Effect.runPromise(capture(S3.headBucket(dotted), undefined, region));
    assert.equal(new URL(request.url).pathname, "/my.dotted.bucket");
  });

  it("keeps the object key after a dotted bucket", async () => {
    const { request } = await Effect.runPromise(
      capture(S3.getObject({ ...dotted, Key: "a.txt" }), undefined, region),
    );
    assert.equal(new URL(request.url).pathname, "/my.dotted.bucket/a.txt");
  });
});

describe("AwsProtocol REST-XML greedy {Key+} label", () => {
  for (const [Key, path] of [
    ["reports/2024/part.md", "/reports/2024/part.md"],
    ["dir/a b+c~(x)!/é%.txt", "/dir/a%20b%2Bc~%28x%29%21/%C3%A9%25.txt"],
    ["/leading", "//leading"],
    ["trailing/", "/trailing/"],
  ] as const) {
    it(`GetObject keeps "/" in ${JSON.stringify(Key)}`, async () => {
      const request = await Effect.runPromise(captureSigned(S3.getObject({ ...bucket, Key })));
      assert.equal(request.method, "GET");
      const url = new URL(request.url);
      // The custom endpoint resolves path-style, so the bucket leads the path.
      assert.equal(url.pathname, `/examplebucket${path}`);
    });
  }
});

/** The operation's failure, after checking that no request reached the HTTP client. */
const refused = <A, E>(
  operation: Effect.Effect<A, E, Credentials.Credentials | HttpClient.HttpClient>,
  endpoint: Layer.Layer<never> = Endpoint.of("https://s3.us-east-1.amazonaws.com"),
) =>
  Effect.gen(function* () {
    const requests: HttpClientRequest.HttpClientRequest[] = [];
    const client = HttpClient.make((request) =>
      Effect.sync(() => {
        requests.push(request);
        return HttpClientResponse.fromWeb(request, new Response(""));
      }),
    );
    const error = yield* Effect.flip(
      operation.pipe(
        Effect.provide(
          Layer.mergeAll(
            Layer.succeed(HttpClient.HttpClient, client),
            Layer.succeed(Credentials.Credentials, Effect.succeed(credentials)),
            endpoint,
          ),
        ),
      ),
    );
    assert.equal(requests.length, 0);
    return error;
  });

// The URL parser resolves a `.` or `..` segment, and an empty label drops a
// path segment, so each would address another resource.
describe("AwsProtocol path labels that would address another resource", () => {
  for (const Key of ["", ".", "..", "../other/k", "a/./b", "a/../../b"]) {
    it(`DeleteObject fails with InvalidInput for Key ${JSON.stringify(Key)}`, async () => {
      const error = await Effect.runPromise(refused(S3.deleteObject({ ...bucket, Key })));
      assert.ok(error instanceof InvalidInput);
      assert.equal(error.member, "Key");
    });
  }

  for (const Bucket of ["", ".", ".."]) {
    it(`DeleteBucket fails with InvalidInput for Bucket ${JSON.stringify(Bucket)}`, async () => {
      const error = await Effect.runPromise(refused(S3.deleteBucket({ Bucket })));
      assert.ok(error instanceof InvalidInput);
      assert.equal(error.member, "Bucket");
    });
  }

  for (const Key of ["...", ".hidden", "a/.b/c", "a//b", "%2E%2E"]) {
    it(`GetObject sends Key ${JSON.stringify(Key)} as written`, async () => {
      const request = await Effect.runPromise(captureSigned(S3.getObject({ ...bucket, Key })));
      const path = Key.split("/").map(encodeURIComponent).join("/");
      assert.equal(new URL(request.url).pathname, `/examplebucket/${path}`);
    });
  }

  for (const RequestRoute of ["attacker.invalid/", "a?b", "a#b", "user@host", ""]) {
    it(`WriteGetObjectResponse fails with InvalidInput for RequestRoute ${JSON.stringify(RequestRoute)}`, async () => {
      const error = await Effect.runPromise(
        refused(
          S3.writeGetObjectResponse({ RequestRoute, RequestToken: "t" }),
          Region.of("us-east-1"),
        ),
      );
      assert.ok(error instanceof InvalidInput);
      assert.equal(error.member, "RequestRoute");
    });
  }

  it("WriteGetObjectResponse puts a valid RequestRoute in front of the host", async () => {
    const { request } = await Effect.runPromise(
      capture(
        S3.writeGetObjectResponse({ RequestRoute: "io-a1c1d5c7", RequestToken: "t" }),
        undefined,
        Region.of("us-east-1"),
      ),
    );
    assert.equal(new URL(request.url).host, "io-a1c1d5c7.s3-object-lambda.us-east-1.amazonaws.com");
  });
});

describe("AwsProtocol Content-Type serialization", () => {
  it("preserves CreateMultipartUpload ContentType with an empty body", async () => {
    const request = await Effect.runPromise(
      captureSigned(S3.createMultipartUpload({ ...object, ContentType: "text/markdown" })),
    );
    assert.equal(request.method, "POST");
    assert.equal(new URL(request.url).searchParams.has("uploads"), true);
    assert.equal(request.body._tag, "Empty");
    assert.equal(request.headers["content-type"], "text/markdown");
    assert.equal(request.headers["content-length"], undefined);

    const web = await Effect.runPromise(HttpClientRequest.toWeb(request));
    assert.equal(web.headers.get("content-type"), "text/markdown");
    assert.equal(web.headers.get("authorization"), request.headers.authorization);
    assert.equal(await web.text(), "");
  });

  it("does not add Content-Type when CreateMultipartUpload omits it", async () => {
    const request = await Effect.runPromise(captureSigned(S3.createMultipartUpload(object)));
    assert.equal(request.body._tag, "Empty");
    assert.equal(request.headers["content-type"], undefined);
    assert.equal(request.headers["content-length"], undefined);

    const web = await Effect.runPromise(HttpClientRequest.toWeb(request));
    assert.equal(web.headers.has("content-type"), false);
    assert.equal(await web.text(), "");
  });

  const content = "# Multipart metadata\n";
  for (const [name, Body] of [
    ["text", content],
    ["bytes", new TextEncoder().encode(content)],
  ] as const) {
    it(`preserves modeled Content-Type and ${name} in a regular PutObject body`, async () => {
      const request = await Effect.runPromise(
        captureSigned(S3.putObject({ ...object, Body, ContentType: "text/markdown" })),
      );
      assert.equal(request.method, "PUT");
      assert.equal(request.body._tag, "Uint8Array");
      assert.equal(request.headers["content-type"], "text/markdown");
      assert.equal(request.headers["content-length"], String(content.length));

      const web = await Effect.runPromise(HttpClientRequest.toWeb(request));
      assert.equal(web.headers.get("content-type"), "text/markdown");
      assert.equal(web.headers.get("authorization"), request.headers.authorization);
      assert.equal(await web.text(), content);
    });
  }

  it("retains the default content type for a regular byte body", async () => {
    const request = await Effect.runPromise(
      captureSigned(S3.putObject({ ...object, Body: new TextEncoder().encode(content) })),
    );
    assert.equal(request.body._tag, "Uint8Array");
    assert.equal(request.headers["content-type"], "application/octet-stream");
    assert.equal(request.headers["content-length"], String(content.length));
    const web = await Effect.runPromise(HttpClientRequest.toWeb(request));
    assert.equal(await web.text(), content);
  });
});

describe("@sensitive resource identifiers", () => {
  const keyArn = "arn:aws:kms:us-east-1:123456789012:key/1234abcd-12ab-34cd-56ef-1234567890ab";
  const encryptionXml = `<ServerSideEncryptionConfiguration xmlns="${xmlns}"><Rule><ApplyServerSideEncryptionByDefault><SSEAlgorithm>aws:kms</SSEAlgorithm><KMSMasterKeyID>${keyArn}</KMSMasterKeyID></ApplyServerSideEncryptionByDefault><BucketKeyEnabled>true</BucketKeyEnabled></Rule></ServerSideEncryptionConfiguration>`;

  it("sends a KMS key ARN as a plain string", async () => {
    const { request } = await Effect.runPromise(
      capture(
        S3.putBucketEncryption({
          ...bucket,
          ServerSideEncryptionConfiguration: {
            Rules: [
              {
                ApplyServerSideEncryptionByDefault: {
                  SSEAlgorithm: "aws:kms",
                  KMSMasterKeyID: keyArn,
                },
                BucketKeyEnabled: true,
              },
            ],
          },
        }),
        "",
      ),
    );
    const web = await Effect.runPromise(HttpClientRequest.toWeb(request));
    assert.match(await web.text(), new RegExp(`<KMSMasterKeyID>${keyArn}</KMSMasterKeyID>`));
  });

  it("reads a KMS key ARN as a plain string", async () => {
    const { output } = await Effect.runPromise(
      capture(S3.getBucketEncryption(bucket), encryptionXml),
    );
    const key =
      output.ServerSideEncryptionConfiguration?.Rules[0]?.ApplyServerSideEncryptionByDefault
        ?.KMSMasterKeyID;
    assert.equal(key, keyArn);
  });

  it("reads an access key id as a plain string and its secret as Redacted", async () => {
    const { output } = await Effect.runPromise(
      capture(
        S3Control.getDataAccess({
          AccountId: "123456789012",
          Target: "s3://bucket/*",
          Permission: "READ",
        }),
        "<GetDataAccessResult><Credentials><AccessKeyId>AKIAIOSFODNN7EXAMPLE</AccessKeyId><SecretAccessKey>secret</SecretAccessKey><SessionToken>token</SessionToken></Credentials></GetDataAccessResult>",
      ),
    );
    assert.equal(output.Credentials?.AccessKeyId, "AKIAIOSFODNN7EXAMPLE");
    assert.equal(Redacted.isRedacted(output.Credentials?.SecretAccessKey), true);
    assert.equal(Redacted.isRedacted(output.Credentials?.SessionToken), true);
  });

  it("keeps a customer-provided key Redacted", async () => {
    const { request } = await Effect.runPromise(
      capture(
        S3.headObject({
          ...bucket,
          Key: "object",
          SSECustomerAlgorithm: "AES256",
          SSECustomerKey: Redacted.make("c2VjcmV0LWtleQ=="),
        }),
        "",
      ),
    );
    assert.equal(request.headers["x-amz-server-side-encryption-customer-key"], "c2VjcmV0LWtleQ==");
  });
});
