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
 * The AI gateway found no upstream AI provider the caller can use for the
 * requested model; adding an AI provider key is required. Observed live as
 * 404 `No provider found for '<model>'` on Function Invoke and Proxy Chat
 * Completions (2026-12-10), and as 401 text/plain `Braintrust gateway error:
 * no provider credentials available` on `POST /v1/proxy/completions` and
 * `POST /v1/proxy/embeddings` (2026-12-20), which a provider's own 401 (a bad
 * key) would otherwise share as `Unauthorized`.
 */
export class AIProviderNotConfigured
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<AIProviderNotConfigured>()("AIProviderNotConfigured", {
      message: Schema.String,
    }).pipe(Category.withBadRequestError),
    [
      { status: 404, message: { includes: "No provider found for" } },
      {
        status: 401,
        message: { includes: "Braintrust gateway error: no provider credentials available" },
      },
    ],
  ) {}

/**
 * The AI gateway refused the caller's own Braintrust API key. Observed live as
 * 401 text/plain `Braintrust gateway error: auth failed [401 Unauthorized]:
 * Invalid API Key` on every `POST /v1/proxy/*` route with an invalid bearer
 * (2026-12-21). An upstream provider's 401 (a bad provider key) stays
 * `Unauthorized`, so the two can be told apart.
 */
export class GatewayAuthFailed
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<GatewayAuthFailed>()("GatewayAuthFailed", {
      message: Schema.String,
    }).pipe(Category.withAuthError),
    [{ status: 401, message: { includes: "Braintrust gateway error: auth failed" } }],
  ) {}

/**
 * A deleted object and revoked read access have the same response. Never infer absence.
 *
 * Braintrust answers a missing (or inaccessible) object with a status and
 * wording that vary by resource and method; each matcher is one live form
 * (api.braintrust.dev, full-access service token, random or just-deleted id):
 *
 * - 403 `Missing read access to project id <id>, or the project does not
 *   exist` on GETs, also `GET /v1/column` and `GET /v1/env_var` for a missing
 *   scoping project (2026-11-12, 2026-11-13, 2026-11-18).
 * - 400 text/plain `Missing update access to project id <id>, or the project
 *   does not exist` on PATCH and DELETE, and the ACL routes' 400 `..., or the
 *   acl does not exist` (2026-11-12).
 * - 400 `Prompt does not exist or you do not have access` (and `Function ...`)
 *   on prompt and function reads, updates and deletes (2026-11-12).
 * - 400 text/plain `Service token not found` on `DELETE /v1/service_token/{id}`
 *   (2026-11-12).
 * - 404 `Function not found (searching for {"function_id":...})` on
 *   `POST /v1/function/{id}/invoke` (2026-11-12).
 * - The environment assignment routes (2026-12-19): 400 `No association found
 *   for object <id> in environment <slug>` for a missing assignment, 400
 *   `Environment(s) not found: <slug>` and `Environment with slug '<slug>' not
 *   found` for a missing environment. Only those routes use these phrases, so
 *   they are matched here with the rest rather than on four operations.
 *
 * Each matcher pairs a status with the object-specific phrase, so a
 * validation 400 (zod issues, `Extraneous key`) stays `BadRequest`.
 */
export class ResourceInaccessible
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ResourceInaccessible>()("ResourceInaccessible", {
      message: Schema.String,
    }).pipe(Category.withAuthError),
    [
      { status: 403, message: { matches: "^Missing .+ access to .+, or .+ does not exist" } },
      { status: 400, message: { matches: "^Missing .+ access to .+, or .+ does not exist" } },
      { status: 400, message: { matches: "^\\w+ does not exist or you do not have access" } },
      { status: 400, message: { matches: "^Service token not found" } },
      { status: 404, message: { matches: "^Function not found \\(searching for " } },
      { status: 400, message: { matches: "^No association found for object " } },
      { status: 400, message: { matches: "^Environment\\(s\\) not found: " } },
      { status: 400, message: { matches: "^Environment with slug '[^']*' not found" } },
    ],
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
  GatewayAuthFailed,
  ResourceInaccessible,
  ServiceTokenRequiresServiceToken,
] as const;
export type BraintrustServiceError = InstanceType<(typeof BraintrustServiceErrors)[number]>;
