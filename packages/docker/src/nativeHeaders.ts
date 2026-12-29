import { validateHeaderName, validateHeaderValue } from "node:http";
import * as Effect from "effect/Effect";
import * as HttpClientError from "effect/http/HttpClientError";
import type * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Rec from "effect/Record";
import { deniedRequest } from "./http.ts";

// Node can throw synchronously and Bun Fetch can normalize invalid header
// values. Use the native validators before either transport sends anything.
export const validateNativeHeaders =
  (origin: string) => (request: HttpClientRequest.HttpClientRequest) =>
    Effect.try({
      try: () => {
        for (const [name, value] of Rec.toEntries<string, string>(request.headers)) {
          validateHeaderName(name);
          validateHeaderValue(name, value);
        }
        return request;
      },
      catch: () =>
        new HttpClientError.HttpClientError({
          reason: new HttpClientError.EncodeError({
            request: deniedRequest(request, origin),
            description: "Invalid Docker Engine request header",
          }),
        }),
    });
