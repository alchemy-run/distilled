import * as API from "@distilled.cloud/core/api";
import { ConfigError } from "@distilled.cloud/core/config";
import { InvalidInput } from "@distilled.cloud/core/protocol-http";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import { withoutCredentials } from "@distilled.cloud/core/send";
import * as Effect from "effect/Effect";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Option from "effect/Option";

/** Prepare the generated request without sending it or exposing encoder failures. */
export const prepareSessionRequest = <I, O, E, R>(
  operation: API.OperationMethod<I, O, E, R>,
  input: I,
) =>
  Effect.gen(function* () {
    const request = yield* API.encodeRequest(operation, input).pipe(
      Effect.mapError((error) => {
        if (error instanceof InvalidInput || error instanceof ConfigError) return error;
        if (HttpClientError.isHttpClientError(error)) return withoutCredentials(error);
        return new SdkError({ message: "Could not encode Docker session request" });
      }),
    );
    const url = yield* HttpClientRequest.toUrl(request).pipe(
      Option.filter(
        (url) =>
          (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password,
      ),
      Effect.fromOption(() => new SdkError({ message: "Invalid Docker session endpoint" })),
    );
    // Reject invalid field bytes before handing credentials to a native transport.
    if (/[^\t\x20-\x7e\x80-\xff]/.test(request.headers.authorization ?? "")) {
      return yield* withoutCredentials(
        new HttpClientError.HttpClientError({
          reason: new HttpClientError.EncodeError({
            request,
            description: "Invalid Docker authorization header",
          }),
        }),
      );
    }
    return { request, url };
  });
