import * as ConfigProvider from "effect/ConfigProvider";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import * as Config from "../src/config.ts";
import { ConfigError } from "../src/errors.ts";

const withEnv = (env: Record<string, string>) =>
  Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromEnv({ env }));

describe("core/config", () => {
  test("reads from a provided ConfigProvider", async () => {
    const program = Config.all({
      token: Config.Redacted("TOKEN"),
      url: Config.String("URL").pipe(Config.withDefault("https://default")),
      region: Config.String("A").pipe(Config.orElse(() => Config.String("B"))),
      project: Config.option(Config.String("PROJECT")),
    });
    const out = await Effect.runPromise(program.pipe(withEnv({ TOKEN: "t", B: "eu" })));
    expect(Redacted.value(out.token)).toBe("t");
    expect(out.url).toBe("https://default");
    expect(out.region).toBe("eu");
    expect(Option.isNone(out.project)).toBe(true);
  });

  test("reads a variable whose name starts another variable's name", async () => {
    const provider = ConfigProvider.fromEnv({ env: { TOKEN: "a", TOKEN_ID: "b" } });
    const value = await Effect.runPromise(
      Config.String("TOKEN").pipe(Effect.provide(ConfigProvider.layer(provider))),
    );
    expect(value).toBe("a");
  });

  test("a missing required value fails with tag ConfigError", async () => {
    const exit = await Effect.runPromise(
      Effect.result(Config.String("NOPE_NOT_SET").pipe(withEnv({}))),
    );
    expect(exit._tag).toBe("Failure");
    if (exit._tag === "Failure") {
      expect(exit.failure).toBeInstanceOf(ConfigError);
      expect(exit.failure._tag === "ConfigError" && exit.failure.key).toBe("NOPE_NOT_SET");
    }
  });

  test("a provider that cannot read its source fails with its SourceError", async () => {
    const broken = ConfigProvider.make(() =>
      Effect.fail(new ConfigProvider.SourceError({ message: "vault unreachable" })),
    );
    const program = Config.String("TOKEN").pipe(Config.withDefault("fallback"));
    const result = await Effect.runPromise(
      Effect.result(program.pipe(Effect.provideService(ConfigProvider.ConfigProvider, broken))),
    );
    expect(result._tag).toBe("Failure");
    if (result._tag === "Failure") expect(result.failure._tag).toBe("SourceError");
  });

  test("an empty variable is unset, with or without a provided ConfigProvider", async () => {
    const program = Config.String("EMPTY").pipe(Config.withDefault("default"));
    expect(await Effect.runPromise(program.pipe(withEnv({ EMPTY: "" })))).toBe("default");
    process.env.DISTILLED_CONFIG_TEST_EMPTY = "";
    const viaDefault = Config.String("DISTILLED_CONFIG_TEST_EMPTY").pipe(
      Config.withDefault("default"),
    );
    expect(await Effect.runPromise(viaDefault)).toBe("default");
  });

  test("option, withDefault and orElse handle only a missing value", async () => {
    class Boom extends Data.TaggedError("Boom")<{}> {}
    const boom = Effect.fail(new Boom());
    const failures = await Promise.all(
      [
        Config.option(boom),
        boom.pipe(Config.withDefault("default")),
        boom.pipe(Config.orElse(() => Effect.succeed("fallback"))),
      ].map((effect) => Effect.runPromise(Effect.flip(effect as Effect.Effect<unknown, Boom>))),
    );
    for (const failure of failures) expect(failure).toBeInstanceOf(Boom);
  });
});
