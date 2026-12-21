/**
 * DaytonaProtocol -- the shared bearer-REST protocol instantiated for
 * Daytona v2.
 *
 *   request:  credentials -> `Authorization: Bearer <token>`, resolved from
 *             the calling fiber on every request. An operation marked
 *             `T.Http({ server: "toolbox" })` (every toolbox operation) goes
 *             to the toolbox URL of the call's `sandboxId` (never sent),
 *             else of the credentials' sandbox, and fails with
 *             `ConfigError` when neither names one; every
 *             other operation goes to `apiBaseUrl`. An operation that takes
 *             an `x-daytona-region` header gets the call's `region_id`
 *             there, else the credentials' `region`, when the call sets none.
 *
 *   response: 2xx JSON is the payload; a 2xx `text/plain` body (an output
 *             that is a `RawResponseRoot` string) is the text as sent. Explicit `null`s stay: the OpenAPI
 *             3.1 documents declare every nullable member
 *             (`type: [..., "null"]`), so the schemas accept them. Failures
 *             carry `{ code, message, source, ... }`: the operation's and
 *             the service's code classes match the `code`, then the status
 *             classes, then {@link UnknownDaytonaError}.
 */

import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type {
  DecodeArgs,
  EncodeArgs,
  ErrorOf,
  Protocol,
  ProtocolOf,
} from "@distilled.cloud/core/protocol";
import {
  getAnn,
  getProps,
  getPropAnn,
  checkLabel,
  InvalidInput,
  resolveNode,
} from "@distilled.cloud/core/protocol-http";
import {
  rawResponseRootSymbol,
  restProtocol,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import { headerSymbol, httpSymbol } from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import type * as AST from "effect/SchemaAST";
import {
  ApiBaseUrl,
  CallSandbox,
  Credentials,
  resolveToolboxBaseUrl,
  type Config,
} from "./credentials.ts";
import {
  DaytonaParseError,
  TokenRequestFailed,
  UnknownDaytonaError,
  type DaytonaServiceError,
} from "./errors.ts";

/**
 * What every generated Daytona operation fails with besides its own errors:
 * the errors declared on the service, and the errors declared on the
 * protocol (its type carries what its code fails with: a response that does
 * not match its schema, a failed response nothing declares, core's REST
 * errors, a toolbox call with no sandbox, and what resolving the credentials
 * fails with). Generated service files annotate operations with
 * `API.OperationMethod<I, O, DaytonaOpError, DaytonaOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type DaytonaOpError =
  | DaytonaServiceError
  | ErrorOf<typeof DaytonaProtocol | typeof DaytonaPublicProtocol>;

/** Context (requirements) of every Daytona operation that sends credentials. */
export type DaytonaOpContext = Credentials | HttpClient.HttpClient;

/** Context of the operations the spec marks public, which send no credentials. */
export type DaytonaPublicOpContext = HttpClient.HttpClient;

/** The `T.Http({ server })` name of the toolbox operations (`scripts/convert.ts`). */
export const TOOLBOX_SERVER = "toolbox";

/** The header that picks the region a sandbox create or search goes to. */
const REGION_HEADER = "x-daytona-region";

const noSandbox = /*@__PURE__*/ Effect.fail(
  new ConfigError({
    message:
      "Daytona toolbox calls require a sandboxId (pass sandboxId on the call, set DAYTONA_SANDBOX_ID, credentials({ sandboxId }), or Daytona.withSandbox({ sandboxId }))",
  }),
);

const sourceHeaders = { "X-Daytona-Source": "distilled" };

/** The headers every Daytona request carries: the bearer credential and the SDK source. */
export const requestHeaders = (creds: Config): Record<string, string> => ({
  Authorization: `Bearer ${Redacted.value(creds.token)}`,
  ...sourceHeaders,
});

/**
 * The configured sandbox's toolbox root, or the `ConfigError` a toolbox call
 * fails with when the credentials name no sandbox.
 */
export const toolboxRoot = (creds: Config): Effect.Effect<string, ConfigError> =>
  creds.sandboxId === undefined
    ? noSandbox
    : Effect.succeed(resolveToolboxBaseUrl(creds.toolboxBaseUrl, creds.sandboxId));

/** The toolbox input member that picks the call's sandbox ({@link SandboxInput}). */
const SANDBOX_MEMBER = "sandboxId";

/**
 * The optional `sandboxId` every toolbox operation's input accepts: the
 * sandbox for this one call, over the credentials' (`withSandbox`,
 * `DAYTONA_SANDBOX_ID`). It is not sent.
 */
export interface SandboxInput {
  readonly sandboxId?: string;
}

/**
 * The calling fiber's credentials for a toolbox call, with the call's own
 * sandbox when it names one: a toolbox call's `sandboxId` wins over the
 * credentials' (rule 15), and a sandbox scope for another sandbox steps
 * aside ({@link CallSandbox}). Fails with `InvalidInput` for an id that is
 * not one non-empty path segment.
 */
export const withCallSandbox = (
  sandboxId: unknown,
): Effect.Effect<Checked<Config>, InvalidInput | TokenRequestFailed, Credentials> => {
  const resolve = Effect.flatten(Credentials);
  if (sandboxId === undefined) return resolve;
  if (
    typeof sandboxId !== "string" ||
    sandboxId.trim() === "" ||
    /[/?#\x00-\x1f\x7f]/.test(sandboxId)
  ) {
    return Effect.fail(
      new InvalidInput({
        member: SANDBOX_MEMBER,
        message:
          typeof sandboxId === "string"
            ? `Daytona sandboxId must be one non-empty path segment, got ${JSON.stringify(String(sandboxId))}`
            : `Daytona sandboxId must be a string, got ${typeof sandboxId}`,
      }),
    );
  }
  return checkLabel(SANDBOX_MEMBER, sandboxId).pipe(
    Effect.andThen(resolve),
    Effect.provideService(CallSandbox, sandboxId),
    Effect.map((creds) => ({ ...creds, sandboxId }) as Checked<Config>),
  );
};

/**
 * Run `effect` (a toolbox request) with the sandbox `input` names, taking
 * the member out of the input so it is never sent.
 */
const withInputSandbox = <A, E, R>(
  input: unknown,
  inputAst: AST.AST,
  effect: (input: unknown) => Effect.Effect<A, E, R>,
) => {
  const http = getAnn(inputAst, httpSymbol) as { server?: string } | undefined;
  if (http?.server !== TOOLBOX_SERVER || typeof input !== "object" || input === null) {
    return effect(input);
  }
  if (!(SANDBOX_MEMBER in input)) return effect(input);
  const sandboxId = (input as Record<string, unknown>)[SANDBOX_MEMBER];
  // The input without the member; a prototype's getters stay readable.
  const rest = Object.assign(Object.create(Object.getPrototypeOf(input)), input);
  delete rest[SANDBOX_MEMBER];
  if (sandboxId === undefined) return effect(rest);
  return Effect.flatMap(withCallSandbox(sandboxId), (scoped) =>
    Effect.provideService(effect(rest), Credentials, Effect.succeed(scoped)),
  );
};

const failures = {
  unknownError: (info: RestErrorInfo) => new UnknownDaytonaError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new DaytonaParseError({ body, cause }),
};

const rest = /*@__PURE__*/ restProtocol({
  // Resolved on the CALLING fiber per request; the Credentials service holds
  // an effect, so a refreshed token is picked up.
  credentials: Credentials,
  baseUrl: (creds, { server }) =>
    server !== TOOLBOX_SERVER
      ? creds.apiBaseUrl
      : creds.sandboxId === undefined
        ? noSandbox
        : resolveToolboxBaseUrl(creds.toolboxBaseUrl, creds.sandboxId),
  headers: requestHeaders,
  ...failures,
});

export const DaytonaPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrl),
  baseUrl: (apiBaseUrl) => apiBaseUrl,
  headers: () => sourceHeaders,
  ...failures,
});

/** The input member bound to `x-daytona-region`, per input schema. */
const regionMembers = /*@__PURE__*/ new WeakMap<AST.AST, string | null>();

const regionMemberOf = (inputAst: AST.AST): string | undefined => {
  let key = regionMembers.get(inputAst);
  if (key === undefined) {
    const prop = getProps(inputAst).find((p) => {
      const header = getPropAnn(p, headerSymbol);
      return typeof header === "string" && header.toLowerCase() === REGION_HEADER;
    });
    key = prop === undefined ? null : String(prop.name);
    regionMembers.set(inputAst, key);
  }
  return key ?? undefined;
};

/**
 * A region as Daytona's SDKs send it (`region.ts` `selectRegion`): blank or
 * `local` (any case) is the default region, which no header names.
 */
const selectRegion = (region: string): string | undefined => {
  const trimmed = region.trim();
  return trimmed === "" || trimmed.toLowerCase() === "local" ? undefined : trimmed;
};

/**
 * `input` with its `x-daytona-region` member filled, when the operation has
 * one and the call left it unset: from the call's own `region_id` when it
 * names one, as Daytona's SDKs route a create to the region it names
 * (`clientCreate.ts`), else from the credentials' region. A `region_id`
 * that is blank or `local` sends no header, so the default region the body
 * asks for is not overridden. The call's own header value wins.
 */
const withRegion = (input: unknown, inputAst: AST.AST) => {
  const key = regionMemberOf(inputAst);
  if (key === undefined || typeof input !== "object" || input === null) {
    return Effect.succeed(input);
  }
  const fields = input as Record<string, unknown>;
  if (fields[key] !== undefined) return Effect.succeed(input);
  if (typeof fields.region_id === "string") {
    const region = selectRegion(fields.region_id);
    return Effect.succeed(
      region === undefined || !/^[\x21-\x7e]+$/.test(region) ? input : { ...input, [key]: region },
    );
  }
  return Effect.map(Effect.flatten(Credentials), (creds) => {
    const region = creds.region === undefined ? undefined : selectRegion(creds.region);
    return region === undefined ? input : { ...input, [key]: region };
  });
};

/** Whether `outputAst` is a `RawResponseRoot` string: a `text/plain` body, verbatim. */
const isRawText = (outputAst: AST.AST): boolean =>
  getAnn(outputAst, rawResponseRootSymbol) !== undefined &&
  resolveNode(outputAst)._tag === "String";

/**
 * {@link rest} with the region default applied to the input first. Calls
 * go through `encode` / `decode` (no whole-call `call`), so the default
 * reaches every request; no Daytona operation streams.
 */
const methods = {
  encode: (args: EncodeArgs) =>
    withInputSandbox(args.input, args.inputAst, (input) =>
      Effect.flatMap(withRegion(input, args.inputAst), (input) => rest.encode({ ...args, input })),
    ),
  // A 2xx `text/plain` body (the sandbox logs) is the output as sent: core
  // would parse `123` or `{}` as JSON first.
  decode: (args: DecodeArgs) =>
    args.response.status >= 200 && args.response.status < 300 && isRawText(args.outputAst)
      ? args.response.text
      : rest.decode(args),
} satisfies Protocol<unknown, unknown>;

export const DaytonaProtocol: ProtocolOf<typeof methods> = methods;
