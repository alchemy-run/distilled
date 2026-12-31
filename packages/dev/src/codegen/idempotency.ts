/**
 * Idempotency keys sent as a request header: the standard `Idempotency-Key`
 * (draft-ietf-httpapi-idempotency-key-header) or a provider-prefixed variant
 * such as Coinbase's `X-Idempotency-Key` or Neon's `X-Neon-Idempotency-Key`,
 * whichever converter made the model. Run by `finalizeConvert` before the
 * package's patches, so a patch can still remove or change the mark.
 */

const TOKEN_TRAIT = "smithy.api#idempotencyToken";

/**
 * Whether a request header name carries an idempotency key: `Idempotency-Key`
 * or a prefixed `*-Idempotency-Key` (`X-Idempotency-Key`,
 * `X-Neon-Idempotency-Key`), case-insensitively.
 */
export const isIdempotencyKeyHeader = (name: string): boolean => {
  const lower = name.toLowerCase();
  return lower === "idempotency-key" || lower.endsWith("-idempotency-key");
};

/**
 * Mark every operation-input member bound to an idempotency-key request
 * header with `smithy.api#idempotencyToken`; core then fills a missing key
 * once per call, the same on every retry. Response headers are left alone:
 * a token is only filled on an input. Returns the number of members marked.
 */
export const markIdempotencyKeyHeaders = (model: {
  shapes?: Record<
    string,
    {
      type?: string;
      input?: { target?: string };
      members?: Record<string, { traits?: Record<string, unknown> }>;
    }
  >;
}): number => {
  const shapes = model.shapes ?? {};
  const inputs = new Set(
    Object.values(shapes).flatMap((shape) =>
      shape.type === "operation" && typeof shape.input?.target === "string"
        ? [shape.input.target]
        : [],
    ),
  );
  let marked = 0;
  for (const [id, shape] of Object.entries(shapes)) {
    if (!inputs.has(id)) continue;
    for (const member of Object.values(shape.members ?? {})) {
      const header = member.traits?.["smithy.api#httpHeader"];
      if (typeof header !== "string" || !isIdempotencyKeyHeader(header)) continue;
      if (member.traits![TOKEN_TRAIT] !== undefined) continue;
      member.traits![TOKEN_TRAIT] = {};
      marked++;
    }
  }
  return marked;
};
