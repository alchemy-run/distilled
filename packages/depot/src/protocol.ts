import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";
import { DepotParseError, type DepotServiceError, UnknownDepotError } from "./errors.ts";

const rest = /*@__PURE__*/ restProtocol({
  credentials: Effect.flatten(Credentials),
  emptyJsonBody: true,
  baseUrl: () => DEFAULT_API_BASE_URL,
  headers: ({ token, organizationId }) => ({
    Authorization: `Bearer ${Redacted.value(token)}`,
    "Connect-Protocol-Version": "1",
    ...(organizationId && { "X-Depot-Org": organizationId }),
  }),
  unknownError: (info) => new UnknownDepotError(unknownErrorProps(info)),
  parseError: ({ cause }) => new DepotParseError({ cause }),
});

export const DepotProtocol: typeof rest = {
  ...rest,
  call: (operation, input) =>
    operation.config.framing
      ? rest.stream!(operation, input).pipe(
          Stream.runCollect,
          Effect.map((items) => ({ items })),
        )
      : rest.call!(operation, input),
};

export type DepotOpError = DepotServiceError | ErrorOf<typeof DepotProtocol>;
export type DepotOpContext = Credentials | HttpClient.HttpClient;
