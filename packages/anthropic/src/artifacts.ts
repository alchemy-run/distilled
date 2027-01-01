import { fromBase64 } from "@distilled.cloud/core/base64";
import { Crypto, type CryptoError, hex } from "@distilled.cloud/core/crypto";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { AnthropicParseError, NotFound } from "./errors.ts";
import type { AnthropicOpContext, AnthropicOpError } from "./protocol.ts";
import {
  type ArtifactUploadTarget,
  authorizeArtifactUpload,
  publishArtifactUploads,
  readArtifactFiles,
  uploadArtifactFile,
} from "./unstable-services/artifacts_mcp.ts";

export { createArtifactFromType, listArtifactFiles } from "./unstable-services/artifacts_mcp.ts";

export interface ReadArtifactFileInput {
  readonly slug: string;
  readonly path: string;
}

export interface ArtifactFileBody {
  readonly body: Uint8Array;
  readonly contentType: string;
}

export interface PublishArtifactFile {
  readonly path: string;
  readonly body: Uint8Array;
}

export interface PublishArtifactFilesInput {
  readonly slug: string;
  readonly baseVersion: string;
  readonly files: ReadonlyArray<PublishArtifactFile>;
  readonly remove?: ReadonlyArray<string> | undefined;
  /** Not seen live. */
  readonly sharedLive?: string | undefined;
  /** The artifact's current title. Needed when `sharedLive` is `public`. Not seen live. */
  readonly artifactTitle?: string | undefined;
}

export interface PublishedArtifactFiles {
  readonly version: string;
}

const UPLOAD_CONCURRENCY = 8;

const unreadable = (cause: string) => new AnthropicParseError({ body: "[REDACTED]", cause });

const isObject = (value: unknown): value is object => typeof value === "object" && value !== null;

const isListOfObjects = (value: unknown): boolean => Array.isArray(value) && value.every(isObject);

const filesOf = <File>({
  files,
}: {
  readonly files: ReadonlyArray<File>;
}): Effect.Effect<ReadonlyArray<File>, AnthropicParseError> =>
  isListOfObjects(files)
    ? Effect.succeed(files)
    : Effect.fail(unreadable("the answer lists no files"));

export const readArtifactFile = (
  input: ReadArtifactFileInput,
): Effect.Effect<ArtifactFileBody, AnthropicOpError, AnthropicOpContext> =>
  Effect.gen(function* () {
    const answer = yield* readArtifactFiles({ slug: input.slug, paths: [input.path] });
    const { contents, missing } = answer;
    const [file] = yield* filesOf(answer);
    if (file === undefined) {
      return yield* new NotFound({
        message: typeof missing === "string" ? missing : `No file is served at ${input.path}`,
      });
    }
    const resources = Array.isArray(contents) ? contents.filter(isObject) : [];
    const blob = resources.find(({ uri }) => uri === file.uri)?.blob;
    const body = typeof blob === "string" ? fromBase64(blob) : undefined;
    if (body === undefined || body.length !== file.size) {
      return yield* unreadable(`${input.path}: the answer does not hold the file's bytes`);
    }
    if (typeof file.content_type !== "string") {
      return yield* unreadable(`${input.path}: the answer names no content type`);
    }
    return { body, contentType: file.content_type };
  });

const uploadFile = (
  { path, body }: PublishArtifactFile,
  upload: ArtifactUploadTarget,
): Effect.Effect<void, AnthropicOpError, AnthropicOpContext> =>
  Effect.gen(function* () {
    const url: unknown = upload.url;
    const uploadId =
      typeof url === "string" ? url.split("/api/artifacts/mcp/upload/")[1] : undefined;
    if (uploadId === undefined || upload.method !== "PUT") {
      return yield* unreadable(`${path}: the upload is not a PUT to the artifacts server`);
    }
    const token = isObject(upload.headers) ? upload.headers.X_Upload_Token : undefined;
    if (!Redacted.isRedacted(token) || typeof Redacted.value(token) !== "string") {
      return yield* unreadable(`${path}: the upload has no token`);
    }
    yield* uploadArtifactFile({ upload_id: uploadId, xUploadToken: token, body }).pipe(
      Effect.catchTag("UploadAlreadyUsed", () => Effect.void),
    );
  });

const uploadFiles = (slug: string, files: ReadonlyArray<PublishArtifactFile>) =>
  Effect.gen(function* () {
    const crypto = yield* Crypto;
    const hashed = yield* Effect.forEach(files, ({ path, body }) =>
      Effect.map(crypto.sha256(body), (digest) => ({ path, body, sha256: hex(digest) })),
    );
    const bySha = new Map(hashed.map((file) => [file.sha256, file]));
    if (bySha.size === 0) return [];
    const authorized = yield* authorizeArtifactUpload({
      slug,
      for_tool: "publish_files",
      files: [...bySha.values()].map(({ path, body, sha256 }) => ({
        name: path,
        size: body.length,
        sha256,
      })),
    });
    const targets = yield* filesOf(authorized);
    const uris = new Map(targets.map(({ sha256, uri }) => [sha256, uri]));
    yield* Effect.forEach(
      targets,
      ({ sha256, upload }) => {
        const file = bySha.get(sha256);
        return isObject(upload) && file !== undefined ? uploadFile(file, upload) : Effect.void;
      },
      { concurrency: UPLOAD_CONCURRENCY, discard: true },
    );
    return yield* Effect.forEach(hashed, ({ path, sha256 }) => {
      const uri = uris.get(sha256);
      return typeof uri === "string"
        ? Effect.succeed({ as: path, uri })
        : Effect.fail(unreadable(`${path}: the answer names no uri for the file`));
    });
  });

export const publishArtifactFiles = (
  input: PublishArtifactFilesInput,
): Effect.Effect<PublishedArtifactFiles, AnthropicOpError | CryptoError, AnthropicOpContext> =>
  Effect.gen(function* () {
    const files = yield* uploadFiles(input.slug, input.files);
    const { version } = yield* publishArtifactUploads({
      slug: input.slug,
      base_version: input.baseVersion,
      mode: "patch",
      files,
      ...(input.remove === undefined ? {} : { remove: [...input.remove] }),
      ...(input.sharedLive === undefined || input.sharedLive === "owner"
        ? {}
        : { shared_live: input.sharedLive }),
      ...(input.artifactTitle === undefined ? {} : { artifact_title: input.artifactTitle }),
    });
    if (typeof version !== "string") return yield* unreadable("the answer names no version");
    return { version };
  });
