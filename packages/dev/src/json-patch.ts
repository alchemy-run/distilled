/**
 * JSON Patch (RFC 6902) Implementation
 *
 * The patch engine for every SDK. Patches are Smithy ops applied in
 * `convert` (`finalizeConvert`), so the Smithy models convert hands generate
 * are patched; generate does not patch. Operation names are convert policy
 * (`operationNames`), never a patch.
 *
 * Pure functions only -- callers load patch files themselves (the generators
 * use Effect's FileSystem) and hand the parsed operations to `applyPatch`.
 */

// ============================================================================
// Types
// ============================================================================

export interface JsonPatchOperation {
  op: "add" | "remove" | "replace" | "move" | "copy" | "test";
  path: string;
  value?: unknown;
  from?: string;
  /**
   * Extension for `add` and `move`: when the op creates a new object key,
   * insert it just before this sibling key instead of at the end, so the
   * patched model keeps the order the converter would have written. A `move`
   * whose `from` equals `path` reorders a key. Ignored when the key already
   * exists, the parent is an array, or the sibling is absent.
   */
  before?: string;
}

export type JsonPatch = JsonPatchOperation[];

export interface PatchFile {
  description?: string;
  /**
   * Spec schemas (`components.schemas` names) the OpenAPI converter turns
   * into this model even when no operation uses them, for `patches` that
   * target one (see `extraSchemas` in the OpenAPI converter).
   */
  schemas?: string[];
  patches: JsonPatch;
}

// ============================================================================
// JSON Pointer (RFC 6901)
// ============================================================================

/** Parse a JSON Pointer (RFC 6901) path into segments. */
export function parseJsonPointer(pointer: string): string[] {
  if (pointer === "") return [];
  if (!pointer.startsWith("/")) {
    throw new Error(`Invalid JSON Pointer: ${pointer}`);
  }
  return pointer
    .slice(1)
    .split("/")
    .map((segment) => segment.replace(/~1/g, "/").replace(/~0/g, "~"));
}

/** Get a value at a JSON Pointer path. */
/**
 * The target location of a patch operation is absent from the document --
 * spec drift (renamed/removed upstream), not a malformed patch.
 */
export class StaleTargetError extends Error {
  override readonly name = "StaleTargetError";
}

export function getValueAtPath(obj: unknown, pointer: string): unknown {
  const segments = parseJsonPointer(pointer);
  let current: unknown = obj;

  for (const segment of segments) {
    if (current === null || current === undefined || typeof current !== "object") {
      throw new StaleTargetError(
        `JSON pointer ${pointer} missing (at '${segment}'): not an object`,
      );
    }
    if (Array.isArray(current)) {
      const index = segment === "-" ? current.length : parseInt(segment, 10);
      if (index < 0 || index >= current.length) {
        throw new StaleTargetError(`JSON pointer ${pointer} missing index '${segment}'`);
      }
      current = current[index];
    } else {
      const record = current as Record<string, unknown>;
      if (!Object.prototype.hasOwnProperty.call(record, segment)) {
        throw new StaleTargetError(`JSON pointer ${pointer} missing key '${segment}'`);
      }
      current = record[segment];
    }
  }

  return current;
}

/** Set a value at a JSON Pointer path. */
export function setValueAtPath(
  obj: unknown,
  pointer: string,
  value: unknown,
  mode: "add" | "replace" = "add",
  before?: string,
): void {
  const segments = parseJsonPointer(pointer);
  if (segments.length === 0) {
    throw new Error("Cannot set value at root path");
  }

  let current: unknown = obj;

  for (let i = 0; i < segments.length - 1; i++) {
    const segment = segments[i]!;
    if (current === null || typeof current !== "object") {
      throw new StaleTargetError(`Cannot traverse path ${pointer}: not an object`);
    }
    if (Array.isArray(current)) {
      current = current[parseInt(segment, 10)];
    } else {
      current = (current as Record<string, unknown>)[segment];
    }
  }

  const lastSegment = segments[segments.length - 1]!;
  if (current === null || typeof current !== "object") {
    throw new StaleTargetError(`Cannot set value at path ${pointer}: parent is not an object`);
  }

  if (Array.isArray(current)) {
    if (lastSegment === "-") {
      current.push(value);
    } else if (mode === "replace") {
      current[parseInt(lastSegment, 10)] = value;
    } else {
      // RFC 6902 §4.1: `add` at an array index inserts before it.
      const index = parseInt(lastSegment, 10);
      if (Number.isNaN(index) || index < 0 || index > current.length) {
        throw new StaleTargetError(
          `JSON pointer ${pointer} index '${lastSegment}' is out of bounds`,
        );
      }
      current.splice(index, 0, value);
    }
  } else {
    const record = current as Record<string, unknown>;
    if (before === undefined || lastSegment in record || !(before in record)) {
      record[lastSegment] = value;
      return;
    }
    // Rebuild the keys in place: the parent object stays the same object,
    // since callers and later ops may hold a reference to it.
    const entries = Object.entries(record);
    for (const [key] of entries) delete record[key];
    for (const [key, v] of entries) {
      if (key === before) record[lastSegment] = value;
      record[key] = v;
    }
  }
}

/** Remove a value at a JSON Pointer path. */
export function removeValueAtPath(obj: unknown, pointer: string): void {
  const segments = parseJsonPointer(pointer);
  if (segments.length === 0) {
    throw new Error("Cannot remove root");
  }

  let current: unknown = obj;

  for (let i = 0; i < segments.length - 1; i++) {
    const segment = segments[i]!;
    if (current === null || typeof current !== "object") {
      throw new StaleTargetError(`Cannot traverse path ${pointer}: not an object`);
    }
    if (Array.isArray(current)) {
      current = current[parseInt(segment, 10)];
    } else {
      current = (current as Record<string, unknown>)[segment];
    }
  }

  const lastSegment = segments[segments.length - 1]!;
  if (current === null || typeof current !== "object") {
    throw new StaleTargetError(`Cannot remove at path ${pointer}: parent is not an object`);
  }

  // RFC 6902 §4.2: the target location MUST exist.
  if (Array.isArray(current)) {
    const index = parseInt(lastSegment, 10);
    if (Number.isNaN(index) || index < 0 || index >= current.length) {
      throw new StaleTargetError(`JSON pointer ${pointer} missing index '${lastSegment}'`);
    }
    current.splice(index, 1);
  } else {
    const record = current as Record<string, unknown>;
    if (!Object.prototype.hasOwnProperty.call(record, lastSegment)) {
      throw new StaleTargetError(`JSON pointer ${pointer} missing key '${lastSegment}'`);
    }
    delete record[lastSegment];
  }
}

// ============================================================================
// Patch Operations
// ============================================================================

/** Apply a single JSON Patch operation (mutates `obj` in place). */
export function applyOperation(obj: unknown, operation: JsonPatchOperation): void {
  switch (operation.op) {
    case "add":
      setValueAtPath(obj, operation.path, operation.value, "add", operation.before);
      break;
    case "remove":
      removeValueAtPath(obj, operation.path);
      break;
    case "replace": {
      const existing = getValueAtPath(obj, operation.path);
      if (existing === undefined) {
        throw new StaleTargetError(`JSON pointer ${operation.path} does not exist`);
      }
      setValueAtPath(obj, operation.path, operation.value, "replace");
      break;
    }
    case "move": {
      if (!operation.from) throw new Error("move operation requires 'from'");
      const moveValue = getValueAtPath(obj, operation.from);
      if (moveValue === undefined) {
        throw new StaleTargetError(`Cannot move from path ${operation.from}: not an object`);
      }
      removeValueAtPath(obj, operation.from);
      setValueAtPath(obj, operation.path, moveValue, "add", operation.before);
      break;
    }
    case "copy": {
      if (!operation.from) throw new Error("copy operation requires 'from'");
      const copyValue = getValueAtPath(obj, operation.from);
      setValueAtPath(obj, operation.path, JSON.parse(JSON.stringify(copyValue)));
      break;
    }
    case "test": {
      const testValue = getValueAtPath(obj, operation.path);
      if (JSON.stringify(testValue) !== JSON.stringify(operation.value)) {
        throw new Error(
          `Test operation failed at ${operation.path}: expected ${JSON.stringify(operation.value)}, got ${JSON.stringify(testValue)}`,
        );
      }
      break;
    }
    default:
      throw new Error(`Unknown operation: ${(operation as { op: string }).op}`);
  }
}

/** Apply a JSON Patch to an object (mutates in place). */
export function applyPatch(obj: unknown, patch: JsonPatch): void {
  for (const operation of patch) {
    applyOperation(obj, operation);
  }
}

/**
 * Whether a per-operation failure is a {@link StaleTargetError} (the
 * operation/shape the patch targets was renamed or removed upstream) as
 * opposed to a malformed patch. Accepts the thrown value or its message.
 * Convert fails the run on these by default (`onStalePatch: "fail"`);
 * `"warn"` restores skip-and-continue.
 */
export function isStaleTargetError(error: unknown): boolean {
  if (error instanceof StaleTargetError) return true;
  const message = typeof error === "string" ? error : error instanceof Error ? error.message : "";
  return (
    message.includes("not an object") ||
    message.includes("parent is not an object") ||
    message.includes("missing key") ||
    message.includes("missing index") ||
    message.includes("does not exist")
  );
}
