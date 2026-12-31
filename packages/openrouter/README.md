# @distilled.cloud/openrouter

Effect-native SDK for [OpenRouter](https://openrouter.ai), one API for the models of many providers, generated from the OpenAPI document it serves at [`https://openrouter.ai/openapi.json`](https://openrouter.ai/openapi.json).

## Installation

```bash
npm install @distilled.cloud/openrouter effect
```

## Quick start

Call an operation for the whole answer, or its `.stream` for the answer as it is written.

```ts
import { Console, Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as OpenRouter from "@distilled.cloud/openrouter";

const program = Effect.gen(function* () {
  const completion = yield* OpenRouter.createChatCompletion({
    model: "openai/gpt-5",
    messages: [{ role: "user", content: "Name three colors." }],
  });
  yield* Console.log(completion.choices[0]?.message.content);

  yield* OpenRouter.createChatCompletion
    .stream({
      model: "anthropic/claude-sonnet-4.5",
      messages: [{ role: "user", content: "Write a haiku." }],
    })
    .pipe(Stream.runForEach((chunk) => Console.log(chunk.choices[0]?.delta.content)));
});

const Live = Layer.mergeAll(FetchHttpClient.layer, OpenRouter.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

- `OPENROUTER_API_KEY`: an [API key](https://openrouter.ai/settings/keys), sent as `Authorization: Bearer`. The account operations (keys, guardrails, workspaces, credits) take a [management key](https://openrouter.ai/settings/management-keys) in the same place.
- `OPENROUTER_BASE_URL` (optional): another API root than `https://openrouter.ai/api/v1`.

`OpenRouter.fromApiKey` builds the same layer from a `Redacted` key, and can name your app for OpenRouter's rankings and analytics:

```ts
OpenRouter.fromApiKey({
  apiKey,
  app: { url: "https://myapp.com", title: "My App", categories: ["cli-agent"] },
});
```

`listSpeechModels`, `listTranscriptionModels`, `getSpeechModel`, `getTranscriptionModel` and the credit purchase guides need no `Credentials` layer.

## What is covered

- **Models:** `createChatCompletion`, `createResponse`, `createMessage` (the Anthropic Messages format), `createEmbedding`, `createRerank`, `createImage`, `createVideo`, `createSpeech`, `createTranscription`, batches and files.
- **Catalogue:** `listModels`, `listModelEndpoints`, `listProviders`, benchmarks and rankings.
- **Account:** API keys, provider keys (BYOK), guardrails and policies, presets, routing, workspaces, SCIM, observability destinations, the vault, credits and usage.
- **Alpha** (`@distilled.cloud/openrouter/unstable/openrouter`): `createAlphaDecision` and `createAlphaExtraction`.

Paged lists have `.pages(input)` and `.items(input)`.

## Streaming

`createChatCompletion`, `createResponse`, `createMessage` and `createImage` have `.stream(input)`, which sets the request's `stream` for you. A failure that OpenRouter reports in the middle of a stream fails the stream with `UnknownOpenRouterError`; its `code` and `message` are the provider's.

## Buying credits

`createCreditPurchase` without a payment fails with `PaymentRequired`, whose `headers["www-authenticate"]` lists the ways to pay. Pay one and call again with the same `idempotencyKey` and the credential in `paymentAuthorization`. `getCreditPurchasesSetup` is OpenRouter's guide.

## Errors

The status picks the error class. The provider's own error is in `error.metadata` on the error's `body`:

```ts
OpenRouter.createChatCompletion({ model, messages }).pipe(
  Effect.catchTag("PaymentRequired", (error) => Effect.logError(error.message, error.body)),
);
```
