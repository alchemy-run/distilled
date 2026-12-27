import { mockHttpClient } from "@distilled.cloud/dev/testing";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import { check, Credentials, DEFAULT_API_BASE_URL } from "../src/credentials.ts";
import {
  AuthorizationFailed,
  AuthorizationPermissionMismatch,
  InvalidParameter,
  LocationNotAvailable,
  OperationInProgress,
  PreconditionFailed,
  RequestConflict,
  RequestRateLimitExceeded,
  ResourceConflict,
  ResourceCreationValidateFailed,
  ResourceNotFound,
  ResourceRestriction,
  ServiceNotFound,
} from "../src/errors.ts";
import { parseArmError } from "../src/protocol-common.ts";
import * as Retry from "../src/retry.ts";
import * as ApiManagement from "../src/services/apimanagement.ts";
import * as CognitiveServices from "../src/services/cognitiveservices.ts";
import * as ContainerService from "../src/services/containerservice.ts";
import * as Tables from "../src/services/cosmos-tables.ts";
import * as Datadog from "../src/services/datadog.ts";
import * as DeviceRegistry from "../src/services/deviceregistry.ts";
import * as DeviceUpdate from "../src/services/deviceupdate.ts";
import * as HealthcareApis from "../src/services/healthcareapis.ts";
import * as NetApp from "../src/services/netapp.ts";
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

const failBody = <A, E>(effect: Effect.Effect<A, E, any>, status: number, body: unknown) =>
  Effect.runPromise(
    effect.pipe(
      Retry.none,
      Effect.provide(TestCredentials),
      Effect.provide(
        mockHttpClient({
          status,
          body: typeof body === "string" ? body : JSON.stringify(body),
        }),
      ),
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

  test("AuthorizationPermissionMismatch on an unrelated provider is not SchemaRegistryStorageAccessDenied", async () => {
    const error = await fail(GetResourceGroup(resourceGroup), 403, {
      code: "AuthorizationPermissionMismatch",
      message: "The principal lacks the data role.",
    });
    expect(error).not.toBeInstanceOf(DeviceRegistry.SchemaRegistryStorageAccessDenied);
  });

  test("Microsoft.DeviceRegistry keeps SchemaRegistryStorageAccessDenied", async () => {
    const error = await fail(
      DeviceRegistry.GetSchemaRegistry({ ...resourceGroup, schemaRegistryName: "sr" }),
      403,
      { code: "AuthorizationPermissionMismatch", message: "The identity does not have access." },
    );
    expect(error).toBeInstanceOf(DeviceRegistry.SchemaRegistryStorageAccessDenied);
  });

  test("Microsoft.DeviceUpdate keeps DeviceUpdateOperationInProgress", async () => {
    const error = await failBody(
      DeviceUpdate.GetAccount({ ...resourceGroup, accountName: "acct" }),
      400,
      { code: "OperationInProgress", message: "ValidationException" },
    );
    expect(error).toBeInstanceOf(DeviceUpdate.DeviceUpdateOperationInProgress);
  });

  test.each(["AnotherOperationInProgress", "RetryableError"])(
    "Microsoft.Network keeps NetworkOperationInProgress for %s",
    async (code) => {
      const error = await fail(
        Network.GetVirtualNetwork({ ...resourceGroup, virtualNetworkName: "vnet" }),
        409,
        { code, message: "Another operation is in progress." },
      );
      expect(error).toBeInstanceOf(Network.NetworkOperationInProgress);
    },
  );

  test("Microsoft.Network keeps NetworkOperationInProgress for its in-progress messages", async () => {
    const error = await fail(
      Network.GetVirtualNetwork({ ...resourceGroup, virtualNetworkName: "vnet" }),
      409,
      {
        code: "Conflict",
        message: "The resource is in Updating state from previous operation.",
      },
    );
    expect(error).toBeInstanceOf(Network.NetworkOperationInProgress);
  });

  test("Microsoft.ApiManagement keeps ApiManagementServiceNotFound", async () => {
    const error = await fail(
      ApiManagement.GetApiManagementService({ ...resourceGroup, serviceName: "apim" }),
      404,
      { code: "ServiceNotFound", message: "The service does not exist." },
    );
    expect(error).toBeInstanceOf(ApiManagement.ApiManagementServiceNotFound);
  });

  test("Microsoft.CognitiveServices keeps CognitiveServicesRequestConflict", async () => {
    const error = await fail(
      CognitiveServices.GetAccount({ ...resourceGroup, accountName: "acct" }),
      409,
      { code: "RequestConflict", message: "Another write is in progress." },
    );
    expect(error).toBeInstanceOf(CognitiveServices.CognitiveServicesRequestConflict);
  });

  test("Microsoft.NetApp keeps NetAppCreationRestricted", async () => {
    const error = await fail(NetApp.GetAccount({ ...resourceGroup, accountName: "acct" }), 409, {
      code: "ResourceRestriction",
      message: "Creation of 'netAppAccounts' has been restricted in this region.",
    });
    expect(error).toBeInstanceOf(NetApp.NetAppCreationRestricted);
  });

  test("Microsoft.Datadog keeps DatadogMonitorCreationValidateFailed", async () => {
    const error = await fail(Datadog.GetMonitor({ ...resourceGroup, monitorName: "mon" }), 400, {
      code: "ResourceCreationValidateFailed",
      message: "The resource validation failed.",
    });
    expect(error).toBeInstanceOf(Datadog.DatadogMonitorCreationValidateFailed);
  });

  test("Cosmos DB for Table keeps TablePermissionDenied for AuthorizationPermissionMismatch", async () => {
    const error = await failBody(
      Tables.DeleteTable({ url: "https://acct.table.core.windows.net", table: "t" }),
      403,
      {
        "odata.error": {
          code: "AuthorizationPermissionMismatch",
          message: { lang: "en-US", value: "The principal lacks the data role." },
        },
      },
    );
    expect(error._tag).toBe("TablePermissionDenied");
  });

  test("the owning services match the flat { code } body shape too", async () => {
    const registry = await failBody(
      DeviceRegistry.GetSchemaRegistry({ ...resourceGroup, schemaRegistryName: "sr" }),
      403,
      { code: "AuthorizationPermissionMismatch", message: "The identity does not have access." },
    );
    expect(registry).toBeInstanceOf(DeviceRegistry.SchemaRegistryStorageAccessDenied);

    const network = await failBody(
      Network.GetVirtualNetwork({ ...resourceGroup, virtualNetworkName: "vnet" }),
      409,
      { code: "AnotherOperationInProgress", message: "Another operation is in progress." },
    );
    expect(network).toBeInstanceOf(Network.NetworkOperationInProgress);

    const apim = await failBody(
      ApiManagement.GetApiManagementService({ ...resourceGroup, serviceName: "apim" }),
      404,
      { code: "ServiceNotFound", message: "The service does not exist." },
    );
    expect(apim).toBeInstanceOf(ApiManagement.ApiManagementServiceNotFound);

    const cognitive = await failBody(
      CognitiveServices.GetAccount({ ...resourceGroup, accountName: "acct" }),
      409,
      { code: "RequestConflict", message: "Another write is in progress." },
    );
    expect(cognitive).toBeInstanceOf(CognitiveServices.CognitiveServicesRequestConflict);

    const netapp = await failBody(
      NetApp.GetAccount({ ...resourceGroup, accountName: "acct" }),
      409,
      {
        code: "ResourceRestriction",
        message: "Creation of 'netAppAccounts' has been restricted in this region.",
      },
    );
    expect(netapp).toBeInstanceOf(NetApp.NetAppCreationRestricted);

    const datadog = await failBody(
      Datadog.GetMonitor({ ...resourceGroup, monitorName: "mon" }),
      400,
      { code: "ResourceCreationValidateFailed", message: "The resource validation failed." },
    );
    expect(datadog).toBeInstanceOf(Datadog.DatadogMonitorCreationValidateFailed);
  });

  test("Microsoft.DeviceUpdate matches the ARM { error } envelope too", async () => {
    const error = await fail(
      DeviceUpdate.GetAccount({ ...resourceGroup, accountName: "acct" }),
      400,
      { code: "OperationInProgress", message: "ValidationException" },
    );
    expect(error).toBeInstanceOf(DeviceUpdate.DeviceUpdateOperationInProgress);
  });

  test("the owning-service classes keep the message and body, without a numeric code", async () => {
    const error = await fail(
      DeviceRegistry.GetSchemaRegistry({ ...resourceGroup, schemaRegistryName: "sr" }),
      403,
      { code: "AuthorizationPermissionMismatch", message: "The identity does not have access." },
    );
    expect(error).toMatchObject({
      message: "The identity does not have access.",
      body: {
        error: {
          code: "AuthorizationPermissionMismatch",
          message: "The identity does not have access.",
        },
      },
    });
    expect((error as unknown as { code?: unknown }).code).toBeUndefined();
    expect((error as unknown as { target?: unknown }).target).toBeUndefined();
  });

  test("Microsoft.Network keeps NetworkOperationInProgress for the second in-progress message", async () => {
    const error = await fail(
      Network.GetVirtualNetwork({ ...resourceGroup, virtualNetworkName: "vnet" }),
      409,
      { code: "Conflict", message: "Previous request in-progress. Try again later." },
    );
    expect(error).toBeInstanceOf(Network.NetworkOperationInProgress);
  });

  test("Network's in-progress messages no longer map to NetworkOperationInProgress on other providers", async () => {
    const error = await fail(GetResourceGroup(resourceGroup), 409, {
      code: "Conflict",
      message: "The resource is in Updating state from previous operation.",
    });
    expect(error).toBeInstanceOf(ResourceConflict);
    expect(error).not.toBeInstanceOf(Network.NetworkOperationInProgress);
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

  test("services that shared a narrow class now get the neutral one", async () => {
    const deviceUpdate = await fail(
      DeviceUpdate.GetAccount({ ...resourceGroup, accountName: "acct" }),
      400,
      { code: "ResourceCreationValidateFailed", message: "The resource validation failed." },
    );
    expect(deviceUpdate).toBeInstanceOf(ResourceCreationValidateFailed);
    expect(deviceUpdate).not.toBeInstanceOf(Datadog.DatadogMonitorCreationValidateFailed);

    const healthcare = await fail(
      HealthcareApis.GetService({ ...resourceGroup, resourceName: "fhir" }),
      409,
      { code: "RequestConflict", message: "Another write is in progress." },
    );
    expect(healthcare).toBeInstanceOf(RequestConflict);
    expect(healthcare).not.toBeInstanceOf(CognitiveServices.CognitiveServicesRequestConflict);

    const containers = await fail(
      ContainerService.GetManagedCluster({ ...resourceGroup, resourceName: "aks" }),
      409,
      { code: "AnotherOperationInProgress", message: "Another operation is in progress." },
    );
    expect(containers).toBeInstanceOf(OperationInProgress);
    expect(containers).not.toBeInstanceOf(Network.NetworkOperationInProgress);
  });

  test("the neutral classes keep the ARM target", async () => {
    const target = "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/rg";
    const error = await failBody(GetResourceGroup(resourceGroup), 404, {
      error: { code: "ServiceNotFound", message: "The service does not exist.", target },
    });
    expect(error).toBeInstanceOf(ServiceNotFound);
    expect(error).toMatchObject({
      code: "ServiceNotFound",
      message: "The service does not exist.",
      target,
    });
  });

  test.each([
    ["ResourceNotFound", 404, ResourceNotFound],
    ["AuthorizationFailed", 403, AuthorizationFailed],
    ["InvalidParameter", 400, InvalidParameter],
    ["Conflict", 409, ResourceConflict],
    ["PreconditionFailed", 412, PreconditionFailed],
    ["TooManyRequests", 429, RequestRateLimitExceeded],
    ["LocationNotAvailableForResourceGroup", 400, LocationNotAvailable],
  ] as const)("existing typed error %s still matches", async (code, status, expected) => {
    const error = await fail(GetResourceGroup(resourceGroup), status, {
      code,
      message: `${code} happened.`,
    });
    expect(error).toBeInstanceOf(expected);
  });
});
