# @distilled.cloud/agent37

Effect-native SDK for [Agent37](https://www.agent37.com). Agent37 publishes no OpenAPI document, so this SDK is generated from the Agent37 API documentation at https://www.agent37.com/docs: the documentation serves every page as Markdown, and the generator reads the reference pages.

## Installation

```bash
npm install @distilled.cloud/agent37 effect
```

## Quick start

The package root is the Sandbox API. This program creates an instance, runs a command in it, and deletes it.

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Agent37 from "@distilled.cloud/agent37";

const program = Effect.gen(function* () {
  const instance = yield* Agent37.createInstance({ template: "agent37-base", name: "quickstart" });

  const result = yield* Agent37.execInstance({ id: instance.id, command: "uname -sm" });

  yield* Agent37.deleteInstance({ id: instance.id });

  return result.stdout;
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Agent37.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise).then(console.log);
```

## Agent API

`@distilled.cloud/agent37/agent` is the Agent API that agent templates such as `agent37-hermes` serve on each instance. This program streams one turn and prints its text. `AgentInstanceFromEnv` reads the instance id from `AGENT37_INSTANCE_ID`.

```ts
import { Console, Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Agent37 from "@distilled.cloud/agent37";
import * as Agent from "@distilled.cloud/agent37/agent";

const program = Agent.createResponse.stream({ input: "Reply with the single word: pong" }).pipe(
  Stream.runForEach((event) =>
    event.event === "response.output_text.delta" ? Console.log(event.data.text) : Effect.void,
  ),
);

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Agent37.CredentialsFromEnv,
  Agent37.AgentInstanceFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

`Agent37.agentInstance(id)` sets the instance for a scope instead. A call's own `instanceId` member takes precedence over either layer.

## Auth

`CredentialsFromEnv` reads the workspace key from `AGENT37_API_KEY`. The SDK sends it as `Authorization: Bearer` to the Sandbox API at `https://api.agent37.com`, and as `X-Agent37-Key` to the Agent API at `https://{instanceId}.agent37.app`. Set `AGENT37_API_BASE_URL` to use another Sandbox API origin.

`Agent37.fromApiKey({ apiKey, apiBaseUrl, agentBaseUrl })` takes the key as a `Redacted` value instead. `signup` creates a workspace and its first key, so it needs no credentials.
