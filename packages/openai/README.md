# @distilled.cloud/openai

Effect-native SDK for the [OpenAI API](https://developers.openai.com/api), generated from the OpenAPI document OpenAI publishes in [openai/openai-openapi](https://github.com/openai/openai-openapi).

## Installation

```bash
npm install @distilled.cloud/openai effect
```

## Quick start

Call an operation for the whole answer, or its `.stream` for the answer as it is written.

```ts
import { Console, Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as OpenAI from "@distilled.cloud/openai";

const program = Effect.gen(function* () {
  const completion = yield* OpenAI.createChatCompletion({
    model: "gpt-5",
    messages: [{ role: "user", content: "Name three colors." }],
  });
  yield* Console.log(completion.choices[0]?.message.content);

  yield* OpenAI.createResponse.stream({ model: "gpt-5", input: "Write a haiku." }).pipe(
    Stream.runForEach((event) =>
      event.type === "response.output_text.delta" ? Console.log(event.delta) : Effect.void,
    ),
  );
});

const Live = Layer.mergeAll(FetchHttpClient.layer, OpenAI.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

- `OPENAI_API_KEY`: a project API key, sent as `Authorization: Bearer`.
- `OPENAI_ORG_ID`, `OPENAI_PROJECT_ID` (optional): sent as `OpenAI-Organization` and `OpenAI-Project`.
- `OPENAI_BASE_URL` (optional): another API root than `https://api.openai.com/v1`.

`OpenAI.fromApiKey({ apiKey, apiBaseUrl, organization, project })` builds the same layer from a `Redacted` key.

The `admin` module takes an [admin key](https://platform.openai.com/settings/organization/admin-keys) from its own service: `OpenAI.AdminCredentialsFromEnv` reads `OPENAI_ADMIN_KEY`, and `OpenAI.fromAdminKey` takes one.

```ts
import * as OpenAI from "@distilled.cloud/openai";
import * as Admin from "@distilled.cloud/openai/admin";

const names = Admin.listProjects
  .items({})
  .pipe(Stream.map((project) => project.name), Stream.runCollect);

names.pipe(
  Effect.provide(Layer.mergeAll(FetchHttpClient.layer, OpenAI.AdminCredentialsFromEnv)),
  Effect.runPromise,
);
```

## Modules

| Import | Operations |
| --- | --- |
| `@distilled.cloud/openai` | Responses, chat, audio, images, embeddings, moderations, files, batches, vector stores, containers, conversations, skills, Realtime and Live calls |
| `@distilled.cloud/openai/admin` | Organization administration: projects, users, roles, API keys, usage, costs, audit logs |
| `@distilled.cloud/openai/unstable/agents` | Agents, sessions, environments and vaults (beta) |
| `@distilled.cloud/openai/unstable/chatkit` | ChatKit sessions and threads (beta) |
| `@distilled.cloud/openai/unstable/beta_responses` | Responses with beta features, chosen by `openaiBeta` |
| `@distilled.cloud/openai/unstable/openai` | Webhook endpoints (beta) |

Operations OpenAI marks deprecated are not generated: Assistants, Evals, fine-tuning, videos, legacy completions and audio translation. WebSocket connections (Realtime, Responses) are not covered.

Paged lists have `.pages(input)` and `.items(input)`.

## Streaming

`createChatCompletion`, `createResponse`, `getResponse`, `createSpeech`, `createTranscription`, `createImage`, `createImageEdit` and `createAgentSession` have `.stream(input)`, which sets the request's `stream` for you. `listAgentSessionEvents` always answers a stream, so calling it returns one.

A failure that OpenAI reports in the middle of a stream fails the stream with `UnknownOpenAIError`. An agent session's failures are events of the session, so they arrive as items.

## Files

Pass a `File` with its real name: OpenAI reads the audio format from the extension.

```ts
OpenAI.createTranscription({
  file: new File([bytes], "meeting.mp3"),
  model: "gpt-4o-transcribe",
});
```

Downloads (`createSpeech`, `downloadFile`, `getSkillContent`) answer `{ body, contentType }` with `body` a `Stream` of bytes.

These fields are left out for now: `expires_after` on `createFile`, and `include`, `timestamp_granularities`, `languages`, `keywords`, `known_speaker_names` and `known_speaker_references` on `createTranscription`.

## Errors

The status picks the error class. OpenAI's own `code` and `param` are on the error's `body`:

```ts
OpenAI.createEmbedding({ model: "text-embedding-3-small", input: "" }).pipe(
  Effect.catchTag("BadRequest", (error) => Effect.logError(error.message, error.body)),
);
```
