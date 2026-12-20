import { mockHttpClient } from "@distilled.cloud/dev/testing";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import {
  check,
  Credentials,
  CredentialsFromEnv,
  fromApiKey,
  fromBasicAuth,
} from "../src/credentials.ts";
import { getFolder } from "../src/services/folder.ts";
import { getDataSources } from "../src/services/grafana.ts";

interface Sent {
  readonly url: string;
  readonly authorization: string | undefined;
  readonly orgId: string | undefined;
}

/** What a call sends with `credentials`: `getDataSources` unless `call` is given. */
const requestOf = async <E>(
  credentials: Layer.Layer<Credentials, E>,
  call: Effect.Effect<unknown, unknown, Credentials | HttpClient.HttpClient> = getDataSources({}),
  body = "[]",
): Promise<Sent> => {
  let sent: Sent = { url: "", authorization: undefined, orgId: undefined };
  await Effect.runPromise(
    call.pipe(
      Effect.provide(
        mockHttpClient((request) => {
          sent = {
            url: request.url,
            authorization: request.headers.authorization,
            orgId: request.headers["x-grafana-org-id"],
          };
          return { body };
        }),
      ),
      Effect.provide(credentials),
    ),
  );
  return sent;
};

/** Build the layer, and fail with the error it fails with. */
const buildError = <E>(credentials: Layer.Layer<Credentials, E>) =>
  Effect.runPromise(Effect.flip(Effect.provide(Effect.asVoid(Credentials), credentials)));

/** `CredentialsFromEnv` reading only `env`, never the process environment. */
const fromEnv = (env: Record<string, string>) =>
  Layer.provide(
    CredentialsFromEnv,
    Layer.succeed(ConfigProvider.ConfigProvider, ConfigProvider.fromUnknown(env)),
  );

describe("fromBasicAuth", () => {
  test("sends the user name and password as HTTP Basic", async () => {
    const credentials = fromBasicAuth({ username: "admin", password: Redacted.make("pa:ss") });
    // base64 of `admin:pa:ss`: the user name ends at the first `:`.
    expect((await requestOf(credentials)).authorization).toBe("Basic YWRtaW46cGE6c3M=");
  });

  test("refuses a user name with a `:`, or an empty password, when the layer is built", async () => {
    for (const [username, password] of [
      ["admin:x", "secret"],
      ["admin", ""],
    ]) {
      const error = await buildError(
        fromBasicAuth({ username, password: Redacted.make(password) }),
      );
      expect(error._tag).toBe("ConfigError");
    }
  });
});

describe("fromApiKey", () => {
  test("refuses an empty token when the layer is built, as check refuses a bare scheme", async () => {
    const error = await buildError(fromApiKey({ apiKey: Redacted.make(" ") }));
    expect(error._tag).toBe("ConfigError");
    const bare = check({ authorization: Redacted.make("Bearer"), apiBaseUrl: "https://g.test" });
    expect((await Effect.runPromise(Effect.flip(bare)))._tag).toBe("ConfigError");
  });

  test("keeps the path Grafana is served under: legacy calls go to its /api, /apis calls to its root", async () => {
    const credentials = fromApiKey({
      apiKey: Redacted.make("t"),
      apiBaseUrl: "https://g.test/grafana/api/",
    });
    expect(await requestOf(credentials)).toEqual({
      url: "https://g.test/grafana/api/datasources",
      authorization: "Bearer t",
      orgId: undefined,
    });
    const folder = await requestOf(
      credentials,
      getFolder({ namespace: "default", name: "a" }),
      '{"metadata":{"name":"a"},"spec":{"title":"A"}}',
    );
    expect(folder.url).toBe(
      "https://g.test/grafana/apis/folder.grafana.app/v1/namespaces/default/folders/a",
    );
  });

  test("sends a positive whole orgId, and refuses any other when the layer is built", async () => {
    expect((await requestOf(fromApiKey({ apiKey: Redacted.make("t"), orgId: "2" }))).orgId).toBe(
      "2",
    );
    // Grafana would act in the default organization for each of these.
    for (const orgId of ["1e3", "0x10", "", "-1", "0", "01", " 1", "1.0"]) {
      const error = await buildError(fromApiKey({ apiKey: Redacted.make("t"), orgId }));
      expect(error.message).toBe("The Grafana organization ID must be a positive whole number");
    }
  });
});

describe("CredentialsFromEnv", () => {
  test("prefers the token, and counts an empty or blank one as unset", async () => {
    const both = { GRAFANA_USER: "admin", GRAFANA_PASSWORD: "secret" };
    expect((await requestOf(fromEnv({ ...both, GRAFANA_TOKEN: "glsa_x" }))).authorization).toBe(
      "Bearer glsa_x",
    );
    for (const token of ["", "  "]) {
      // base64 of `admin:secret`.
      expect((await requestOf(fromEnv({ ...both, GRAFANA_TOKEN: token }))).authorization).toBe(
        "Basic YWRtaW46c2VjcmV0",
      );
    }
  });

  test("names the missing half of a user name and password, without its value", async () => {
    const error = await buildError(fromEnv({ GRAFANA_USER: "admin", GRAFANA_PASSWORD: "" }));
    expect(error._tag).toBe("ConfigError");
    expect(error.message).toContain("GRAFANA_USER is set but GRAFANA_PASSWORD is not");
    expect(error.message).not.toContain("admin");
  });

  test("refuses a GRAFANA_URL that holds a password, without repeating it", async () => {
    const error = await buildError(
      fromEnv({ GRAFANA_TOKEN: "t", GRAFANA_URL: "https://admin:secret@g.test" }),
    );
    expect(error._tag).toBe("ConfigError");
    expect(error.message).not.toContain("secret");
  });
});
