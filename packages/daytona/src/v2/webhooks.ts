/**
 * Daytona v2 webhooks -- hand-written.
 *
 * The payload schemas follow the top-level `webhooks` section of Daytona's
 * `api-openapi.json` (daytona/clients `contract/`): twelve
 * `v2.<resource>.<event>` event types, each a JSON object discriminated by
 * `type`.
 *
 * Deliveries are signed with Svix, as the spec documents: the `svix-id`,
 * `svix-timestamp` and `svix-signature` headers, an HMAC-SHA256 over
 * `${id}.${timestamp}.${body}` keyed by the base64 part of the endpoint's
 * `whsec_...` signing secret, and a space-separated `v1,<base64>` signature
 * list. The spec asks receivers to refuse a timestamp more than five minutes
 * from now, to deduplicate on `svix-id`, and to order one resource's events
 * by `occurred_at` (deliveries are not ordered). The HMAC runs on core's
 * `Crypto` service (`node:crypto` where the runtime has it, WebCrypto
 * elsewhere), so it runs on Node, Bun and workerd alike.
 *
 * `WebhookEventType` is an open enum: Daytona may add event types and
 * receivers must accept the ones they don't recognize. {@link constructEvent}
 * returns `Option.none()` for those, so the handler can still answer 2xx.
 *
 * @example
 * ```ts
 * import * as Webhooks from "@distilled.cloud/daytona/v2/Webhooks";
 *
 * const event = yield* Webhooks.constructEvent({
 *   payload: yield* request.text,
 *   headers: request.headers,
 *   secret: signingSecret,
 * });
 * if (Option.isSome(event) && event.value.type === "v2.sandbox.status_changed") {
 *   event.value.sandbox.status;
 * }
 * ```
 */
import * as Category from "@distilled.cloud/core/category";
import * as CoreCrypto from "@distilled.cloud/core/crypto";
import * as Lite from "@distilled.cloud/core/schema-lite-typed";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";

//#region Errors

/**
 * Daytona webhook signature verification failed: a Svix header is missing
 * or malformed, the timestamp is outside the tolerance window, the secret is
 * not a `whsec_` secret, or no signature matches the raw request payload.
 */
export class DaytonaWebhookSignatureError
  extends /*@__PURE__*/ Lite.TaggedError<DaytonaWebhookSignatureError>()(
    "DaytonaWebhookSignatureError",
    {
      message: Lite.String,
      cause: /*@__PURE__*/ Lite.optional(Lite.Unknown),
    },
  ).pipe(Category.withAuthError) {}

/**
 * A Daytona webhook payload with a valid signature is not JSON, or does not
 * match the schema of its event type.
 */
export class DaytonaWebhookPayloadParseError
  extends /*@__PURE__*/ Lite.TaggedError<DaytonaWebhookPayloadParseError>()(
    "DaytonaWebhookPayloadParseError",
    {
      message: Lite.String,
      cause: /*@__PURE__*/ Lite.optional(Lite.Unknown),
    },
  ).pipe(Category.withParseError) {}

//#endregion

//#region Open enums

/**
 * The event types this SDK knows, in the spec's order. The enum is open:
 * Daytona may send others.
 */
export const WEBHOOK_EVENT_TYPES = [
  "v2.sandbox.created",
  "v2.sandbox.status_changed",
  "v2.volume.created",
  "v2.volume.status_changed",
  "v2.image.created",
  "v2.image.status_changed",
  "v2.image.deleted",
  "v2.snapshot.created",
  "v2.snapshot.status_changed",
  "v2.snapshot.deleted",
  "v2.wallet.low_balance",
  "v2.wallet.depleted",
] as const;

/** A webhook event type this SDK knows. */
export type WebhookEventType = (typeof WEBHOOK_EVENT_TYPES)[number];

const knownEventTypes: ReadonlySet<string> = /*@__PURE__*/ new Set(WEBHOOK_EVENT_TYPES);

/** Whether `value` is one of {@link WEBHOOK_EVENT_TYPES}. */
export const isWebhookEventType = (value: unknown): value is WebhookEventType =>
  typeof value === "string" && knownEventTypes.has(value);

// Daytona marks these `x-daytona-open-enum`: the listed values plus any
// string it adds later. The types keep the listed values for completion; the
// schemas accept any string.
export type SandboxStatus =
  | "queued"
  | "pending"
  | "assigned"
  | "booting"
  | "running"
  | "pausing"
  | "paused"
  | "stopping"
  | "stopped"
  | "deleting"
  | "deleted"
  | "failed"
  | "lost"
  | (string & {});
export type SandboxClass = "linux" | "macos" | (string & {});
export type ImageStatus = "pending" | "building" | "ready" | "failed" | (string & {});
export type ImageOrigin =
  | "registry"
  | "dockerfile"
  | "capture"
  | "windows"
  | "macos"
  | (string & {});
export type SnapshotStatus = "pending" | "building" | "ready" | "failed" | (string & {});
export type SnapshotClass = "linux" | (string & {});
export type SnapshotKind = "full" | (string & {});
export type VolumeStatus = "ready" | "deleting" | "deleted" | "error" | (string & {});
export type VolumeType = "disk" | "bucket" | (string & {});

//#endregion

//#region Resources

/**
 * The sandbox a webhook is about: a subset of the `Sandbox` returned by
 * `GET /sandboxes/{sandbox_id}`, with the same field names and values.
 */
export interface WebhookSandbox {
  /** The sandbox ID. */
  readonly id: string;
  /** The sandbox name. */
  readonly name: string;
  /** The sandbox status. */
  readonly status: SandboxStatus;
  /** The sandbox class. */
  readonly class: SandboxClass;
  /** The region the sandbox runs in. */
  readonly region_id: string;
  /** User-defined sandbox labels. */
  readonly labels: { readonly [key: string]: string };
  /** When the sandbox was created, as an RFC 3339 timestamp in UTC. */
  readonly created_at: string;
  /** Failure detail, or null when no failure is recorded. */
  readonly error?: string | null;
}
export const WebhookSandbox: Schema.Codec<WebhookSandbox> = /*@__PURE__*/ Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  status: Schema.String,
  class: Schema.String,
  region_id: Schema.String,
  labels: /*@__PURE__*/ Schema.Record(Schema.String, Schema.String),
  created_at: Schema.String,
  error: /*@__PURE__*/ Schema.optionalKey(/*@__PURE__*/ Schema.NullOr(Schema.String)),
});

/**
 * The image a webhook is about: a subset of the `Image` returned by
 * `GET /images/{image_id}`, with the same field names and values.
 */
export interface WebhookImage {
  /** The image ID. */
  readonly id: string;
  /** The image name. */
  readonly name: string;
  /** The build status. */
  readonly status: ImageStatus;
  /** How the image was created. */
  readonly origin: ImageOrigin;
  /** The sandbox class supported by the image. */
  readonly class: string;
  /** The home region. */
  readonly region_id: string;
  /** When the image was created, as an RFC 3339 timestamp in UTC. */
  readonly created_at: string;
  /** Build failure reason, or null when no failure is recorded. */
  readonly error?: string | null;
}
export const WebhookImage: Schema.Codec<WebhookImage> = /*@__PURE__*/ Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  status: Schema.String,
  origin: Schema.String,
  class: Schema.String,
  region_id: Schema.String,
  created_at: Schema.String,
  error: /*@__PURE__*/ Schema.optionalKey(/*@__PURE__*/ Schema.NullOr(Schema.String)),
});

/**
 * The memory snapshot a webhook is about: a subset of the `Snapshot`
 * returned by `GET /snapshots/{snapshot_id}`, with the same field names and
 * values.
 */
export interface WebhookSnapshot {
  /** The snapshot ID. */
  readonly id: string;
  /** The project-unique snapshot name. */
  readonly name: string;
  /** The snapshot status. */
  readonly status: SnapshotStatus;
  /** The snapshot kind. A `full` snapshot captures memory and disk. */
  readonly kind: SnapshotKind;
  /** The sandbox class. */
  readonly class: SnapshotClass;
  /** The home region. */
  readonly region_id: string;
  /** When the snapshot was created, as an RFC 3339 timestamp in UTC. */
  readonly created_at: string;
  /** The failure detail, or null when capture has not failed. */
  readonly error?: string | null;
  /** The ID of the sandbox the snapshot was captured from, or null when that sandbox no longer exists. */
  readonly sandbox_id?: string | null;
}
export const WebhookSnapshot: Schema.Codec<WebhookSnapshot> = /*@__PURE__*/ Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  status: Schema.String,
  kind: Schema.String,
  class: Schema.String,
  region_id: Schema.String,
  created_at: Schema.String,
  error: /*@__PURE__*/ Schema.optionalKey(/*@__PURE__*/ Schema.NullOr(Schema.String)),
  sandbox_id: /*@__PURE__*/ Schema.optionalKey(/*@__PURE__*/ Schema.NullOr(Schema.String)),
});

/**
 * The volume a webhook is about: a subset of the `Volume` returned by
 * `GET /volumes/{volume_id}`, with the same field names and values.
 */
export interface WebhookVolume {
  /** The volume ID. */
  readonly id: string;
  /** The project-unique volume name. */
  readonly name: string;
  /** The volume type. */
  readonly type: VolumeType;
  /** The volume status. */
  readonly status: VolumeStatus;
  /** When the volume was created, as an RFC 3339 timestamp in UTC. */
  readonly created_at: string;
  /** Failure detail, or null when no failure is recorded. */
  readonly error?: string | null;
  /** Scratch capacity in GiB. Disk volumes only; null for a bucket volume. */
  readonly size_gib?: number | null;
}
export const WebhookVolume: Schema.Codec<WebhookVolume> = /*@__PURE__*/ Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  type: Schema.String,
  status: Schema.String,
  created_at: Schema.String,
  error: /*@__PURE__*/ Schema.optionalKey(/*@__PURE__*/ Schema.NullOr(Schema.String)),
  size_gib: /*@__PURE__*/ Schema.optionalKey(/*@__PURE__*/ Schema.NullOr(Schema.Int)),
});

/**
 * The organization's wallet, read when the event is sent: a subset of the
 * `Wallet` returned by `GET /orgs/{org_id}/billing/wallet`, with the same
 * field names and values. The event's condition is checked against
 * `free_credits_balance_cents` plus `paid_credits_balance_cents`, which count
 * the current month's unbilled usage; `balance_cents` does not, so it can be
 * higher.
 */
export interface WebhookWallet {
  /** The total available balance in cents. */
  readonly balance_cents: number;
  /** The promotional-credit balance in cents. */
  readonly free_credits_balance_cents: number;
  /** The purchased-credit balance in cents. */
  readonly paid_credits_balance_cents: number;
  /** The lowercase ISO 4217 currency code. */
  readonly currency: string;
}
export const WebhookWallet: Schema.Codec<WebhookWallet> = /*@__PURE__*/ Schema.Struct({
  balance_cents: Schema.Int,
  free_credits_balance_cents: Schema.Int,
  paid_credits_balance_cents: Schema.Int,
  currency: Schema.String,
});

//#endregion

//#region Events

/** Fields every event carries. */
interface WebhookEventBase {
  /** When the webhook was sent, as an RFC 3339 timestamp in UTC. */
  readonly timestamp: string;
  /** The ID of the organization that owns the resource. */
  readonly organization_id: string;
  /**
   * When the event happened on the platform, as an RFC 3339 timestamp in UTC
   * with microsecond precision. Deliveries are not ordered; order one
   * resource's events by this field.
   */
  readonly occurred_at: string;
}

/** Fields every event about a project resource carries. */
interface ProjectWebhookEventBase extends WebhookEventBase {
  /** The ID of the project that owns the resource. */
  readonly project_id: string;
}

const baseFields = {
  timestamp: Schema.String,
  organization_id: Schema.String,
  occurred_at: Schema.String,
};

const projectFields = { ...baseFields, project_id: Schema.String };

/** `v2.sandbox.created`: a sandbox was created. */
export interface V2SandboxCreatedWebhook extends ProjectWebhookEventBase {
  readonly type: "v2.sandbox.created";
  /** The sandbox. */
  readonly sandbox: WebhookSandbox;
}
export const V2SandboxCreatedWebhook: Schema.Codec<V2SandboxCreatedWebhook> =
  /*@__PURE__*/ Schema.Struct({
    type: /*@__PURE__*/ Schema.Literal("v2.sandbox.created"),
    ...projectFields,
    sandbox: WebhookSandbox,
  });

/** `v2.sandbox.status_changed`: a sandbox changed status. */
export interface V2SandboxStatusChangedWebhook extends ProjectWebhookEventBase {
  readonly type: "v2.sandbox.status_changed";
  /** The status before the change. */
  readonly from_status: SandboxStatus;
  /** The sandbox, with its status after the change. */
  readonly sandbox: WebhookSandbox;
}
export const V2SandboxStatusChangedWebhook: Schema.Codec<V2SandboxStatusChangedWebhook> =
  /*@__PURE__*/ Schema.Struct({
    type: /*@__PURE__*/ Schema.Literal("v2.sandbox.status_changed"),
    ...projectFields,
    from_status: Schema.String,
    sandbox: WebhookSandbox,
  });

/** `v2.volume.created`: a volume was created. */
export interface V2VolumeCreatedWebhook extends ProjectWebhookEventBase {
  readonly type: "v2.volume.created";
  /** The volume. */
  readonly volume: WebhookVolume;
}
export const V2VolumeCreatedWebhook: Schema.Codec<V2VolumeCreatedWebhook> =
  /*@__PURE__*/ Schema.Struct({
    type: /*@__PURE__*/ Schema.Literal("v2.volume.created"),
    ...projectFields,
    volume: WebhookVolume,
  });

/**
 * `v2.volume.status_changed`: a volume changed status. There is no
 * `v2.volume.deleted`; a deleted volume arrives here with the status
 * `deleted`.
 */
export interface V2VolumeStatusChangedWebhook extends ProjectWebhookEventBase {
  readonly type: "v2.volume.status_changed";
  /** The status before the change. */
  readonly from_status: VolumeStatus;
  /** The volume, with its status after the change. */
  readonly volume: WebhookVolume;
}
export const V2VolumeStatusChangedWebhook: Schema.Codec<V2VolumeStatusChangedWebhook> =
  /*@__PURE__*/ Schema.Struct({
    type: /*@__PURE__*/ Schema.Literal("v2.volume.status_changed"),
    ...projectFields,
    from_status: Schema.String,
    volume: WebhookVolume,
  });

/** `v2.image.created`: an image was created. */
export interface V2ImageCreatedWebhook extends ProjectWebhookEventBase {
  readonly type: "v2.image.created";
  /** The image. */
  readonly image: WebhookImage;
}
export const V2ImageCreatedWebhook: Schema.Codec<V2ImageCreatedWebhook> =
  /*@__PURE__*/ Schema.Struct({
    type: /*@__PURE__*/ Schema.Literal("v2.image.created"),
    ...projectFields,
    image: WebhookImage,
  });

/** `v2.image.status_changed`: an image changed status. */
export interface V2ImageStatusChangedWebhook extends ProjectWebhookEventBase {
  readonly type: "v2.image.status_changed";
  /** The status before the change. */
  readonly from_status: ImageStatus;
  /** The image, with its status after the change. */
  readonly image: WebhookImage;
}
export const V2ImageStatusChangedWebhook: Schema.Codec<V2ImageStatusChangedWebhook> =
  /*@__PURE__*/ Schema.Struct({
    type: /*@__PURE__*/ Schema.Literal("v2.image.status_changed"),
    ...projectFields,
    from_status: Schema.String,
    image: WebhookImage,
  });

/** `v2.image.deleted`: an image was deleted. */
export interface V2ImageDeletedWebhook extends ProjectWebhookEventBase {
  readonly type: "v2.image.deleted";
  /** The image as it was when it was deleted. */
  readonly image: WebhookImage;
}
export const V2ImageDeletedWebhook: Schema.Codec<V2ImageDeletedWebhook> =
  /*@__PURE__*/ Schema.Struct({
    type: /*@__PURE__*/ Schema.Literal("v2.image.deleted"),
    ...projectFields,
    image: WebhookImage,
  });

/** `v2.snapshot.created`: a snapshot was created. */
export interface V2SnapshotCreatedWebhook extends ProjectWebhookEventBase {
  readonly type: "v2.snapshot.created";
  /** The snapshot. */
  readonly snapshot: WebhookSnapshot;
}
export const V2SnapshotCreatedWebhook: Schema.Codec<V2SnapshotCreatedWebhook> =
  /*@__PURE__*/ Schema.Struct({
    type: /*@__PURE__*/ Schema.Literal("v2.snapshot.created"),
    ...projectFields,
    snapshot: WebhookSnapshot,
  });

/** `v2.snapshot.status_changed`: a snapshot changed status. */
export interface V2SnapshotStatusChangedWebhook extends ProjectWebhookEventBase {
  readonly type: "v2.snapshot.status_changed";
  /** The status before the change. */
  readonly from_status: SnapshotStatus;
  /** The snapshot, with its status after the change. */
  readonly snapshot: WebhookSnapshot;
}
export const V2SnapshotStatusChangedWebhook: Schema.Codec<V2SnapshotStatusChangedWebhook> =
  /*@__PURE__*/ Schema.Struct({
    type: /*@__PURE__*/ Schema.Literal("v2.snapshot.status_changed"),
    ...projectFields,
    from_status: Schema.String,
    snapshot: WebhookSnapshot,
  });

/** `v2.snapshot.deleted`: a snapshot was deleted. */
export interface V2SnapshotDeletedWebhook extends ProjectWebhookEventBase {
  readonly type: "v2.snapshot.deleted";
  /** The snapshot as it was when it was deleted. */
  readonly snapshot: WebhookSnapshot;
}
export const V2SnapshotDeletedWebhook: Schema.Codec<V2SnapshotDeletedWebhook> =
  /*@__PURE__*/ Schema.Struct({
    type: /*@__PURE__*/ Schema.Literal("v2.snapshot.deleted"),
    ...projectFields,
    snapshot: WebhookSnapshot,
  });

/** `v2.wallet.low_balance`: the wallet's credit balance fell to the low-balance threshold. */
export interface V2WalletLowBalanceWebhook extends WebhookEventBase {
  readonly type: "v2.wallet.low_balance";
  /**
   * The organization's low-balance notification threshold in cents. The
   * event is sent when the wallet's promotional plus purchased credit balance
   * is at or below it.
   */
  readonly threshold_cents: number;
  /** The lowercase ISO 4217 currency code of the threshold. */
  readonly currency: string;
  /** The wallet. */
  readonly wallet: WebhookWallet;
}
export const V2WalletLowBalanceWebhook: Schema.Codec<V2WalletLowBalanceWebhook> =
  /*@__PURE__*/ Schema.Struct({
    type: /*@__PURE__*/ Schema.Literal("v2.wallet.low_balance"),
    ...baseFields,
    threshold_cents: Schema.Int,
    currency: Schema.String,
    wallet: WebhookWallet,
  });

/** `v2.wallet.depleted`: the wallet ran out and the organization's suspension was requested. */
export interface V2WalletDepletedWebhook extends WebhookEventBase {
  readonly type: "v2.wallet.depleted";
  /** The wallet. */
  readonly wallet: WebhookWallet;
}
export const V2WalletDepletedWebhook: Schema.Codec<V2WalletDepletedWebhook> =
  /*@__PURE__*/ Schema.Struct({
    type: /*@__PURE__*/ Schema.Literal("v2.wallet.depleted"),
    ...baseFields,
    wallet: WebhookWallet,
  });

/** A webhook delivery of a known event type, discriminated by `type`. */
export type WebhookEvent =
  | V2SandboxCreatedWebhook
  | V2SandboxStatusChangedWebhook
  | V2VolumeCreatedWebhook
  | V2VolumeStatusChangedWebhook
  | V2ImageCreatedWebhook
  | V2ImageStatusChangedWebhook
  | V2ImageDeletedWebhook
  | V2SnapshotCreatedWebhook
  | V2SnapshotStatusChangedWebhook
  | V2SnapshotDeletedWebhook
  | V2WalletLowBalanceWebhook
  | V2WalletDepletedWebhook;
export const WebhookEvent: Schema.Codec<WebhookEvent> = /*@__PURE__*/ Schema.Union([
  V2SandboxCreatedWebhook,
  V2SandboxStatusChangedWebhook,
  V2VolumeCreatedWebhook,
  V2VolumeStatusChangedWebhook,
  V2ImageCreatedWebhook,
  V2ImageStatusChangedWebhook,
  V2ImageDeletedWebhook,
  V2SnapshotCreatedWebhook,
  V2SnapshotStatusChangedWebhook,
  V2SnapshotDeletedWebhook,
  V2WalletLowBalanceWebhook,
  V2WalletDepletedWebhook,
]);

/**
 * Decodes a parsed JSON payload as a {@link WebhookEvent}. It fails for an
 * event type outside {@link WEBHOOK_EVENT_TYPES}; check
 * {@link isWebhookEventType} first, or use {@link constructEvent}, to accept
 * event types newer than this SDK.
 */
export const decodeWebhookEvent: (
  input: unknown,
) => Effect.Effect<WebhookEvent, Schema.SchemaError> =
  /*@__PURE__*/ Schema.decodeUnknownEffect(WebhookEvent);

//#endregion

//#region Signature verification

/** The spec's window: refuse a delivery whose timestamp is more than five minutes from now. */
export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;

export type WebhookPayload = string | Uint8Array | ArrayBuffer;
export type WebhookSecret = string | Redacted.Redacted<string>;

/** The three Svix headers, already read off the request. */
export interface WebhookHeaders {
  readonly id: string | null | undefined;
  readonly timestamp: string | null | undefined;
  readonly signature: string | null | undefined;
}

/** A fetch `Headers`, a plain header record (read case-insensitively), or {@link WebhookHeaders}. */
export type WebhookHeaderSource =
  | WebhookHeaders
  | { readonly get: (name: string) => string | null }
  | Readonly<Record<string, string | ReadonlyArray<string> | undefined>>;

export interface VerifySignatureOptions {
  /** Raw request body exactly as Daytona sent it. Do not pass parsed or reserialized JSON. */
  readonly payload: WebhookPayload;
  readonly headers: WebhookHeaderSource;
  /** The endpoint's signing secret (`whsec_...`) from the dashboard's Webhooks page. */
  readonly secret: WebhookSecret;
  /**
   * Maximum allowed distance from now, in seconds, of `svix-timestamp`.
   * Defaults to {@link DEFAULT_WEBHOOK_TOLERANCE_SECONDS}. Pass `0` to skip
   * the check for tests or offline reprocessing.
   */
  readonly toleranceSeconds?: number | undefined;
}

export interface ConstructEventOptions extends VerifySignatureOptions {}

const textEncoder = /*@__PURE__*/ new TextEncoder();
const textDecoder = /*@__PURE__*/ new TextDecoder("utf-8", { fatal: true });

const signatureError = (message: string, cause?: unknown) =>
  new DaytonaWebhookSignatureError({ message, cause });

const payloadParseError = (message: string, cause?: unknown) =>
  new DaytonaWebhookPayloadParseError({ message, cause });

const payloadToBytes = (payload: WebhookPayload): Uint8Array =>
  typeof payload === "string"
    ? textEncoder.encode(payload)
    : payload instanceof ArrayBuffer
      ? new Uint8Array(payload)
      : payload;

const isWebhookHeaders = (source: WebhookHeaderSource): source is WebhookHeaders =>
  "id" in source && "timestamp" in source && "signature" in source;

const readHeaders = (source: WebhookHeaderSource): WebhookHeaders => {
  if (isWebhookHeaders(source)) return source;
  const get = (name: string): string | undefined => {
    if (typeof source.get === "function") return source.get(name) ?? undefined;
    const record = source as Readonly<Record<string, string | ReadonlyArray<string> | undefined>>;
    const key = Object.keys(record).find((k) => k.toLowerCase() === name);
    const value = key === undefined ? undefined : record[key];
    return typeof value === "string" ? value : value?.join(" ");
  };
  return {
    id: get("svix-id"),
    timestamp: get("svix-timestamp"),
    signature: get("svix-signature"),
  };
};

/** Canonical padded base64; `atob` cannot fail on a string that matches. */
const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

/** The bytes of a canonical base64 string, or `undefined` when it is not one. */
const base64ToBytes = (base64: string): Uint8Array | undefined => {
  if (!BASE64.test(base64)) return undefined;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
};

const secretKeyBytes = (secret: WebhookSecret): Uint8Array | undefined => {
  const value = Redacted.isRedacted(secret) ? Redacted.value(secret) : secret;
  const key = base64ToBytes(value.startsWith("whsec_") ? value.slice("whsec_".length) : value);
  return key === undefined || key.byteLength === 0 ? undefined : key;
};

const hmacSha256 = (
  key: Uint8Array,
  content: Uint8Array,
): Effect.Effect<Uint8Array, DaytonaWebhookSignatureError> =>
  Effect.flatMap(CoreCrypto.Crypto, (c) =>
    c.importHmacKey(key).pipe(
      Effect.flatMap((hmacKey) => c.hmacSha256(hmacKey, content)),
      Effect.mapError((cause) =>
        signatureError("Unable to compute the Daytona webhook signature", cause),
      ),
    ),
  );

const signedContent = (id: string, timestamp: string, payload: WebhookPayload): Uint8Array => {
  const prefix = textEncoder.encode(`${id}.${timestamp}.`);
  const body = payloadToBytes(payload);
  const content = new Uint8Array(prefix.byteLength + body.byteLength);
  content.set(prefix, 0);
  content.set(body, prefix.byteLength);
  return content;
};

const constantTimeEqual = (expected: Uint8Array, candidate: Uint8Array): boolean => {
  // JavaScript cannot guarantee CPU-level constant time, but length mismatches
  // are folded into the accumulator so a matching prefix can never succeed.
  let difference = expected.byteLength ^ candidate.byteLength;
  const byteLength = Math.max(expected.byteLength, candidate.byteLength);
  for (let index = 0; index < byteLength; index += 1) {
    difference |= (expected[index] ?? 0) ^ (candidate[index] ?? 0);
  }
  return difference === 0;
};

/** The decodable `v1,<base64>` entries of the space-separated signature header. */
const v1Signatures = (header: string): ReadonlyArray<Uint8Array> =>
  header
    .split(" ")
    .map((entry) => entry.trim())
    .filter((entry) => entry.startsWith("v1,"))
    .flatMap((entry) => base64ToBytes(entry.slice("v1,".length)) ?? []);

/** Fails with {@link DaytonaWebhookSignatureError} unless the delivery is signed with `secret`. */
export const verifySignature = ({
  payload,
  headers,
  secret,
  toleranceSeconds = DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
}: VerifySignatureOptions): Effect.Effect<void, DaytonaWebhookSignatureError> =>
  Effect.gen(function* () {
    const { id, timestamp, signature } = readHeaders(headers);
    if (!id || !timestamp || !signature) {
      return yield* signatureError(
        "svix-id, svix-timestamp and svix-signature headers are required",
      );
    }

    const timestampSeconds = Number(timestamp);
    if (!Number.isSafeInteger(timestampSeconds) || String(timestampSeconds) !== timestamp) {
      return yield* signatureError("svix-timestamp header is invalid");
    }
    if (!Number.isFinite(toleranceSeconds) || toleranceSeconds < 0) {
      return yield* signatureError("Daytona webhook tolerance must be a non-negative number");
    }
    if (toleranceSeconds > 0) {
      const nowSeconds = Math.floor((yield* Clock.currentTimeMillis) / 1000);
      if (Math.abs(nowSeconds - timestampSeconds) > toleranceSeconds) {
        return yield* signatureError(
          `Daytona webhook timestamp is outside the tolerance window of ${toleranceSeconds} seconds`,
        );
      }
    }

    const key = secretKeyBytes(secret);
    if (key === undefined) {
      return yield* signatureError("Daytona webhook secret is not a whsec_ base64 secret");
    }
    const candidates = v1Signatures(signature);
    if (candidates.length === 0) {
      return yield* signatureError("svix-signature header has no v1 signature");
    }

    const expected = yield* hmacSha256(key, signedContent(id, timestamp, payload));
    let matched = false;
    for (const candidate of candidates) matched = constantTimeEqual(expected, candidate) || matched;
    if (!matched) {
      return yield* signatureError(
        "No v1 signature matches the expected Daytona webhook signature",
      );
    }
  });

/**
 * Verifies the signature, parses the body and decodes it as a
 * {@link WebhookEvent}. Returns `Option.none()` for an event type outside
 * {@link WEBHOOK_EVENT_TYPES} -- one newer than this SDK -- which the
 * receiver should still acknowledge with a 2xx. Fails with
 * {@link DaytonaWebhookPayloadParseError} when a signed body is not JSON, has
 * no string `type`, or does not match its event type's schema.
 */
export const constructEvent = (
  options: ConstructEventOptions,
): Effect.Effect<
  Option.Option<WebhookEvent>,
  DaytonaWebhookSignatureError | DaytonaWebhookPayloadParseError
> =>
  Effect.gen(function* () {
    yield* verifySignature(options);
    const parsed: unknown = yield* Effect.try({
      try: () => JSON.parse(textDecoder.decode(payloadToBytes(options.payload))),
      catch: (cause) =>
        payloadParseError("Unable to parse the Daytona webhook payload as JSON", cause),
    });
    const type =
      typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
        ? (parsed as { readonly type?: unknown }).type
        : undefined;
    if (typeof type !== "string") {
      return yield* payloadParseError(
        "Daytona webhook payload must be a JSON object with a string `type`",
      );
    }
    if (!isWebhookEventType(type)) return Option.none();
    const event = yield* decodeWebhookEvent(parsed).pipe(
      Effect.mapError((cause) =>
        payloadParseError(`Daytona webhook payload does not match the ${type} schema`, cause),
      ),
    );
    return Option.some(event);
  });

//#endregion
