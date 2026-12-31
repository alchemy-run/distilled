import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import * as MicrosoftAds from "../src/index.ts";
import * as AdInsight from "../src/services/ad_insight.ts";
import * as Bulk from "../src/services/bulk.ts";
import * as CampaignManagement from "../src/services/campaign_management.ts";
import * as CustomerBilling from "../src/services/customer_billing.ts";
import * as CustomerManagement from "../src/services/customer_management.ts";
import * as Reporting from "../src/services/reporting.ts";

interface CapturedRequest {
  readonly method: string;
  readonly url: string;
  readonly headers: Record<string, string>;
  readonly rawBody: string | undefined;
  readonly body: unknown;
}

const makeStubClient = (
  handler: (req: CapturedRequest) => {
    readonly status: number;
    readonly body: unknown;
    readonly headers?: Record<string, string>;
  },
) => {
  const seen: CapturedRequest[] = [];
  const client = HttpClient.make(
    Effect.fnUntraced(function* (req) {
      let rawBody: string | undefined = undefined;
      let body: unknown = undefined;
      if (req.body._tag === "Uint8Array") {
        rawBody = new TextDecoder().decode(req.body.body);
        body = rawBody.length > 0 ? JSON.parse(rawBody) : undefined;
      }
      const captured: CapturedRequest = {
        method: req.method,
        url: req.url,
        headers: Object.fromEntries(
          Object.entries(req.headers).map(([k, v]) => [k.toLowerCase(), String(v)]),
        ),
        rawBody,
        body,
      };
      seen.push(captured);
      const res = handler(captured);
      return HttpClientResponse.fromWeb(
        req,
        new Response(typeof res.body === "string" ? res.body : JSON.stringify(res.body), {
          status: res.status,
          headers: { "content-type": "application/json", ...res.headers },
        }),
      );
    }),
  );
  return { seen, layer: Layer.succeed(HttpClient.HttpClient, client) };
};

describe("@distilled.cloud/microsoft-ads", () => {
  test("routes all six v13 services to their respective production hosts and sends {} for empty JSON POSTs", async () => {
    const stub = makeStubClient(() => ({ status: 200, body: {} }));
    const live = Layer.mergeAll(
      stub.layer,
      MicrosoftAds.credentials({
        accessToken: Redacted.make("tok-prod"),
        developerToken: Redacted.make("dev-prod"),
        customerId: "1001",
        customerAccountId: "2002",
      }),
    );

    const program = Effect.gen(function* () {
      yield* CampaignManagement.getCampaignsByAccountId({
        AccountId: "2002",
        CampaignType: "Search",
      });
      yield* Bulk.getBulkDownloadStatus({ RequestId: "r1" });
      yield* Reporting.submitGenerateReport({
        ReportRequest: {
          Type: "CampaignPerformanceReportRequest",
          Format: "Csv",
          ReportName: "test",
        },
      });
      yield* AdInsight.getKeywordIdeaCategories({});
      yield* CustomerManagement.getCurrentUser({});
      yield* CustomerBilling.getAccountMonthlySpend({
        AccountId: "2002",
        MonthYear: "2026-12-01T00:00:00Z",
      });
    });

    await Effect.runPromise(program.pipe(MicrosoftAds.Retry.none, Effect.provide(live)));

    expect(stub.seen.map((r) => new URL(r.url).origin)).toEqual([
      "https://campaign.api.bingads.microsoft.com",
      "https://bulk.api.bingads.microsoft.com",
      "https://reporting.api.bingads.microsoft.com",
      "https://adinsight.api.bingads.microsoft.com",
      "https://clientcenter.api.bingads.microsoft.com",
      "https://clientcenter.api.bingads.microsoft.com",
    ]);
    expect(stub.seen[0]!.headers.authorization).toBe("Bearer tok-prod");
    expect(stub.seen[0]!.headers.developertoken).toBe("dev-prod");
    expect(stub.seen[0]!.headers.customerid).toBe("1001");
    expect(stub.seen[0]!.headers.customeraccountid).toBe("2002");

    // Empty-object POSTs must transmit `{}` with `application/json`.
    expect(stub.seen[3]!.rawBody).toBe("{}");
    expect(stub.seen[3]!.headers["content-type"]).toContain("application/json");
    expect(stub.seen[4]!.rawBody).toBe("{}");
    expect(stub.seen[4]!.headers["content-type"]).toContain("application/json");
  });

  test("sandbox layer defaults universal token and accountScope preserves rotating tokens and explicit clearing", async () => {
    const stub = makeStubClient(() => ({ status: 200, body: { Campaigns: [] } }));
    let counter = 0;
    const rotatingCreds = Layer.effect(
      MicrosoftAds.Credentials,
      Effect.succeed(
        Effect.suspend(() =>
          Effect.orDie(
            MicrosoftAds.check({
              accessToken: Redacted.make(`tok-${++counter}`),
              developerToken: Redacted.make(MicrosoftAds.SANDBOX_DEVELOPER_TOKEN),
              environment: "sandbox",
              customerId: "1000",
              customerAccountId: "2000",
              ...MicrosoftAds.SANDBOX_ENDPOINTS,
            }),
          ),
        ),
      ),
    );
    const scopedCreds = MicrosoftAds.accountScope({
      customerId: "8001",
      customerAccountId: "9001",
    }).pipe(Layer.provide(rotatingCreds));
    const clearedCreds = MicrosoftAds.accountScope({
      customerAccountId: null,
    }).pipe(Layer.provide(rotatingCreds));

    const program = Effect.gen(function* () {
      yield* CustomerManagement.getCurrentUser({}).pipe(
        Effect.provide(Layer.merge(stub.layer, clearedCreds)),
      );
      yield* CampaignManagement.deleteCampaigns({
        AccountId: "9001",
        CampaignIds: ["11", "22"],
      }).pipe(Effect.provide(Layer.merge(stub.layer, scopedCreds)));
      yield* CampaignManagement.getCampaignsByAccountId({
        AccountId: "9001",
        CampaignType: "Search",
      }).pipe(Effect.provide(Layer.merge(stub.layer, scopedCreds)));
    });

    await Effect.runPromise(program.pipe(MicrosoftAds.Retry.none));

    expect(stub.seen[0]!.url).toBe(
      "https://clientcenter.api.sandbox.bingads.microsoft.com/CustomerManagement/v13/CurrentUser/Query",
    );
    expect(stub.seen[0]!.headers.authorization).toBe("Bearer tok-1");
    expect(stub.seen[0]!.headers.developertoken).toBe(MicrosoftAds.SANDBOX_DEVELOPER_TOKEN);
    expect(stub.seen[0]!.headers.customerid).toBe("1000");
    expect(stub.seen[0]!.headers.customeraccountid).toBeUndefined();

    // Two calls under the same `accountScope` must still resolve fresh tokens.
    expect(stub.seen[1]!.method).toBe("DELETE");
    expect(stub.seen[1]!.url).toBe(
      "https://campaign.api.sandbox.bingads.microsoft.com/CampaignManagement/v13/Campaigns",
    );
    expect(stub.seen[1]!.headers.authorization).toBe("Bearer tok-2");
    expect(stub.seen[1]!.headers.customerid).toBe("8001");
    expect(stub.seen[1]!.headers.customeraccountid).toBe("9001");
    expect(stub.seen[1]!.body).toEqual({ AccountId: "9001", CampaignIds: ["11", "22"] });

    expect(stub.seen[2]!.headers.authorization).toBe("Bearer tok-3");
    expect(stub.seen[2]!.headers.customerid).toBe("8001");
    expect(stub.seen[2]!.headers.customeraccountid).toBe("9001");
  });

  test("classifies Microsoft Advertising ApplicationFault codes including 207 disambiguation and AdCenter*Fault", async () => {
    const cases = [
      {
        status: 400,
        headers: { "retry-after": "7" },
        body: {
          Type: "AdApiFaultDetail",
          TrackingId: "trk-rate",
          Errors: [
            {
              Code: 117,
              ErrorCode: "CallRateExceeded",
              Message: "You have exceeded the number of calls that you are allowed to make.",
            },
          ],
        },
        expectedTag: "TooManyRequests",
        expectedRetryAfter: Duration.seconds(7),
      },
      {
        // Numeric 207 with ConcurrentRequestOverLimit is throttling.
        status: 400,
        body: {
          Type: "AdApiFaultDetail",
          TrackingId: "trk-207-limit",
          Errors: [
            {
              Code: "207",
              ErrorCode: "ConcurrentRequestOverLimit",
              Message: "Concurrent report limit reached.",
            },
          ],
        },
        expectedTag: "TooManyRequests",
      },
      {
        // Numeric 207 without ConcurrentRequestOverLimit (e.g. Address Line3 invalid) stays BadRequest.
        status: 400,
        body: {
          Type: "ApiFaultDetail",
          TrackingId: "trk-207-addr",
          OperationErrors: [
            {
              Code: 207,
              ErrorCode: "AddressLine3Invalid",
              Message: "The Address Line3 property is invalid.",
            },
          ],
        },
        expectedTag: "BadRequest",
      },
      {
        status: 400,
        body: {
          Type: "AdApiFaultDetail",
          TrackingId: "trk-auth",
          Errors: [
            {
              Code: 109,
              ErrorCode: "AuthenticationTokenExpired",
              Message: "Authentication token expired.",
            },
          ],
        },
        expectedTag: "Unauthorized",
      },
      {
        status: 400,
        body: {
          Type: "AdApiFaultDetail",
          TrackingId: "trk-forb",
          Errors: [{ Code: 106, ErrorCode: "UserIsNotAuthorized", Message: "Access denied." }],
        },
        expectedTag: "Forbidden",
      },
      {
        // Top-level AdCenterSystemFault fields + Retry-After header.
        status: 500,
        headers: { "retry-after": "12" },
        body: {
          Type: "AdCenterSystemFault",
          TrackingId: "trk-sys",
          ErrorCode: "InternalError",
          ErrorMessage: "Temporary backend failure",
        },
        expectedTag: "InternalServerError",
        expectedRetryAfter: Duration.seconds(12),
        expectedSubstr: "Temporary backend failure",
      },
      {
        status: 418,
        body: {
          Type: "ApiFaultDetail",
          TrackingId: "trk-418",
          OperationErrors: [{ Code: 9999, ErrorCode: "CustomFault", Message: "Teapot" }],
        },
        expectedTag: "UnknownMicrosoftAdsError",
      },
    ] as const;

    for (const c of cases) {
      const stub = makeStubClient(() => ({
        status: c.status,
        body: c.body,
        headers: "headers" in c ? c.headers : undefined,
      }));
      const live = Layer.mergeAll(
        stub.layer,
        MicrosoftAds.sandbox({ accessToken: Redacted.make("tok") }),
      );
      const exit = await Effect.runPromiseExit(
        CustomerManagement.getCurrentUser({}).pipe(MicrosoftAds.Retry.none, Effect.provide(live)),
      );
      expect(Exit.isFailure(exit)).toBe(true);
      if (Exit.isFailure(exit)) {
        const err = exit.cause.reasons[0];
        expect(err?._tag).toBe("Fail");
        if (err?._tag === "Fail") {
          const failure = err.error as any;
          expect(failure._tag).toBe(c.expectedTag);
          expect(String(failure.message)).toContain(c.body.TrackingId);
          if ("expectedSubstr" in c) {
            expect(String(failure.message)).toContain(c.expectedSubstr);
          }
          if ("expectedRetryAfter" in c) {
            expect(failure.retryAfter).toEqual(c.expectedRetryAfter);
          }
        }
      }
    }
  });

  test("rejects non-origin URLs, empty tokens, and header injection at layer setup with ConfigError", async () => {
    const badConfigs = [
      MicrosoftAds.credentials({
        accessToken: Redacted.make("   "),
        developerToken: Redacted.make("dev"),
      }),
      MicrosoftAds.credentials({
        accessToken: Redacted.make("tok"),
        developerToken: Redacted.make("dev"),
        campaignBaseUrl: "https://user:pw@campaign.example.com",
      }),
      MicrosoftAds.credentials({
        accessToken: Redacted.make("tok"),
        developerToken: Redacted.make("dev"),
        campaignBaseUrl: "https://campaign.example.com?x=1",
      }),
      MicrosoftAds.credentials({
        accessToken: Redacted.make("tok"),
        developerToken: Redacted.make("dev"),
        campaignBaseUrl: "https://campaign.example.com/#frag",
      }),
      MicrosoftAds.credentials({
        accessToken: Redacted.make("tok"),
        developerToken: Redacted.make("dev"),
        customerId: "123\r\nX-Evil: 1",
      }),
    ];

    for (const badLayer of badConfigs) {
      const exit = await Effect.runPromiseExit(Layer.build(badLayer).pipe(Effect.scoped));
      expect(Exit.isFailure(exit)).toBe(true);
    }
  });
});
