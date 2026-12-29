const statusKey = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/response-status");

/**
 * The HTTP status of the response a failed call's error was decoded from, or
 * `undefined` when the call failed before a response.
 */
export const responseStatusOf = (error: unknown): number | undefined => {
  if (typeof error !== "object" || error === null) return undefined;
  const status: unknown = (error as Record<symbol, unknown>)[statusKey];
  return typeof status === "number" ? status : undefined;
};

/** `error`, carrying `status` for {@link responseStatusOf}. */
export const withResponseStatus = <E>(error: E, status: number): E => {
  if (typeof error === "object" && error !== null && Object.isExtensible(error)) {
    Object.defineProperty(error, statusKey, { value: status, configurable: true });
  }
  return error;
};
