import type * as AST from "effect/SchemaAST";
import { getAnn } from "./annotations.ts";
import { toBase64 } from "./base64.ts";
import { SdkError } from "./sdk-error.ts";

export const annotationMetaSymbol = /*@__PURE__*/ Symbol.for(
  "@distilled.cloud/core/annotation-meta",
);

export type Annotatable = {
  annotate(annotations: any): Annotatable;
};

export interface Annotation {
  <A extends Annotatable>(schema: A): A;
  readonly [annotationMetaSymbol]: Array<{
    symbol: symbol | string;
    value: unknown;
  }>;
  readonly [key: symbol]: unknown;
  readonly [key: string]: unknown;
}

/**
 * Build a pipeable schema annotation carrying `value` under `sym`. Exported
 * so SDK packages can define their own protocol traits (e.g. cloudflare's
 * envelope traits, aws's smithy traits) with the same mechanics as the
 * generic ones here. Keys may be symbols or plain strings -- effect Schema
 * annotation dictionaries accept both.
 */
export function makeAnnotation<T>(sym: symbol | string, value: T): Annotation {
  const fn = <A extends Annotatable>(schema: A): A => schema.annotate({ [sym]: value }) as A;
  (fn as any)[annotationMetaSymbol] = [{ symbol: sym, value }];
  (fn as any)[sym] = value;
  return fn as Annotation;
}

/**
 * Combine several annotations into one -- needed where only a single
 * annotations object can be supplied (e.g. the second argument of
 * `S.Class`).
 */
export function all(...annotations: Annotation[]): Annotation {
  const entries: Array<{ symbol: symbol | string; value: unknown }> = [];
  const raw: Record<symbol | string, unknown> = {};
  for (const a of annotations) {
    for (const entry of a[annotationMetaSymbol]) {
      entries.push(entry);
      raw[entry.symbol] = entry.value;
    }
  }
  const fn = <A extends Annotatable>(schema: A): A => schema.annotate(raw) as A;
  (fn as any)[annotationMetaSymbol] = entries;
  for (const { symbol: sym, value } of entries) {
    (fn as any)[sym] = value;
  }
  return fn as Annotation;
}

//#region Generic Operation traits
//#endregion

//#region Generic Http traits

export interface HttpTrait {
  readonly method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";
  /** URI template relative to the service base URL, e.g. `/accounts/{account_id}/foo`. */
  readonly uri: string;
  /** Default success status code (a `ResponseCode()` member can still read the actual code). */
  readonly code?: number;
  /**
   * Request body encoding. Default is JSON; `"multipart"` sends
   * multipart/form-data -- body members become form parts (objects
   * JSON-encoded) and members marked `FormDataFile()` append their files.
   * `"form-urlencoded"` sends application/x-www-form-urlencoded with
   * Stripe-style bracket notation for nested objects and arrays (see
   * `buildRequest`).
   */
  readonly contentType?: "multipart" | "form-urlencoded";
  /**
   * Explicit `Content-Type` for a whole-body (`HttpBody()`) member carrying a
   * preserialized payload, when the API requires a specific media type rather
   * than JSON (e.g. `application/x-ndjson` for Vectorize insert/upsert). The
   * member value is sent verbatim (string/bytes) under this media type.
   */
  readonly bodyMediaType?: string;
  /**
   * Explicit `Accept` for the operation, when the API serves more than one
   * response media type. Atlas pins an API version this way (e.g.
   * `application/vnd.atlas.2024-05-30+json` -- `application/json` alone is a
   * 406). Protocols that don't read it fall back to their own default.
   */
  readonly accept?: string;
  /**
   * Name of the host the operation runs on, when the API serves it from a
   * host other than the service's main one (DigitalOcean's `"inference"`
   * for `inference.do-ai.run`). It names a host and is never a URL: the
   * protocol maps it to a base URL from its credentials, so the caller's
   * configuration decides where the request and its credentials go.
   */
  readonly server?: string;
}

export const httpSymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/http");
/**
 * Operation-level HTTP binding: the request method + URI template. Stamped on
 * the input schema so the protocol can build the request line. URI `{labels}`
 * are filled from members marked with `Label()`.
 */
export const Http = (trait: HttpTrait) => makeAnnotation(httpSymbol, trait);

/**
 * How an operation authenticates, when not with the SDK's credentials:
 *
 * - `"none"`: the request carries no `Authorization` header (a route that
 *   authenticates by a token in its path, or not at all).
 * - `"basic"`: the request carries `Authorization: Basic base64(user:pass)`
 *   (RFC 7617), from the input members marked {@link BasicAuth}, in place of
 *   the credentials' header (an OAuth token route that takes the client id
 *   and secret).
 *
 * An operation without the trait authenticates with the credentials, as the
 * SDK's protocol sets them.
 */
export type AuthScheme = "none" | "basic";

/** Which half of HTTP Basic authentication a member supplies ({@link BasicAuth}). */
export type BasicAuthPart = "username" | "password";

/**
 * Precomputed per-schema auth hook returned by {@link AuthAnnotation.prepare}.
 * Keeping the planning and header-encoding logic behind {@link Auth} ensures
 * SDKs that never call {@link Auth} tree-shake `./base64.ts` and all Basic
 * auth code out completely.
 */
export interface PreparedAuth {
  /** True when the scheme consumes `BasicAuth()` members (skipping body/query binding). */
  readonly skip?: boolean | undefined;
  /** Mutates `headers`; returns an `InvalidInput` payload when input is invalid. */
  readonly apply: (
    headers: Record<string, string>,
    input: Record<string, unknown>,
  ) => { readonly member: string; readonly message: string } | undefined;
}

/** Stored under {@link authSymbol}. */
export interface AuthAnnotation {
  readonly scheme: AuthScheme;
  readonly prepare: (props: ReadonlyArray<AST.PropertySignature>) => PreparedAuth | SdkError;
}

const dropAuthorization = (headers: Record<string, string>): void => {
  for (const name of Object.keys(headers)) {
    if (name.toLowerCase() === "authorization") delete headers[name];
  }
};

const prepareNone = (): PreparedAuth => ({
  apply: (headers) => {
    dropAuthorization(headers);
    return undefined;
  },
});

const prepareBasic = (props: ReadonlyArray<AST.PropertySignature>): PreparedAuth | SdkError => {
  let usernameKey: string | undefined;
  let passwordKey: string | undefined;
  for (const prop of props) {
    const part = getAnn(prop.type, basicAuthSymbol);
    if (part === undefined) continue;
    const key = String(prop.name);
    if (
      getAnn(prop.type, labelSymbol) !== undefined ||
      getAnn(prop.type, headerSymbol) !== undefined ||
      getAnn(prop.type, querySymbol) !== undefined ||
      getAnn(prop.type, deepQuerySymbol) !== undefined ||
      getAnn(prop.type, formDataFileSymbol) !== undefined ||
      getAnn(prop.type, httpBodySymbol) !== undefined
    ) {
      return new SdkError({ message: `BasicAuth member ${key} cannot also bind to the request` });
    }
    if (part === "username") {
      if (usernameKey !== undefined) {
        return new SdkError({
          message: `Auth("basic") has duplicate BasicAuth("username") member: ${key}`,
        });
      }
      usernameKey = key;
    } else if (part === "password") {
      if (passwordKey !== undefined) {
        return new SdkError({
          message: `Auth("basic") has duplicate BasicAuth("password") member: ${key}`,
        });
      }
      passwordKey = key;
    } else {
      return new SdkError({ message: `BasicAuth member ${key} has invalid part: ${String(part)}` });
    }
  }
  if (usernameKey === undefined) {
    return new SdkError({ message: 'Auth("basic") missing BasicAuth("username")' });
  }
  const userKey = usernameKey;
  const passKey = passwordKey;
  return {
    skip: true,
    apply: (headers, input) => {
      dropAuthorization(headers);
      const rawUser = input[userKey];
      if (rawUser === undefined) {
        return {
          member: userKey,
          message: `Input member ${userKey} is required: it is the user id of the operation's HTTP Basic authentication`,
        };
      }
      const user = String(rawUser);
      if (user.includes(":")) {
        return {
          member: userKey,
          message: `Input member ${userKey} cannot hold ":": HTTP Basic authentication ends the user id there`,
        };
      }
      const rawPass = passKey === undefined ? undefined : input[passKey];
      const pass = rawPass === undefined ? "" : String(rawPass);
      headers.authorization = `Basic ${toBase64(`${user}:${pass}`)}`;
      return undefined;
    },
  };
};

export const authSymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/http/auth");
/**
 * Operation-level authentication scheme ({@link AuthScheme}), stamped on the
 * input schema. `buildRequest` drops the `Authorization` header the
 * protocol's credentials give, and for `"basic"` sets its own.
 */
export const Auth = (scheme: AuthScheme) =>
  makeAnnotation<AuthAnnotation>(
    authSymbol,
    scheme === "basic"
      ? { scheme: "basic", prepare: prepareBasic }
      : { scheme: "none", prepare: prepareNone },
  );

export const basicAuthSymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/http/basic-auth");
/**
 * Marks the input member that holds the user id (`"username"`) or the
 * password (`"password"`) of an operation's HTTP Basic authentication
 * (`Auth("basic")`). The member goes only into the `Authorization` header,
 * never into the path, query or body.
 */
export const BasicAuth = (part: BasicAuthPart) =>
  all(
    makeAnnotation(basicAuthSymbol, part),
    makeAnnotation(
      authSymbol,
      (key: string) => new SdkError({ message: `BasicAuth on non-basic op: ${key}` }),
    ),
  );

export const labelSymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/http/label");
/** Bind a member to a `{name}` placeholder in the operation's URI template. */
export const Label = (name?: string) => makeAnnotation(labelSymbol, name ?? true);

export const labelEncodingSymbol = /*@__PURE__*/ Symbol.for(
  "@distilled.cloud/core/http/label-encoding",
);
/** Preserve selected RFC 3986 pchar delimiters inside a single URI label. */
export const LabelEncoding = (options: { readonly preserve: string }) => {
  if (!/^[!$&'()*+,;=:@]*$/.test(options.preserve)) {
    throw new TypeError("LabelEncoding can preserve only URI path-segment delimiters");
  }
  return makeAnnotation(labelEncodingSymbol, options.preserve);
};

export const responseCodeSymbol = /*@__PURE__*/ Symbol.for(
  "@distilled.cloud/core/http/response-code",
);
export const ResponseCode = () => makeAnnotation(responseCodeSymbol, true);

export const headerSymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/http/header");
export const Header = (name?: string) => makeAnnotation(headerSymbol, name ?? true);

export const bodySymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/http/body");
export const Body = (name?: string) => makeAnnotation(bodySymbol, name ?? true);

export const querySymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/http/query");
export const Query = (name?: string) => makeAnnotation(querySymbol, name ?? true);

export const idempotencyTokenSymbol = /*@__PURE__*/ Symbol.for(
  "@distilled.cloud/core/idempotency-token",
);
/**
 * `smithy.api#idempotencyToken`: an input member the API uses to recognize
 * a retried request. When the caller leaves it out, each call fills it with
 * a new UUID, and every automatic retry of that call sends the same one.
 * The UUID is random (v4), or time-ordered (v7, RFC 9562) with `"uuidv7"`
 * for APIs that require it (`distilled.idempotency#format` in the model).
 */
export const IdempotencyToken = (format?: "uuidv7") =>
  makeAnnotation(idempotencyTokenSymbol, format ?? true);

export const commaDelimitedSymbol = /*@__PURE__*/ Symbol.for(
  "@distilled.cloud/core/http/comma-delimited",
);
/**
 * Sends a list-valued `Query` member as ONE comma-separated parameter
 * (`?state=running,paused`) instead of one parameter per item -- OpenAPI's
 * `style: form, explode: false`. Takes the trait value the codegen inlines.
 */
export const CommaDelimited = (_trait?: unknown) => makeAnnotation(commaDelimitedSymbol, true);

export const deepQuerySymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/http/deep-query");
/**
 * Binds a struct-valued input member to a family of DOTTED query parameters:
 * `{ account: { id, name } }` with `DeepQuery("account")` serializes as
 * `?account.id=...&account.name=...` (null/undefined entries skipped). This is
 * how several list endpoints model their filters on the wire (e.g.
 * Cloudflare zones list `account.id` / `account.name`) while the TS surface
 * keeps the nested-object shape (v0 parity).
 */
export const DeepQuery = (name?: string) => makeAnnotation(deepQuerySymbol, name ?? true);

export const httpBodySymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/http-body");
/**
 * Marks the input member whose value IS the entire request body (raw arrays/
 * scalars -- e.g. endpoints that POST a bare JSON array). Mirrors
 * `smithy.api#httpPayload`.
 */
export const HttpBody = () => makeAnnotation(httpBodySymbol, true);

export const stringEncodedSymbol = /*@__PURE__*/ Symbol.for(
  "@distilled.cloud/core/http/string-encoded",
);
/**
 * Marks a member the API only accepts as the STRING spelling of its value --
 * `true` travels as `"true"`, `3` as `"3"` -- while the TS surface keeps the
 * natural type (e.g. Cloudflare's multipart `validation_enabled`, which the
 * docs model as the enum `"true" | "false"`). The protocol stringifies body
 * members on encode, element-wise for lists; `null` is left alone. Query and
 * header bindings already serialize their values as strings, so the trait is
 * documentation there.
 */
export const StringEncoded = () => makeAnnotation(stringEncodedSymbol, true);

export const formDataFileSymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/form-data-file");
/**
 * Marks an input member holding `File`/`Blob` parts for a multipart upload
 * (`Http({ contentType: "multipart" })`). Each file is appended to the form
 * under its own filename.
 */
export const FormDataFile = () => makeAnnotation(formDataFileSymbol, true);
//#endregion

//#region Generic JSON traits

export const keyDictionarySymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/key-dictionary");
/**
 * Deep TS-name->wire-name key dictionary for members whose full structure is
 * not modeled (opaque `Document` content). The protocol renames any matching
 * key at any depth on encode (and the reverse on decode); keys not in the
 * dictionary pass through verbatim.
 *
 * A value may be an array of wire names when the API itself is inconsistent
 * (e.g. queues consumer responses name the worker script `script_name` on
 * create/update but `script` on get/list): the first entry is the canonical
 * wire name used on encode; decode maps every listed spelling back to the
 * TS name.
 */
export type KeyDictionaryEntries = Record<string, string | ReadonlyArray<string>>;

export const KeyDictionary = (dict: KeyDictionaryEntries) =>
  makeAnnotation(keyDictionarySymbol, dict);

export const unionCasesSymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/union-cases");

/**
 * The literal member every case of a union fixes to its own value -- what the
 * docs call the resource `type` or the action `id`. `values[i]` is the value
 * case `i` carries.
 */
export interface UnionDiscriminator {
  readonly key: string;
  readonly values: ReadonlyArray<string>;
}

/**
 * Marks an opaque schema standing in for a discriminated union of object
 * cases, carrying each case's TS-facing key set. For APIs that return every
 * case's keys with `null` for the inactive ones, the protocol uses these key
 * sets to pick the active case and drop the others, so consumers' `"key" in
 * value` discrimination works.
 *
 * Key sets alone cannot tell apart cases that share them -- the 41 resource
 * kinds of `resource_tagging`, the 34 page-rule actions -- so when the union
 * has a discriminator the protocol reads the case off it and only falls back
 * to key-set scoring for a value whose tag is missing or unknown.
 *
 * `dictionaries[i]` holds case `i`'s member-level `T.KeyDictionary`s by TS
 * member name, which the opaque schema cannot carry on the members
 * themselves. An empty one (`{}`) keeps a member's content keys as written:
 * a Worker binding's `json` or `props` is the caller's own JSON. A union
 * with dictionaries is mapped per case in both directions.
 */
export const UnionCases = (
  cases: ReadonlyArray<ReadonlyArray<string>>,
  discriminator?: UnionDiscriminator,
  dictionaries?: ReadonlyArray<Readonly<Record<string, KeyDictionaryEntries>>>,
) =>
  makeAnnotation(unionCasesSymbol, {
    cases,
    ...(discriminator ? { discriminator } : {}),
    ...(dictionaries ? { dictionaries } : {}),
  });
//#endregion

//#region Error matcher traits

export const errorMatchersSymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/core/error-matchers");

/** Exact text, or the conjunction of substring and regular-expression constraints. */
export type ErrorTextMatcher = string | { readonly includes?: string; readonly matches?: string };

/**
 * One wire-matching rule. All supplied constraints must match; separate
 * matchers on a class are alternatives. Empty matchers match nothing.
 *
 * `body` maps RFC 6901 JSON Pointers to scalar constraints. For example,
 * `{ "/success": false, "/result/status": "error" }`. Strings also accept
 * `includes` / `matches`. Missing fields never match, including against null.
 * The empty pointer addresses the entire body; array indices are supported.
 * Header names are case-insensitive; their value constraints are case-sensitive.
 * Each body path and header adds one specificity point, like code/status/message.
 * Protocols evaluate these rules only after identifying a failed response.
 *
 * @example
 * ```ts
 * { status: 200, body: { "/success": false, "/result/status": "error" } }
 * { status: 409, headers: { "x-error-type": { includes: "Conflict" } } }
 * ```
 */
export interface ErrorMatcher {
  readonly code?: number;
  readonly status?: number;
  readonly message?: ErrorTextMatcher;
  readonly body?: Readonly<Record<string, ErrorTextMatcher | number | boolean | null>>;
  readonly headers?: Readonly<Record<string, ErrorTextMatcher>>;
}

/**
 * Stamp wire-matching rules onto a generated error class. Protocols consult
 * these to decide which of an operation's declared error classes a failed
 * response should surface as (most specific matcher wins; ties break by
 * declaration order -- see `matchTypedError` in `core/protocol-http`).
 */
export const applyErrorMatchers = <C>(cls: C, matchers: ReadonlyArray<ErrorMatcher>): C => {
  (cls as any)[errorMatchersSymbol] = matchers;
  return cls;
};

/** Read the matchers stamped on an error class, if any. */
export const getErrorMatchers = (cls: unknown): ReadonlyArray<ErrorMatcher> | undefined =>
  (cls as any)?.[errorMatchersSymbol];
//#endregion
