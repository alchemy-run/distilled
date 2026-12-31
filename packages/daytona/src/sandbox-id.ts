import { ConfigError } from "@distilled.cloud/core/errors";

/** Whether `value` holds a C0 control character or DEL. */
const hasControl = (value: string): boolean =>
  Array.from(value).some((c) => c.charCodeAt(0) < 0x20 || c.charCodeAt(0) === 0x7f);

/**
 * A sandbox id goes into the toolbox URL's path as one segment: not blank,
 * not `.` or `..`, no `/`, `?`, `#`, control character or lone UTF-16
 * surrogate.
 */
export const invalidSandboxId = (sandboxId: string): ConfigError | undefined =>
  sandboxId.trim() === "" ||
  sandboxId === "." ||
  sandboxId === ".." ||
  /[/?#]/.test(sandboxId) ||
  hasControl(sandboxId) ||
  !sandboxId.isWellFormed()
    ? new ConfigError({
        message: `Daytona sandboxId must be one non-empty path segment, got ${JSON.stringify(String(sandboxId))}`,
      })
    : undefined;
