import { mockHttpClient } from "@distilled.cloud/dev/testing";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import { check, Credentials, DEFAULT_API_BASE_URL } from "../src/credentials.ts";
import {
  AuthorizationPermissionMismatch,
  InvalidParameter,
  LocationNotAvailable,
  OperationInProgress,
  RequestConflict,
  ResourceCreationValidateFailed,
  ResourceNotFound,
  ResourceRestriction,
  ServiceNotFound,
} from "../src/errors.ts";
import { parseArmError } from "../src/protocol-common.ts";
import * as Retry from "../src/retry.ts";
import * as Tables from "../src/services/cosmos-tables.ts";
import * as DeviceRegistry from "../src/services/deviceregistry.ts";
import * as DeviceUpdate from "../src/services/deviceupdate.ts";
import * as Network from "../src/services/network.ts";
import { ServersCreateOrUpdate } from "../src/services/postgresql.ts";
import { GetResourceGroup, ResourceGroupsCreateOrUpdate } from "../src/services/resources.ts";

const subscriptionId = "00000000-0000-0000-0000-000000000000";

const TestCredentials = Layer.effect(
  Credentials,
  Effect.map(
    check({
      token: () => Effect.succeed(Redacted.make("test")),
      subscriptionId,
      apiBaseUrl: DEFAULT_API_BASE_URL,
    }),
    Effect.succeed,
  ),
);

const fail = <A, E>(
  effect: Effect.Effect<A, E, any>,
  status: number,
  error: { code: string; message: string },
) =>
  Effect.runPromise(
    effect.pipe(
      Retry.none,
      Effect.provide(TestCredentials),
      Effect.provide(mockHttpClient({ status, body: JSON.stringify({ error }) })),
      Effect.flip,
    ) as Effect.Effect<E>,
  );

// Error bodies recorded from Azure Resource Manager on 2026-10-01.
describe("Azure error codes", () => {
  test("ParameterOutOfRange is an InvalidParameter", async () => {
    const message =
      "The value of the 'Version' should be in: [11,12,13,14,15,16,17,18]. Verify that the specified parameter value is correct.";
    const error = await fail(
      ServersCreateOrUpdate({
        subscriptionId,
        resourceGroupName: "rg",
        serverName: "pg",
        location: "centralus",
      }),
      400,
      { code: "ParameterOutOfRange", message },
    );
    expect(error).toBeInstanceOf(InvalidParameter);
    expect(error).toMatchObject({ code: "ParameterOutOfRange", message });
  });

  test("LocationNotAvailableForResourceGroup is a LocationNotAvailable", async () => {
    const message =
      "The provided location 'nowhere' is not available for resource group. List of available regions is 'eastasia,southeastasia,centralus'.";
    const error = await fail(
      ResourceGroupsCreateOrUpdate({
        subscriptionId,
        resourceGroupName: "rg",
        location: "nowhere",
      }),
      400,
      { code: "LocationNotAvailableForResourceGroup", message },
    );
    expect(error).toBeInstanceOf(LocationNotAvailable);
    expect(error).toMatchObject({
      code: "LocationNotAvailableForResourceGroup",
      message,
    });
  });
});

// Error bodies recorded from Azure Table Storage on 2026-12-22.
describe("OData error envelopes", () => {
  test("parseArmError unwraps odata.error code and message.value", () => {
    expect(
      parseArmError({
        "odata.error": {
          code: "InvalidResourceName",
          message: {
            lang: "en-US",
            value: "The specifed resource name contains invalid characters.",
          },
        },
      }),
    ).toEqual({
      code: "InvalidResourceName",
      message: "The specifed resource name contains invalid characters.",
      target: undefined,
      details: undefined,
    });
  });

  test("matched and unmatched cosmos-tables errors keep the OData message", async () => {
    const notFoundMessage = "The specified resource does not exist.";
    const notFound = await Effect.runPromise(
      Tables.DeleteTable({
        url: "https://acct.table.core.windows.net",
        table: "doesnotexist",
      }).pipe(
        Retry.none,
        Effect.provide(TestCredentials),
        Effect.provide(
          mockHttpClient({
            status: 404,
            body: JSON.stringify({
              "odata.error": {
                code: "ResourceNotFound",
                message: { lang: "en-US", value: notFoundMessage },
              },
            }),
          }),
        ),
        Effect.flip,
      ),
    );
    expect(notFound._tag).toBe("TableNotFound");
    expect(notFound.message).toBe(notFoundMessage);

    const invalidMessage = "The specifed resource name contains invalid characters.";
    const invalid = await Effect.runPromise(
      Tables.CreateTable({
        url: "https://acct.table.core.windows.net",
        TableName: "1invalid",
      }).pipe(
        Retry.none,
        Effect.provide(TestCredentials),
        Effect.provide(
          mockHttpClient({
            status: 400,
            body: JSON.stringify({
              "odata.error": {
                code: "InvalidResourceName",
                message: { lang: "en-US", value: invalidMessage },
              },
            }),
          }),
        ),
        Effect.flip,
      ),
    );
    expect(invalid._tag).toBe("InvalidResourceName");
    expect(invalid.message).toBe(invalidMessage);
  });
});

// Wire codes several resource providers return: the global map resolves them
// to the service-neutral class, never to one resource provider's class.
describe("Azure error code collisions", () => {
  const resourceGroup = { subscriptionId, resourceGroupName: "rg" };

  test.each([
    ["AuthorizationPermissionMismatch", 403, AuthorizationPermissionMismatch],
    ["OperationInProgress", 400, OperationInProgress],
    ["AnotherOperationInProgress", 409, OperationInProgress],
    ["RetryableError", 409, OperationInProgress],
    ["ServiceNotFound", 404, ServiceNotFound],
    ["RequestConflict", 409, RequestConflict],
    ["ResourceRestriction", 409, ResourceRestriction],
    ["ResourceCreationValidateFailed", 400, ResourceCreationValidateFailed],
  ] as const)(
    "%s on an unrelated resource provider resolves to the service-neutral class",
    async (code, status, expected) => {
      const error = await fail(GetResourceGroup(resourceGroup), status, {
        code,
        message: `${code} happened.`,
      });
      expect(error).toBeInstanceOf(expected);
      expect(error).toMatchObject({ code, message: `${code} happened.` });
    },
  );

  test("Microsoft.DeviceRegistry keeps SchemaRegistryStorageAccessDenied", async () => {
    const error = await fail(
      DeviceRegistry.GetSchemaRegistry({ ...resourceGroup, schemaRegistryName: "sr" }),
      403,
      { code: "AuthorizationPermissionMismatch", message: "The identity does not have access." },
    );
    expect(error).toBeInstanceOf(DeviceRegistry.SchemaRegistryStorageAccessDenied);
  });

  test("an owning service still gets the neutral class for a code it does not own", async () => {
    const network = await fail(
      Network.GetVirtualNetwork({ ...resourceGroup, virtualNetworkName: "vnet" }),
      409,
      { code: "OperationInProgress", message: "Another operation is in progress." },
    );
    expect(network).toBeInstanceOf(OperationInProgress);
    expect(network).not.toBeInstanceOf(Network.NetworkOperationInProgress);

    const deviceUpdate = await fail(
      DeviceUpdate.GetAccount({ ...resourceGroup, accountName: "acct" }),
      409,
      { code: "AnotherOperationInProgress", message: "Another operation is in progress." },
    );
    expect(deviceUpdate).toBeInstanceOf(OperationInProgress);
    expect(deviceUpdate).not.toBeInstanceOf(DeviceUpdate.DeviceUpdateOperationInProgress);
  });
});
