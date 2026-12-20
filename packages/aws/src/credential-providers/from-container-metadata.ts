/**
 * Credentials from the container credential endpoint, as the ECS agent
 * serves it.
 */

import * as Effect from "effect/Effect";
import { createLazyProvider } from "../credentials-service.ts";
import { type CredentialSource, CredentialSourceError, env, retry } from "./credential-source.ts";
import {
  DEFAULT_LINK_LOCAL_HOST,
  ENV_CMDS_AUTH_TOKEN,
  ENV_CMDS_FULL_URI,
  ENV_CMDS_RELATIVE_URI,
  isEcsHostUrl,
  notEcsHostMessage,
} from "./from-http.ts";
import { DEFAULT_TIMEOUT_MS, getHttpCredentials } from "./metadata-credentials.ts";

/**
 * The container credential endpoint (`AWS_CONTAINER_CREDENTIALS_*`). Differs
 * from `fromHttp` in accepting only the link-local or loopback hosts,
 * reading the token from the environment only, and not retrying by default.
 */
export const containerMetadataSource = (
  options: { timeout?: number; maxRetries?: number } = {},
): CredentialSource =>
  retry(
    Effect.flatMap(
      Effect.all([env(ENV_CMDS_RELATIVE_URI), env(ENV_CMDS_FULL_URI)]),
      ([relative, full]) => {
        let url: URL;
        if (relative) {
          try {
            url = new URL(relative, DEFAULT_LINK_LOCAL_HOST);
          } catch {
            return Effect.fail(
              new CredentialSourceError({
                message: `${relative} is not a valid container metadata service path`,
                tryNextLink: false,
              }),
            );
          }
          if (!isEcsHostUrl(url)) {
            return Effect.fail(
              new CredentialSourceError({
                message: notEcsHostMessage(relative),
                tryNextLink: false,
              }),
            );
          }
        } else if (full) {
          try {
            url = new URL(full);
          } catch {
            return Effect.fail(
              new CredentialSourceError({
                message: `${full} is not a valid container metadata service URL`,
                tryNextLink: false,
              }),
            );
          }
          if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
            return Effect.fail(
              new CredentialSourceError({
                message: `${url.hostname} is not a valid container metadata service hostname`,
                tryNextLink: false,
              }),
            );
          }
          if (url.protocol !== "http:" && url.protocol !== "https:") {
            return Effect.fail(
              new CredentialSourceError({
                message: `${url.protocol} is not a valid container metadata service protocol`,
                tryNextLink: false,
              }),
            );
          }
        } else {
          return Effect.fail(
            new CredentialSourceError({
              message:
                "The container metadata credential provider cannot be used unless" +
                ` the ${ENV_CMDS_RELATIVE_URI} or ${ENV_CMDS_FULL_URI} environment` +
                " variable is set",
              tryNextLink: false,
            }),
          );
        }
        const target = url;
        return Effect.flatMap(env(ENV_CMDS_AUTH_TOKEN), (token) =>
          getHttpCredentials(target, token, options.timeout ?? DEFAULT_TIMEOUT_MS),
        );
      },
    ),
    options.maxRetries ?? 0,
  );

const hints = ["Ensure a container credential endpoint is available."];

/** The container credential endpoint, as the ECS agent serves it. */
export const fromContainerMetadata = (options: { timeout?: number; maxRetries?: number } = {}) =>
  createLazyProvider(containerMetadataSource(options), "container", hints);
