import {
  isRetryable,
  isServerError,
  isThrottlingError,
  isTransientError,
} from "@distilled.cloud/core/category";
import { describe, expect, test } from "vitest";
import { failure, isDone, OperationFailed } from "../src/operation.ts";

const failed = (code: number) =>
  failure({ name: "operations/op-1", done: true, error: { code, message: "boom" } });

describe("failure", () => {
  test("is undefined for a successful or unfinished operation", () => {
    expect(failure({ name: "operations/op-1", done: true })).toBeUndefined();
    expect(failure({ name: "operations/op-1", done: false })).toBeUndefined();
    expect(isDone({ done: true })).toBe(true);
    expect(isDone({ status: "DONE" })).toBe(true);
    expect(isDone({ status: "RUNNING" })).toBe(false);
  });

  test("marks a server-side code retryable, like its HTTP status", () => {
    for (const code of [4, 13, 14]) {
      const error = failed(code)!;
      expect(error._tag).toBe("OperationFailed");
      expect(error.code).toBe(code);
      expect(isServerError(error)).toBe(true);
      expect(isRetryable(error)).toBe(true);
      expect(isTransientError(error)).toBe(true);
    }
    expect(isThrottlingError(failed(8))).toBe(true);
    expect(isTransientError(failed(8))).toBe(true);
  });

  test("never marks a client error retryable", () => {
    // INVALID_ARGUMENT, NOT_FOUND, ALREADY_EXISTS, PERMISSION_DENIED,
    // FAILED_PRECONDITION, ABORTED, UNIMPLEMENTED, UNAUTHENTICATED
    for (const code of [3, 5, 6, 7, 9, 10, 12, 16]) {
      expect(isTransientError(failed(code))).toBe(false);
    }
  });

  test("reads Compute's errors and HTTP status", () => {
    const error = failure({
      name: "operation-1",
      status: "DONE",
      httpErrorStatusCode: 503,
      error: { errors: [{ code: "UNAVAILABLE", message: "try again" }] },
    })!;
    expect(error).toMatchObject({ status: 503, reason: "UNAVAILABLE" });
    expect(error.code).toBeUndefined();
    expect(error.message).toBe("try again");
    expect(isTransientError(error)).toBe(true);
  });

  test("keeps the marks out of the error's fields", () => {
    const error = new OperationFailed({ operation: "op", code: 13, message: "boom" });
    expect(Object.keys(error)).not.toContain("@distilled.cloud/error/categories");
    expect(Object.keys(error)).not.toContain("@distilled.cloud/error/retryable");
    expect(JSON.stringify(error)).not.toContain("@distilled.cloud");
  });
});
