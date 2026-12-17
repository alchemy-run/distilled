/**
 * Braintrust-specific error types.
 *
 * Re-exports the common HTTP errors from core and adds Braintrust-specific
 * typed errors observed against the live API.
 */
export {
  BadGateway,
  BadRequest,
  Conflict,
  ConfigError,
  Forbidden,
  GatewayTimeout,
  InternalServerError,
  Locked,
  NotFound,
  ServiceUnavailable,
  TooManyRequests,
  Unauthorized,
  UnprocessableEntity,
  HTTP_STATUS_MAP,
  DEFAULT_ERRORS,
  API_ERRORS,
} from "@distilled.cloud/core/errors";
export type { DefaultErrors } from "@distilled.cloud/core/errors";

import * as Category from "@distilled.cloud/core/category";
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import { applyErrorMatchers } from "@distilled.cloud/core/trait";

/**
 * HTTP 402 -- plan or entitlement upgrade required (for example, Enterprise
 * project groups or paid-plan automations).
 */
export class PaymentRequired
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<PaymentRequired>()("PaymentRequired", {
      message: Schema.String,
    }),
    [
      { status: 402 },
      { status: 403, message: { includes: "subroute=billing" } },
      { status: 403, message: { includes: "not available on your current plan" } },
    ],
  ) {}

/**
 * HTTP 421 -- the organization is hosted on a regional or BYOC data plane
 * (such as `https://api-eu.braintrust.dev`). Direct requests to `redirectUrl`.
 */
export class DataPlaneRedirectError
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<DataPlaneRedirectError>()("DataPlaneRedirectError", {
      message: Schema.String,
      redirectUrl: /*@__PURE__*/ Schema.optional(Schema.String),
      orgName: /*@__PURE__*/ Schema.optional(Schema.String),
    }),
    [{ status: 421 }],
  ) {}

/**
 * HTTP 404 from the AI gateway when the requested model has no accessible
 * upstream AI provider. Observed on live Function Invoke and Proxy Chat
 * Completions calls on 2026-12-10; adding an AI provider key is required.
 */
export class AIProviderNotConfigured
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<AIProviderNotConfigured>()("AIProviderNotConfigured", {
      message: Schema.String,
    }).pipe(Category.withBadRequestError),
    [{ status: 404, message: { includes: "No provider found for" } }],
  ) {}

/** A deleted object and revoked read access have the same response. Never infer absence. */
export class ResourceInaccessible
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ResourceInaccessible>()("ResourceInaccessible", {
      message: Schema.String,
    }).pipe(Category.withAuthError),
    [{ status: 403, message: { matches: "^Missing .+ access to .+, or .+ does not exist" } }],
  ) {}

/** Minting a token requires an owner service token or a UI session. */
export class ServiceTokenRequiresServiceToken
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ServiceTokenRequiresServiceToken>()(
      "ServiceTokenRequiresServiceToken",
      {
        message: Schema.String,
      },
    ).pipe(Category.withAuthError),
    [
      {
        status: 403,
        message: {
          includes:
            "Cannot create a service token. Use the Braintrust UI or a service token instead.",
        },
      },
    ],
  ) {}

/** Unknown Braintrust error -- returned when nothing else matches the failure. */
export class UnknownBraintrustError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownBraintrustError>()(
    "UnknownBraintrustError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper raised by strict/additionalProperties validation. */
export class BraintrustParseError
  extends /*@__PURE__*/ Schema.TaggedError<BraintrustParseError>()("BraintrustParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Braintrust service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`.
 */
export const BraintrustServiceErrors = [
  ...API_ERRORS,
  PaymentRequired,
  DataPlaneRedirectError,
  AIProviderNotConfigured,
  ResourceInaccessible,
  ServiceTokenRequiresServiceToken,
] as const;
export type BraintrustServiceError = InstanceType<(typeof BraintrustServiceErrors)[number]>;
