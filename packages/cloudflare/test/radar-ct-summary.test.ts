import { mapKeys } from "@distilled.cloud/core/protocol-http";
import { describe, expect, test } from "vitest";
import { summaryCt } from "../src/services/radar.ts";

const decodeSummary = (summary: Record<string, string>) =>
  mapKeys(summaryCt.output.ast, { summary_0: summary }, "decode");

describe("Radar CT summary", () => {
  test("a public key algorithm summary keeps dSA, eCDSA and rSA", () => {
    expect(decodeSummary({ DSA: "0.1", ECDSA: "60.2", RSA: "39.7" })).toEqual({
      summary_0: { dSA: "0.1", eCDSA: "60.2", rSA: "39.7" },
    });
  });

  test("a validity summary keeps eXPIRED and vALID", () => {
    expect(decodeSummary({ EXPIRED: "12.5", VALID: "87.5" })).toEqual({
      summary_0: { eXPIRED: "12.5", vALID: "87.5" },
    });
  });

  test("a duration summary keeps its wire names", () => {
    const duration = {
      gt_121d: "1",
      gt_16d_lte_31d: "2",
      gt_31d_lte_91d: "3",
      gt_3d_lte_16d: "4",
      gt_91d_lte_121d: "5",
      lte_3d: "6",
    };
    expect(decodeSummary(duration)).toEqual({ summary_0: duration });
  });
});
