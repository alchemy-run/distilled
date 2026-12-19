/**
 * The requests every token-minting provider makes: call a Google token
 * endpoint, turn its error body into a `GCPCredentialsError`, and read the
 * OAuth2 token response.
 */

import { checkLabel } from "@distilled.cloud/core/protocol-http";
import { reveal } from "@distilled.cloud/core/redacted";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { Credentials, type Token } from "../credentials-service.ts";
import { Endpoint } from "../endpoint.ts";
import { GCPCredentialsError } from "../errors.ts";
import type { TokenRequest } from "../services/oauth2_v2.ts";

export const CLOUD_PLATFORM_SCOPE = "https://www.googleapis.com/auth/cloud-platform";
export const OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";

/** OAuth: `{ error, error_description }`; Google APIs: `{ error: { message } }`. */
const errorText = (body: unknown): string | undefined => {
  if (typeof body !== "object" || body === null) return undefined;
  const { error, error_description } = body as {
    error?: unknown;
    error_description?: unknown;
  };
  if (typeof error_description === "string") return error_description;
  if (typeof error === "string") return error;
  if (typeof error === "object" && error !== null) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return undefined;
};

/**
 * Send `request` and return the body as text, failing with the endpoint's
 * own error text on a non-2xx status. `step` names the call in the message;
 * no message ever contains a credential.
 */
export const requestText = (
  step: string,
  request: HttpClientRequest.HttpClientRequest,
): Effect.Effect<
  { readonly text: string; readonly headers: Readonly<Record<string, string>> },
  GCPCredentialsError,
  HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const http = yield* HttpClient.HttpClient;
    const response = yield* http.execute(request);
    const text = yield* response.text;
    if (response.status < 200 || response.status >= 300) {
      let body: unknown;
      try {
        body = JSON.parse(text);
      } catch {
        body = undefined;
      }
      return yield* new GCPCredentialsError({
        message: `${step} failed with status ${response.status}: ${errorText(body) ?? text.slice(0, 200)}`,
        status: response.status,
      });
    }
    return { text, headers: response.headers };
  }).pipe(
    Effect.catchTag(
      "HttpClientError",
      (cause) => new GCPCredentialsError({ message: `${step} failed: ${cause.message}`, cause }),
    ),
  );

/** {@link requestText}, parsed as a JSON object. */
export const requestJson = (step: string, request: HttpClientRequest.HttpClientRequest) =>
  requestText(step, request).pipe(
    Effect.flatMap(({ text }) => {
      let body: unknown;
      try {
        body = JSON.parse(text);
      } catch {
        body = undefined;
      }
      return typeof body === "object" && body !== null
        ? Effect.succeed(body as Record<string, unknown>)
        : Effect.fail(
            new GCPCredentialsError({ message: `${step} returned a body that is not JSON.` }),
          );
    }),
  );

/**
 * The claims of a service account's JWT bearer assertion. `subject` makes
 * the token act as that Google Workspace user (domain-wide delegation).
 */
export const jwtBearerClaims = (
  options: {
    readonly clientEmail: string;
    readonly scopes?: ReadonlyArray<string> | undefined;
    readonly tokenUrl: string;
    readonly subject?: string | undefined;
  },
  issuedAtSeconds: number,
) => ({
  iss: options.clientEmail,
  scope: (options.scopes ?? [CLOUD_PLATFORM_SCOPE]).join(" "),
  aud: options.tokenUrl,
  iat: issuedAtSeconds,
  exp: issuedAtSeconds + 3600,
  ...(options.subject && { sub: options.subject }),
});

type OperationFailure = {
  readonly _tag: string;
  readonly message: string;
  readonly body?: unknown;
};

const runOperation = <M, A>(
  step: string,
  load: () => Promise<M>,
  call: (operations: M) => Effect.Effect<A, OperationFailure, Credentials | HttpClient.HttpClient>,
  options: {
    readonly endpoint: Option.Option<URL>;
    readonly accessToken?: Redacted.Redacted<string> | undefined;
  },
): Effect.Effect<A & object, GCPCredentialsError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    let status: number | undefined;
    const http = yield* HttpClient.HttpClient;
    const client = HttpClient.tap(
      options.accessToken === undefined
        ? HttpClient.mapRequest(http, HttpClientRequest.removeHeader("authorization"))
        : http,
      (response) =>
        Effect.sync(() => {
          status = response.status;
        }),
    );
    const body = yield* loadModule(load).pipe(
      Effect.flatMap(call),
      Effect.provide(lenient),
      Effect.provideService(Endpoint, options.endpoint),
      Effect.provideService(
        Credentials,
        Effect.succeed({ accessToken: options.accessToken ?? Redacted.make("") }),
      ),
      Effect.provideService(HttpClient.HttpClient, client),
      Effect.mapError((cause: OperationFailure) =>
        cause._tag === "GCPParseError"
          ? new GCPCredentialsError({ message: `${step} returned a body that is not JSON.` })
          : status === undefined || (status >= 200 && status < 300)
            ? new GCPCredentialsError({ message: `${step} failed: ${cause.message}`, cause })
            : new GCPCredentialsError({
                message: `${step} failed with status ${status}: ${errorText(cause.body) ?? cause.message}`,
                status,
              }),
      ),
    );
    return typeof body === "object" && body !== null
      ? body
      : yield* new GCPCredentialsError({ message: `${step} returned a body that is not JSON.` });
  });

const tokenEndpoint = (
  step: string,
  tokenUrl: string,
  path: string,
): Effect.Effect<Option.Option<URL>, GCPCredentialsError> => {
  const url = URL.canParse(tokenUrl) ? new URL(tokenUrl) : undefined;
  if (
    url === undefined ||
    !/^https?:$/.test(url.protocol) ||
    url.search !== "" ||
    url.hash !== "" ||
    !url.pathname.endsWith(`/${path}`)
  ) {
    return Effect.fail(
      new GCPCredentialsError({
        message: `${step} cannot use the token URL ${JSON.stringify(String(tokenUrl))}: it must be an http(s) URL whose path ends in /${path}.`,
      }),
    );
  }
  url.pathname = url.pathname.slice(0, -path.length);
  return Effect.succeed(Option.some(url));
};

export const oauth2Token = (
  step: string,
  tokenUrl: string,
  input: TokenRequest,
  issuedAt = Date.now(),
): Effect.Effect<Token, GCPCredentialsError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const endpoint = yield* tokenEndpoint(step, tokenUrl, "token");
    const body = yield* runOperation(
      step,
      () => import("./token-operation.ts"),
      (operations) => operations.token(input),
      { endpoint },
    );
    return yield* operationToken(step, body, issuedAt);
  });

/** Trade a signed JWT bearer assertion for an access token at `tokenUrl`. */
export const exchangeJwtBearer = (
  step: string,
  tokenUrl: string,
  assertion: string,
  issuedAt: number,
): Effect.Effect<Token, GCPCredentialsError, HttpClient.HttpClient> =>
  oauth2Token(
    step,
    tokenUrl,
    {
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: Redacted.make(assertion),
    },
    issuedAt,
  );

/**
 * Call an IAM Credentials operation on `serviceAccountEmail` with `source`'s
 * token, e.g. `generateAccessToken` or `signJwt`. `step` names the call in
 * the message.
 */
export const iamCredentials = <A>(
  step: string,
  serviceAccountEmail: string,
  source: { readonly accessToken: Redacted.Redacted<string> },
  call: (
    operations: typeof import("./iam-credentials-operations.ts"),
    name: string,
  ) => Effect.Effect<A, OperationFailure, Credentials | HttpClient.HttpClient>,
): Effect.Effect<A & object, GCPCredentialsError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const notASegment = new GCPCredentialsError({
      message: `The service account ${JSON.stringify(String(serviceAccountEmail))} cannot be a URL path segment.`,
    });
    if (String(serviceAccountEmail).includes("/")) return yield* notASegment;
    yield* checkLabel("serviceAccountEmail", serviceAccountEmail).pipe(
      Effect.mapError(() => notASegment),
    );
    return yield* runOperation(
      step,
      () => import("./iam-credentials-operations.ts"),
      (operations) => call(operations, `projects/-/serviceAccounts/${serviceAccountEmail}`),
      { endpoint: Option.none(), accessToken: source.accessToken },
    );
  });

const operationToken = (
  step: string,
  body: {
    readonly access_token?: Redacted.Redacted<string> | undefined;
    readonly expires_in?: number | undefined;
  },
  issuedAt: number,
): Effect.Effect<Token, GCPCredentialsError> => {
  const accessToken = reveal(body.access_token);
  return oauthToken(step, { access_token: accessToken, expires_in: body.expires_in }, issuedAt);
};

/**
 * An OAuth2 token response (`access_token`, `expires_in`). `issuedAt` is
 * when the request was sent, so the expiry errs early.
 */
export const oauthToken = (
  step: string,
  body: Record<string, unknown>,
  issuedAt: number,
): Effect.Effect<Token, GCPCredentialsError> => {
  if (typeof body.access_token !== "string") {
    return Effect.fail(new GCPCredentialsError({ message: `${step} returned no access_token.` }));
  }
  const expiresIn = typeof body.expires_in === "number" ? body.expires_in : 3600;
  return Effect.succeed({
    accessToken: Redacted.make(body.access_token),
    expiresAt: issuedAt + expiresIn * 1000,
  });
};
