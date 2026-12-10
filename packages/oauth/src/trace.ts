/**
 * Normal-mode spans for automatic background OAuth steps (discovery fallback
 * probes, DPoP nonce retries, device polling, and cached token refreshes).
 *
 * Emits whenever an exporter is installed and tracing is enabled, without
 * requiring `TelemetryDebug.layer`. Nests under the active distilled operation
 * span (`Telemetry.OperationSpan`) when one is running.
 */
import * as Telemetry from "@distilled.cloud/core/telemetry";
import * as Effect from "effect/Effect";
import * as References from "effect/References";
import * as Tracer from "effect/Tracer";

export interface BackgroundSpanOptions<A> {
  readonly kind?: Tracer.SpanKind;
  readonly attributes?: Record<string, unknown>;
  readonly onSuccess?: (span: Tracer.Span, value: A) => void;
  readonly onEnd?: (span: Tracer.Span) => void;
}

export const withBackgroundSpan = <A, E, R>(
  name: string,
  effect: Effect.Effect<A, E, R>,
  options?: BackgroundSpanOptions<A>,
): Effect.Effect<A, E, R> =>
  Effect.withFiber((fiber) => {
    const tracer = fiber.cache.tracer;
    if (
      tracer === undefined ||
      tracer === Tracer.nativeTracer ||
      !fiber.getRef(References.TracerEnabled) ||
      fiber.getRef(Tracer.DisablePropagation)
    ) {
      return effect;
    }
    const call = fiber.getRef(Telemetry.OperationSpan);
    const parent = call !== undefined ? (call.attempt ?? call.span) : undefined;
    return Effect.useSpan(
      name,
      {
        kind: options?.kind ?? "internal",
        ...(parent !== undefined ? { parent } : {}),
        ...(options?.attributes !== undefined ? { attributes: options.attributes } : {}),
      },
      (span) => {
        let body = Effect.tapError(effect, (error) =>
          Effect.sync(() => span.attribute("error.type", Telemetry.tagOf(error))),
        );
        const onSuccess = options?.onSuccess;
        if (onSuccess !== undefined) {
          body = Effect.tap(body, (value) => Effect.sync(() => onSuccess(span, value)));
        }
        const onEnd = options?.onEnd;
        if (onEnd !== undefined) {
          body = Effect.ensuring(
            body,
            Effect.sync(() => onEnd(span)),
          );
        }
        return Effect.provideService(body, Tracer.ParentSpan, span);
      },
    );
  });
