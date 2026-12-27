/**
 * A provider's Blood client, read from its Effect SDK by running it
 * (dev-time only).
 *
 * Where a request goes, which credential goes in which header, and where an
 * error keeps its message are TypeScript functions in each package's
 * `protocol.ts` and `credentials.ts`. Rather than write them again in Blood,
 * this builds the package's `CredentialsFromEnv` with a marker in each
 * variable, calls an operation over an `HttpClient` that answers from memory,
 * and reads where the markers came out. Nothing goes over the network.
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { getAnn } from "@distilled.cloud/core/annotations";
import { categoriesKey, isThrottling, isTransientError } from "@distilled.cloud/core/category";
import { HTTP_STATUS_MAP } from "@distilled.cloud/core/errors";
import * as core from "@distilled.cloud/core/pagination";
import { getErrorMatchers, httpSymbol } from "@distilled.cloud/core/trait";
import * as Cause from "effect/Cause";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import type { BloodSdk } from "./blood-sdks.ts";
import {
  ident,
  OWN_ERROR_FIELDS,
  str,
  type BloodEndpoint,
  type BloodServiceError,
} from "./blood.ts";
import { oneLine } from "./naming.ts";

/** Text with configured values in it. */
type Part = string | { readonly env: string } | { readonly base64: Template };
type Template = readonly Part[];

interface Seen {
  readonly base: Template;
  readonly headers: ReadonlyMap<string, Template>;
  /** Query parameters that carry a credential. */
  readonly query: ReadonlyMap<string, Template>;
  /** Where its errors keep their message, when not where the client's do. */
  readonly messageAt?: readonly string[];
  /** Whether it names no `Accept`. */
  readonly bare: boolean;
}

/** What a variable that need not be set changes. */
interface Tweak {
  readonly env: string;
  /** The one value that does it, for a variable that names one of a few: `production`. */
  readonly value?: string;
  /** A value it takes. */
  readonly tried?: string;
  readonly seen: Seen;
  /** What other variables change once this one is set. */
  readonly inner?: readonly Tweak[];
}

/** A variable that no header or host shows. */
interface Setting {
  readonly env: string;
  readonly doc: string;
  /** The path label it stands for when a call leaves that out, and what stands for it. */
  readonly label?: { readonly member: string; readonly usual: string };
  /** The header it is sent in, on every call. */
  readonly header?: string;
  /** Whether it is the API's address. */
  readonly base?: boolean;
}

/** One of the client's own hosts, or a service with a client of its own. */
interface Place {
  readonly base: Template;
  readonly tweaks: readonly Tweak[];
}

export interface BloodClient {
  /** The values the client was read with. */
  readonly env: ReadonlyMap<string, string>;
  readonly required: readonly string[];
  /** What each optional variable changes. */
  readonly optional: readonly Tweak[];
  /** Whether a hand-written layer beside the client finds its credentials in a way that can fail. */
  readonly fallible?: boolean;
  /** What a call reads besides credentials and hosts, such as the region its paths name. */
  readonly settings?: readonly Setting[];
  /** The older names of a variable, which are read when it is not set. */
  readonly aliases: ReadonlyMap<string, readonly string[]>;
  /**
   * The variables whose address needs no scheme: `acme.example.com` is `https://acme.example.com`.
   * With what follows a name alone: `.zendesk.com`, or nothing when a name alone is no address.
   */
  readonly addresses: ReadonlyMap<string, string>;
  readonly seen: Seen;
  readonly messageAt: readonly string[];
  /** Whether a call can bring its own token, so that a sign-in must wait until one doesn't. */
  readonly ownToken?: boolean;
  /** Whether some of its operations take no credentials. */
  readonly publicCalls?: boolean;
  readonly codeAt: readonly string[];
  readonly resultAt: string;
  readonly failsWhen: string | undefined;
  /** The base URL of each other host the API's operations name. */
  /** More fields of the endpoint, as Blood source. */
  readonly more?: string;
  readonly servers: ReadonlyMap<string, Place>;
  /** The headers a public operation sends as well. */
  readonly publicHeaders: readonly string[];
  /** Service modules no operation of which could be called, and why: nothing says how they differ. */
  readonly unread: readonly string[];
  /** Service modules sent to a host, or with headers, of their own. */
  readonly apart: ReadonlyMap<string, Seen & { readonly tweaks?: readonly Tweak[] }>;
  /**
   * Service modules whose address only the program can change, by a field of `Config`: neither the
   * API's own address nor a variable does.
   */
  readonly homes?: Readonly<
    Record<string, { readonly field: string; readonly doc: string; readonly usual: string }>
  >;
  /** Why the operations of a service module need a client of their own, by its file. */
  readonly foreign: ReadonlyMap<string, string>;
  /** Why single operations do, by `<module> <operation key>`. */
  readonly foreignOperations: ReadonlyMap<string, string>;
  /** Service modules whose operations are sent without credentials. */
  readonly anonymous: ReadonlySet<string>;
  /** The other ways to sign in, each with the variables it needs. */
  readonly ways: readonly Way[];
  /** The sign-ins that first ask for a token. */
  readonly login?: Login | undefined;
}

/** One way to sign in: what it needs, and what is sent for it. */
interface Way {
  readonly env: ReadonlyMap<string, string>;
  readonly required: readonly string[];
  readonly seen: Seen;
}

/**
 * How a provider trades one credential for the token its calls carry. In every
 * text `{VAR}` stands for a variable's value, `{base}` for the API's base URL,
 * `{VAR|usual}` for a setting or what stands for it,
 * `{subject}` for the identity token of another platform, and `{refresh}` for
 * the refresh token the last answer gave, or the configured one.
 */
export interface Grant {
  /** The variant of `Auth`: `ClientCredentials`. */
  readonly name: string;
  readonly doc: string;
  /** Its variables. One that ends in `?` can be left out, and so is a field that names it. */
  readonly vars: readonly string[];
  readonly step: string;
  readonly url: string;
  readonly form?: Readonly<Record<string, string>>;
  readonly json?: Readonly<Record<string, string>>;
  /** Blood source of the whole request, for one that is signed. */
  readonly request?: string;
  /** Blood source of the token itself, for one no server is asked for. */
  readonly mint?: string;
  readonly headers?: Readonly<Record<string, string>>;
  /** Where the answer has the token, `/access_token` by default. */
  readonly tokenAt?: string;
  /** How long before it expires a token is replaced. */
  readonly earlyMs?: number;
  /** How long a token lasts when its answer does not say. */
  readonly lifetimeMs?: number;
  /** Whether the refresh token changes with each use. */
  readonly rotates?: boolean;
  /** Other members of the answer that the configuration takes, by variable. */
  readonly also?: Readonly<Record<string, string>>;
  /** The domain a URL among them must be on. */
  readonly alsoOn?: string;
}

export interface Login {
  /** The variable the token is sent as. */
  readonly token: string;
  readonly grants: readonly Grant[];
  /** A required variable made of another: `[from, template]`. */
  readonly derive?: Readonly<Record<string, readonly [string, string]>>;
}

/**
 * Values that probing can't guess, `$` standing for the marker. The variables
 * a package needs, when it takes one credential or another.
 */
const HINTS: Record<string, Record<string, string>> = {
  agent37: { AGENT37_API_KEY: "$" },
  azure: { AZURE_BEARER_TOKEN: "$", AZURE_SUBSCRIPTION_ID: "$" },
  dropbox: { DROPBOX_ACCESS_TOKEN: "$" },
  iceberg: { ICEBERG_CATALOG_URI: "https://$.example.com", ICEBERG_TOKEN: "$" },
  questrade: { QUESTRADE_ACCESS_TOKEN: "$", QUESTRADE_API_SERVER: "https://$.example.com" },
  telegram: { TELEGRAM_BOT_TOKEN: "123456789:AAH$abcdefghijklmnopqrstuvwxyz" },
  wechat: { WECHAT_ACCESS_TOKEN: "$" },
};

/**
 * SDKs whose environment holds no token to send, only what one is traded for.
 * The layer that takes a token is called in place of `CredentialsFromEnv`.
 */
const TOKEN_LAYERS: Record<
  string,
  {
    readonly env: Record<string, string>;
    readonly layer: (credentials: Record<string, any>, env: (name: string) => string) => unknown;
  }
> = {
  "mongodb-atlas": {
    env: { MONGODB_ATLAS_ACCESS_TOKEN: "$" },
    layer: (c, env) =>
      c.fromAccessToken({
        accessToken: Redacted.make(env("MONGODB_ATLAS_ACCESS_TOKEN")),
        // Only a comparison sets it.
        ...(env("MONGODB_ATLAS_API_BASE_URL")
          ? { apiBaseUrl: env("MONGODB_ATLAS_API_BASE_URL") }
          : {}),
      }),
  },
  "starburst-galaxy": {
    env: { STARBURST_GALAXY_DOMAIN: "$.example.com", STARBURST_GALAXY_ACCESS_TOKEN: "$" },
    layer: (c, env) =>
      c.fromAccessToken({
        domain: env("STARBURST_GALAXY_DOMAIN"),
        accessToken: Redacted.make(env("STARBURST_GALAXY_ACCESS_TOKEN")),
      }),
  },
};

/** The layer that takes a token itself, for the SDKs of {@link TOKEN_LAYERS} and an `env` that has one. */
export const layerOf = (
  sdk: string,
  credentials: Record<string, any>,
  env: (name: string) => string | undefined,
): unknown => {
  const token = TOKEN_LAYERS[sdk];
  return token && Object.keys(token.env).every((name) => env(name) !== undefined)
    ? token.layer(credentials, (name) => env(name)!)
    : undefined;
};

/** Where core keeps an operation's config, and Cloudflare an operation's own host. */
const OPERATION = Symbol.for("@distilled.cloud/core/api/OperationState");
const CLOUDFLARE_HOST = Symbol.for("@distilled.cloud/cloudflare/host");

/** An operation's name, however it is cased. */
export const operationKey = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Where the AWS SDK keeps the status of an error class. */
const HTTP_ERROR = "distilled-aws/http-error" as any;

/** The headers an operation's own members are sent as. */
/** What the generated TypeScript says of an operation. */
export interface OperationFacts {
  /** The name `protocol.ts` gives the protocol it is sent with. */
  readonly protocol: string | undefined;
  /** Its HTTP binding, with what the package's generate script adds to the model's. */
  readonly http: Readonly<Record<string, unknown>>;
  /** The function that walks its pages, when it is not core's own. */
  readonly strategy: string | undefined;
  /** The error classes its service lists. */
  readonly serviceErrors: readonly any[];
}

/** The facts of each operation, by `<module> <operation key>`. */
export const operationFacts = async (sdk: BloodSdk): Promise<Map<string, OperationFacts>> => {
  const names = new Map<unknown, string>();
  for (const file of readdirSync(sdk.src).filter((f) => /protocol[\w-]*\.ts$/.test(f))) {
    const module: Record<string, unknown> = await import(path.join(sdk.src, file));
    for (const [name, value] of Object.entries(module)) {
      if (name.endsWith("Protocol")) names.set(value, name);
    }
  }
  const strategies = new Map<unknown, string>();
  const pagination = path.join(sdk.src, "pagination.ts");
  if (existsSync(pagination))
    for (const [name, value] of Object.entries(await import(pagination)))
      if (!Object.values(core).includes(value as any)) strategies.set(value, name);
  const out = new Map<string, OperationFacts>();
  for (const dir of [sdk.services, "unstable-services"]) {
    const at = path.join(sdk.modules, dir);
    if (!existsSync(at)) continue;
    for (const file of readdirSync(at).filter((f) => f.endsWith(".ts") && f !== "index.ts")) {
      const module: Record<string, any> = await import(path.join(at, file));
      for (const [name, op] of Object.entries(module)) {
        if (typeof op !== "function" || op[OPERATION] === undefined) continue;
        let http: Record<string, unknown>;
        try {
          http = getAnn(op.input?.ast, httpSymbol) as any;
        } catch {
          continue;
        }
        const config = op[OPERATION].configFn();
        out.set(`${dir}/${file} ${operationKey(name)}`, {
          protocol: names.get(config.protocol),
          http: http ?? {},
          strategy: strategies.get(op[OPERATION].strategy),
          serviceErrors: config.serviceErrors ?? [],
        });
      }
    }
  }
  return out;
};

/** An endpoint function in a hand-written file, and the operations it serves. */
export interface ServedEndpoint extends BloodEndpoint {
  readonly protocols: readonly string[];
  /** The first path segments it serves, when not all: `/streams`. */
  readonly under: readonly string[];
  /** The `server` its operations name, when only some of them do. */
  readonly server: string | undefined;
}

const listOf = (text: string | undefined): string[] =>
  (text ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

/**
 * The endpoint functions of a hand-written file. A doc comment says what each
 * serves, by the names `protocol.ts` gives its protocols:
 *
 *     /// Serves `S2Protocol` under `/streams`.
 *     pub fn basin_endpoint() -> distilled.Endpoint needs { s2.Basin } {
 */
export const servedEndpoints = (text: string, namespace: string): ServedEndpoint[] =>
  [
    ...text.matchAll(
      /\/\/\/ Serves ([^\n]*?)( under [^\n]*?)?( at `[^\n]*?)?\.\n(?:\/\/\/[^\n]*\n)*pub fn (\w+)\(([^)]*)\) -> distilled\.Endpoint(?:\s+needs \{([^}]*)\})?(?:\s+fails \{([^}]*)\})?/g,
    ),
  ].map((m) => ({
    protocols: [...m[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]),
    under: [...(m[2] ?? "").matchAll(/`([^`]+)`/g)].map((x) => x[1]),
    server: /`([^`]+)`/.exec(m[3] ?? "")?.[1],
    fn: `${namespace}.${m[4]}`,
    params: listOf(m[5]).map((p) => p.split(":")[0].trim().replace(/^r#/, "")),
    needs: listOf(m[6]).map((n) => (n.includes(".") ? n : `${namespace}.${n}`)),
    fails: listOf(m[7]).map((n) => (n.includes(".") ? n : `${namespace}.${n}`)),
  }));

/** What a class declares besides what every error has. */
const declaredFields = (cls: any): Array<{ wire: string; type: string }> =>
  Object.entries<any>(cls.fields ?? {})
    .filter(([name]) => !OWN_ERROR_FIELDS.has(name.toLowerCase()) && name !== "_tag")
    .map(([wire, schema]) => {
      const ast = schema?.ast;
      const parts = (ast?._tag === "Union" ? ast.types : [ast])
        .map((t: any) => t?._tag)
        .filter((t: string) => t !== "Undefined" && t !== "Null");
      const type =
        parts.length === 1
          ? ({ String: "str", Number: "f64", Boolean: "bool" } as Record<string, string>)[parts[0]]
          : undefined;
      return { wire, type: type ?? "std.json.Value" };
    });

/** The SDK's service errors, from the list its `errors.ts` exports. */
export const readServiceErrors = async (
  src: string,
  /** Classes the protocol fails with that the list leaves out. */
  more: readonly string[] = [],
): Promise<BloodServiceError[]> => {
  const file = path.join(src, "errors.ts");
  if (!existsSync(file)) return [];
  const module: Record<string, any> = await import(file);
  const lists = Object.entries(module).filter(
    ([name, v]) => name.endsWith("ServiceErrors") && Array.isArray(v),
  );
  const pkg = path.basename(path.dirname(src)).replace(/-/g, "");
  // An SDK of several services can list errors for each. Its own is the one of its name.
  const list = lists.find(([name]) => name.toLowerCase() === `${pkg}serviceerrors`) ?? lists[0];
  return describeErrors([...((list?.[1] ?? []) as any[]), ...more.map((name) => module[name])]);
};

/** The members an SDK's own code reads from a body that can say what went wrong. */
export const errorWords = (src: string): string[] => {
  const words = new Set<string>();
  for (const file of readdirSync(src, { recursive: true, encoding: "utf8" })) {
    if (!/(^|\/)(protocol|errors?|envelope)\.ts$/.test(file) || /services\//.test(file)) continue;
    const text = readFileSync(path.join(src, file), "utf8").replace(/\/\*[^]*?\*\/|\/\/.*/g, "");
    for (const [, dotted, quoted] of text.matchAll(
      /\.([A-Za-z_]\w{2,30})\b|"([A-Za-z_]\w{2,30})"/g,
    )) {
      const word = dotted ?? quoted;
      if (/message|msg|reason|detail|desc|title|code|error|fault|summary|info|status/i.test(word))
        if (!/^(Http|Unknown|with|is|get|Schema)|Error$|Errors$/.test(word)) words.add(word);
    }
  }
  return [...words].sort();
};

/** What generated Blood needs to know of error classes. */
export const describeErrors = (classes: readonly any[]): BloodServiceError[] => {
  const seen = new Set<string>();
  return classes.flatMap((cls): BloodServiceError[] => {
    const statuses = Object.entries(HTTP_STATUS_MAP).filter(([, c]) => c === cls);
    const marks = cls.prototype;
    const status = cls.ast && getAnn(cls.ast, HTTP_ERROR);
    if (seen.has(cls.name)) return [];
    seen.add(cls.name);
    return [
      {
        name: cls.name,
        ...(typeof status === "number" ? { status } : {}),
        // A class that says which responses are its own comes before what a status usually means.
        matchers:
          getErrorMatchers(cls) ??
          statuses.map(([status]) => ({ status: Number(status), order: 1 })),
        categories: Object.keys(marks[categoriesKey] ?? {}),
        transient: isTransientError(marks),
        throttling: isThrottling(marks),
        fields: declaredFields(cls),
      },
    ];
  });
};

const urlOf = (request: HttpClientRequest.HttpClientRequest): string => {
  const url = HttpClientRequest.toUrl(request);
  return url._tag === "Some" ? url.value.toString() : request.url;
};

const equal = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

const mark = (i: number): string =>
  `zq${String.fromCharCode(97 + Math.floor(i / 26))}${String.fromCharCode(97 + (i % 26))}qz`;

/** Values a variable might take, the likeliest first. Each holds the marker. */
const guesses = (name: string, i: number): string[] => {
  const m = mark(i);
  const url = `https://${m}.example.com`;
  const host = `${m}.example.com`;
  const plain = [
    m,
    `sk_test_${m}`,
    `${m}:${m}x`,
    `v1.${m}.${m}`,
    `${m}-us21`,
    `Bearer ${m}`,
    `123456789:AAH${m}abcdefghijklmnopqrstuvwxyz`,
  ];
  return /URL|ENDPOINT|ORIGIN|BASE|ISSUER/.test(name)
    ? [url, host, ...plain]
    : /HOST|DOMAIN|ADDR|INSTANCE|SERVER/.test(name)
      ? [host, url, ...plain]
      : [...plain, url, host];
};

/** Values of the optional variables that take one form only. */
const OPTIONAL_HINTS: Record<string, readonly string[]> = {
  LINKEDIN_API_VERSION: ["209912"],
};

/** Variables that say where a tool keeps its files, not what a call is made with. */
const IGNORED =
  /^(HOME|PATH|USERPROFILE|XDG_|APPDATA|AWS_(PROFILE|SHARED|CONFIG)|DISTILLED_|NODE_)|_(FILE|PATH|DIR|PROFILE)$/;

export const probeClient = async (
  sdk: BloodSdk,
  servers: ReadonlySet<string>,
  /** Whether to look for services with a client of their own. */
  apart: boolean,
): Promise<BloodClient> => {
  const credentials: Record<string, any> = await import(path.join(sdk.src, "credentials.ts"));
  // The words its credentials know: what a variable that names one of a few can be. They are
  // quoted, or the keys of a table of addresses.
  const source = readFileSync(path.join(sdk.src, "credentials.ts"), "utf8");
  const words = [
    ...new Set([
      ...[...source.matchAll(/"([A-Za-z0-9][\w-]{1,24})"/g)].map((m) => m[1]),
      ...[...source.matchAll(/^\s+([a-z][\w-]{1,24}):\s*["`]/gm)].map((m) => m[1]),
    ]),
  ].filter((w) => !/^[A-Z0-9]+_[A-Z0-9_]+$/.test(w));
  const token = TOKEN_LAYERS[sdk.name];
  const fromEnv =
    layerOf(sdk.name, credentials, (name) =>
      token?.env[name]?.replace("$", mark(Object.keys(token.env).indexOf(name))),
    ) ?? credentials.CredentialsFromEnv;
  if (fromEnv === undefined) throw new Error("no CredentialsFromEnv layer");

  // ---- An operation to call: one with as little in its path as can be ----
  const dirs = [sdk.services, "unstable-services"].filter((d) =>
    existsSync(path.join(sdk.modules, d)),
  );
  let plainest: Probe | undefined;
  const all: Probe[] = [];
  const byModule = new Map<string, Probe[]>();
  const byServer = new Map<string, Probe>();
  for (const dir of dirs) {
    const files = readdirSync(path.join(sdk.modules, dir)).filter(
      (f) => f.endsWith(".ts") && f !== "index.ts",
    );
    for (const [i, file] of files.entries()) {
      if (!apart && i >= 8 && plainest && byServer.size >= servers.size) break;
      const module: Record<string, any> = await import(path.join(sdk.modules, dir, file));
      for (const [name, op] of Object.entries(module)) {
        if (typeof op !== "function" || typeof op.asEffect !== "function") continue;
        let http: any;
        try {
          http = getAnn(op.input?.ast, httpSymbol);
        } catch {
          continue;
        }
        if (!http?.uri || http.host !== undefined || http.uri.includes("?")) continue;
        // Its URL is in its model.
        if (getAnn(op.input.ast, CLOUDFLARE_HOST) !== undefined) continue;
        const input: Record<string, unknown> = {};
        const sentTo = String(http.uri).replace(/\{([^}+]+)\+?\}/g, (_, label: string) => {
          input[label] = "zz";
          input[label.replace(/[-_.]([a-z])/g, (_m, c: string) => c.toUpperCase())] = "zz";
          return "zz";
        });
        // A GET with nothing in its path is the plainest request there is.
        const cost =
          (http.method === "GET" ? 0 : 10_000) + http.uri.split("{").length * 100 + http.uri.length;
        const probe = {
          op,
          uri: sentTo,
          input,
          cost,
          name,
          protocol: op[OPERATION]?.configFn().protocol,
          hosted: http.baseUrl !== undefined,
        };
        if (http.server !== undefined) {
          if (cost < (byServer.get(http.server)?.cost ?? Infinity))
            byServer.set(http.server, probe);
        } else {
          const at = `${dir}/${file}`;
          byModule.set(
            at,
            [...(byModule.get(at) ?? []), probe].sort((a, b) => a.cost - b.cost),
          );
          if (!plainest || cost < plainest.cost) plainest = probe;
          all.push(probe);
        }
      }
    }
  }
  const candidates = [
    ...new Set([
      ...(plainest ? [plainest] : []),
      ...[...byModule.values()]
        .map((p) => p[0])
        .sort((a, b) => a.cost - b.cost)
        .slice(0, 12),
      ...all.sort((a, b) => a.cost - b.cost).slice(0, 60),
      ...byServer.values(),
    ]),
  ];
  let failure: unknown = new Error("the SDK has no HTTP operation to read it from");
  // The plainest operation can belong to a client of its own (Fly's Sprites), or be public.
  let open: BloodClient | undefined;
  let best: BloodClient | undefined;
  let foundWith: Probe | undefined;
  let failures = 0;
  let good = 0;
  // A sign-in that can be left out shows on the operations that take one.
  const signs = (c: BloodClient): number => c.optional.filter((o) => isSecret(o.env)).length;
  for (const main of candidates) {
    try {
      const client = await probeWith(
        sdk.name,
        fromEnv,
        main,
        byServer,
        apart ? byModule : new Map(),
        undefined,
        words,
        errorWords(sdk.src),
      );
      const used = [
        client.seen.base,
        ...client.seen.headers.values(),
        ...client.seen.query.values(),
      ].flat();
      const names = new Set(
        used.flatMap((p) =>
          typeof p === "string"
            ? []
            : "env" in p
              ? [p.env]
              : p.base64.map((b) => (typeof b === "object" && "env" in b ? b.env : "")),
        ),
      );
      if ([...names].some(isSecret) && client.required.every((name) => names.has(name))) {
        // The client most services share. The others are described by how they differ.
        if (best === undefined || client.apart.size < best.apart.size) {
          best = client;
          foundWith = main;
        }
        if (best.apart.size * 2 <= byModule.size || ++good >= 8) break;
      } else if (open === undefined || signs(client) > signs(open)) open = client;
    } catch (e) {
      if (failures++ === 0) failure = e;
      else if (failures > 24) break;
    }
  }
  const found = best ?? open;
  if (found === undefined) throw failure;
  // The other ways in: what the SDK asks for once the ones known are not to be had.
  const ways: Way[] = [];
  const aliases = new Map(found.aliases);
  const banned = new Set(found.required.filter(isSecret));
  const main = found === best ? foundWith : undefined;
  for (let i = 0; main && !token && i < 3; i++) {
    try {
      const way = await wayWith(sdk.name, fromEnv, main, new Map(found.env), banned);
      const secrets = way.required.filter((name) => isSecret(name) && !banned.has(name));
      if (secrets.length === 0) break;
      for (const name of secrets) banned.add(name);
      const shape = (w: Way): string =>
        JSON.stringify([[...w.seen.headers], [...w.seen.query]]).replace(/\{"env":"[^"]*"\}/g, "#");
      // A variable's older name is no other way.
      const same = [found, ...ways].find((w) => shape(w) === shape(way));
      if (same) {
        const newer = same.required.find((name) => isSecret(name));
        if (newer && secrets.length === 1 && !aliases.get(newer)?.includes(secrets[0]))
          aliases.set(newer, [...(aliases.get(newer) ?? []), secrets[0]]);
        continue;
      }
      ways.push(way);
    } catch {
      break;
    }
  }
  return { ...found, ways, aliases };
};

interface Probe {
  readonly op: any;
  /** The path it is sent to: its URI with a value in each label. */
  readonly uri: string;
  readonly name: string;
  readonly protocol: unknown;
  readonly input: Record<string, unknown>;
  readonly cost: number;
  /** Whether the operation names its own base URL. */
  readonly hosted: boolean;
}

/** Another way to sign in, without the variables in `banned`. */
const wayWith = async (
  name: string,
  fromEnv: unknown,
  main: Probe,
  known: ReadonlyMap<string, string>,
  banned: ReadonlySet<string>,
): Promise<Way> => {
  const { env, required, seen } = await probeWith(name, fromEnv, main, new Map(), new Map(), {
    known: new Map([...known].filter(([k]) => !banned.has(k))),
    banned,
  });
  return { env, required, seen };
};

const probeWith = async (
  name: string,
  fromEnv: unknown,
  main: Probe,
  byServer: ReadonlyMap<string, Probe>,
  byModule: ReadonlyMap<string, readonly Probe[]>,
  /** Only to see what is sent with other credentials than those. */
  other?: { readonly known: ReadonlyMap<string, string>; readonly banned: ReadonlySet<string> },
  words: readonly string[] = [],
  /** The members a failure's body can say something in: {@link errorWords}. */
  said: readonly string[] = [],
): Promise<BloodClient> => {
  const { uri } = main;

  interface Sent {
    readonly url: string;
    readonly headers: Record<string, string>;
  }
  /** Call the operation with `env`, answering every request with `reply`. */
  const call = async (
    env: ReadonlyMap<string, string>,
    asked: Set<string>,
    status = 200,
    reply: unknown = {},
    probe: Probe = main,
  ) => {
    const sent: Sent[] = [];
    const provider = ConfigProvider.make((at: ReadonlyArray<string | number>) =>
      Effect.sync(() => {
        const name = String(at[0]);
        asked.add(name);
        const value = env.get(name);
        return value === undefined ? undefined : ({ _tag: "Value", value } as any);
      }),
    );
    const client = HttpClient.make((request) =>
      Effect.sync(() => {
        sent.push({
          url: urlOf(request),
          headers: { ...(request.headers as Record<string, string>) },
        });
        if (sent.length > 8) throw new Error("too many requests");
        return HttpClientResponse.fromWeb(
          request,
          new Response(JSON.stringify(reply), {
            status,
            headers: { "content-type": "application/json" },
          }),
        );
      }),
    );
    const exit: Exit.Exit<any, any> = await Effect.runPromiseExit(
      (probe.op(probe.input) as Effect.Effect<any, any, any>).pipe(
        Effect.provide(fromEnv as Layer.Layer<any, any, any>),
        Effect.provideService(HttpClient.HttpClient, client),
        Effect.provideService(ConfigProvider.ConfigProvider, provider),
        Effect.timeout("10 seconds"),
      ) as Effect.Effect<any, any>,
    );
    const error = Exit.isFailure(exit) ? Cause.squash(exit.cause) : undefined;
    return { sent, error: error as any, value: Exit.isSuccess(exit) ? exit.value : undefined };
  };

  // ---- What has to be set ----
  const env = new Map<string, string>();
  const tries = new Map<string, number>();
  const asked = new Set<string>();
  const index = new Map<string, number>();
  const guess = (name: string): boolean => {
    if (!index.has(name)) index.set(name, index.size);
    const n = tries.get(name) ?? 0;
    const options = guesses(name, index.get(name)!);
    if (n >= options.length) return false;
    tries.set(name, n + 1);
    env.set(name, options[n]);
    return true;
  };
  const operationSent = (sent: readonly Sent[], at = uri): Sent | undefined =>
    sent.findLast((s) => decodeURI(s.url.split("?")[0]).endsWith(at));
  const hints = Object.entries(other ? {} : (TOKEN_LAYERS[name]?.env ?? HINTS[name] ?? {}));
  for (const [name, value] of other?.known ?? []) {
    index.set(name, index.size);
    tries.set(name, 99);
    env.set(name, value);
  }
  for (const [name, value] of hints) {
    index.set(name, index.size);
    tries.set(name, 99);
    env.set(name, value.replace("$", mark(index.get(name)!)));
  }
  let first = await call(env, asked);
  if (hints.length && operationSent(first.sent) === undefined) {
    throw new Error(
      `the credentials can't be probed: ${String(first.error?.message ?? first.error).slice(0, 160)}`,
    );
  }
  for (let round = 0; operationSent(first.sent) === undefined; round++) {
    const words: string[] =
      String(first.error?.message ?? first.error).match(/[A-Z][A-Z0-9]*_[A-Z0-9_]+/g) ?? [];
    const named = [first.error?.key, ...words].filter((w): w is string => typeof w === "string");
    // An error that names no variable: the next one the credentials looked for.
    const unset = [...asked].filter(
      (a) =>
        /^[A-Z][A-Z0-9_]*$/.test(a) && !env.has(a) && !IGNORED.test(a) && !other?.banned.has(a),
    );
    const next =
      named.find((w) => !env.has(w) && asked.has(w) && !other?.banned.has(w)) ??
      unset[0] ??
      named.find((w) => env.has(w)) ??
      [...env.keys()].at(-1);
    if (round > 40 || next === undefined || (!guess(next) && round > 30)) {
      throw new Error(
        `the credentials can't be probed: ${String(first.error?.message ?? first.error).slice(0, 160)}`,
      );
    }
    first = await call(env, asked);
  }
  if (first.sent.length > 1) throw new Error("the credentials exchange a token at run time");

  // ---- Reading the markers back ----
  const templateOf = (text: string, values: ReadonlyMap<string, string>): Template => {
    const parts: Part[] = [];
    let rest = text;
    outer: while (rest) {
      let at = rest.length;
      let hit: { env: string; value: string } | undefined;
      for (const [name, value] of values) {
        for (const form of [value, value.replace(/^https?:\/\//, "")]) {
          const found = rest.indexOf(form);
          if (found !== -1 && found < at) {
            at = found;
            hit = { env: name, value: form };
          }
        }
      }
      if (hit) {
        if (hit.value !== values.get(hit.env))
          throw new Error(`${hit.env} is used without its scheme`);
        if (at > 0) parts.push(rest.slice(0, at));
        parts.push({ env: hit.env });
        rest = rest.slice(at + hit.value.length);
        continue;
      }
      for (const m of rest.matchAll(/[A-Za-z0-9+/]{8,}={0,2}/g)) {
        const plain = Buffer.from(m[0], "base64").toString("latin1");
        const inner = /^[\x20-\x7e]+$/.test(plain) ? templateOf(plain, values) : [];
        if (inner.some((p) => typeof p !== "string")) {
          if (m.index > 0) parts.push(rest.slice(0, m.index));
          parts.push({ base64: inner });
          rest = rest.slice(m.index + m[0].length);
          continue outer;
        }
      }
      if (/zq[a-z]{2}qz/.test(rest))
        throw new Error("a credential is transformed before it is sent");
      parts.push(rest);
      break;
    }
    return parts;
  };
  const SKIP = new Set([
    "content-type",
    "content-length",
    "traceparent",
    "b3",
    "idempotency-key",
    "x-request-id",
    "x-idempotency-key",
    "s2-request-token",
    "x-restli-method",
  ]);
  const seenOf = (sent: Sent, values: ReadonlyMap<string, string>, probe = main): Seen => ({
    bare: !Object.keys(sent.headers).some((h) => h.toLowerCase() === "accept"),
    base: templateOf(decodeURI(sent.url.split("?")[0]).slice(0, -probe.uri.length), values),
    query: new Map(
      [...new URL(sent.url).searchParams]
        .map(([name, value]) => [name, templateOf(value, values)] as const)
        .filter(([, t]) => t.some((p) => typeof p !== "string")),
    ),
    headers: new Map(
      Object.entries(sent.headers)
        .filter(
          ([name, value]) =>
            // The runtime names the usual types itself.
            !(name.toLowerCase() === "accept" && /^(application\/json|\*\/\*)$/.test(value)) &&
            // Nor the tokens of the one operation that was called.
            !SKIP.has(name.toLowerCase()),
        )
        .map(([name, value]) => [name, templateOf(value, values)] as const),
    ),
  });
  const required = [...env.keys()];
  const seen = seenOf(operationSent(first.sent)!, env);

  // A signature or a timestamp changes between two calls; a template does not.
  const again = operationSent((await call(env, asked)).sent)!;
  if (JSON.stringify([...seenOf(again, env).headers]) !== JSON.stringify([...seen.headers])) {
    throw new Error("requests are signed");
  }

  const nothing = {
    publicHeaders: [],
    foreignOperations: new Map(),
    unread: [],
    apart: new Map(),
    foreign: new Map(),
    anonymous: new Set<string>(),
    optional: [],
    aliases: new Map(),
    addresses: new Map(),
    messageAt: [],
    codeAt: [],
    resultAt: "",
    failsWhen: undefined,
    servers: new Map(),
    ways: [],
  };
  if (other) return { ...nothing, env, required, seen };

  // ---- What an optional variable changes ----
  const shapeOf = (s: Seen): string =>
    JSON.stringify([s.base, [...s.headers], [...s.query]]).replace(/\{"env":"[^"]*"\}/g, "#");
  const aliases = new Map<string, string[]>();
  const alias = (of: string, name: string): void => {
    aliases.set(of, [...(aliases.get(of) ?? []), name]);
  };
  /** The optional variables the credentials look for with `given` set. */
  const openTo = (given: ReadonlyMap<string, string>): string[] =>
    [...asked].filter((a) => !given.has(a) && /^[A-Z][A-Z0-9_]*$/.test(a) && !IGNORED.test(a));
  /** What `probe` is sent with when `given` is set, or nothing when it is not sent. */
  const sentWith = async (
    given: ReadonlyMap<string, string>,
    probe: Probe,
    values = given,
  ): Promise<Seen | undefined> => {
    const got = await call(given, asked, 200, {}, probe);
    const sent = operationSent(got.sent, probe.uri);
    return sent === undefined || got.sent.length > 1 ? undefined : seenOf(sent, values, probe);
  };
  const differs = (a: Seen, b: Seen): boolean =>
    JSON.stringify([a.base, [...a.headers], [...a.query]]) !==
    JSON.stringify([b.base, [...b.headers], [...b.query]]);
  const tweaksOf = async (
    probe: Probe,
    given: ReadonlyMap<string, string>,
    plain: Seen,
    nested = false,
  ): Promise<Tweak[]> => {
    const out: Tweak[] = [];
    // A variable can be looked for only once another is set, so this goes on while names turn up.
    const done = new Set<string>();
    for (let name; (name = openTo(given).find((n) => !done.has(n))); done.add(name)) {
      if ([...aliases.values()].some((a) => a.includes(name))) continue;
      if (!index.has(name)) index.set(name, index.size);
      let hit = false;
      for (const value of [...(OPTIONAL_HINTS[name] ?? []), ...guesses(name, index.get(name)!)]) {
        const changed = await sentWith(new Map([...given, [name, value]]), probe);
        if (changed === undefined) continue;
        if (differs(changed, plain)) {
          const uses = JSON.stringify([changed.base, [...changed.headers], [...changed.query]]);
          // A value that was refused can still change what is sent.
          if (!uses.includes(`{"env":"${name}"}`)) break;
          hit = true;
          const older = out.find(
            (o) => o.value === undefined && shapeOf(o.seen) === shapeOf(changed),
          );
          if (older) {
            alias(older.env, name);
            break;
          }
          out.push({ env: name, tried: value, seen: changed });
        }
        break;
      }
      if (hit) continue;
      // One of a few words. The rest change nothing, or are refused.
      const known = new Set([JSON.stringify([plain.base, [...plain.headers]])]);
      for (const value of words) {
        const changed = await sentWith(new Map([...given, [name, value]]), probe, given);
        if (changed === undefined) continue;
        const key = JSON.stringify([changed.base, [...changed.headers]]);
        if (known.has(key)) continue;
        known.add(key);
        out.push({ env: name, value, seen: changed });
      }
    }
    if (nested) return out;
    for (const [i, o] of out.entries()) {
      if (o.value !== undefined) continue;
      const set = new Map([
        ...given,
        [o.env, (OPTIONAL_HINTS[o.env] ?? guesses(o.env, index.get(o.env)!))[0]] as const,
      ]);
      const alone = await sentWith(set, probe);
      if (alone === undefined || differs(alone, o.seen)) continue;
      const inner = (await tweaksOf(probe, set, alone, true)).filter(
        (t) =>
          !out.some((x) => x.env === t.env) ||
          // Two that are both in the address: a host, and the version below it.
          !equal(t.seen.base, o.seen.base),
      );
      if (inner.length) out[i] = { ...o, inner };
    }
    return out;
  };
  const optional = await tweaksOf(main, env, seen);
  // A name that does for a required one.
  for (const name of openTo(env)) {
    if (optional.some((o) => o.env === name || o.inner?.some((t) => t.env === name))) continue;
    for (const of of required) {
      if (isSecret(of) !== isSecret(name)) continue;
      const without = new Map([...env].filter(([k]) => k !== of));
      const changed = await sentWith(new Map([...without, [name, env.get(of)!]]), main);
      if (changed === undefined || shapeOf(changed) !== shapeOf(seen)) continue;
      alias(of, name);
      break;
    }
  }

  // ---- Addresses without a scheme ----
  const addresses = new Map<string, string>();
  for (const { name, base, given } of [
    ...required.map((name) => ({ name, base: seen.base, given: env })),
    ...optional
      .filter((o) => o.value === undefined)
      .map((o) => ({ name: o.env, base: o.seen.base, given: env })),
  ]) {
    const [first] = base;
    if (typeof first === "string" || first === undefined || !("env" in first) || first.env !== name)
      continue;
    const at = async (value: string): Promise<string | undefined> =>
      operationSent((await call(new Map([...given, [name, value]]), new Set())).sent)?.url;
    if (!(await at("zqhost.example.com"))?.startsWith("https://zqhost.example.com")) continue;
    addresses.set(
      name,
      /^https:\/\/zqhost(\.[a-z0-9.-]+)/.exec((await at("zqhost")) ?? "")?.[1] ?? "",
    );
  }

  // ---- How failures are worded ----
  const at = (pointer: string, value: unknown): unknown =>
    pointer
      .slice(1)
      .split("/")
      .reduceRight<unknown>(
        (inner, key) => (/^\d+$/.test(key) ? [inner] : { [key]: inner }),
        value,
      );
  const found = async (
    pointers: readonly string[],
    read: (e: any) => unknown,
    probe = main,
  ): Promise<string[]> => {
    const out: string[] = [];
    for (const p of pointers) {
      const { error } = await call(env, new Set(), 418, at(p, "zqmessageqz"), probe);
      if (read(error) === "zqmessageqz") out.push(p);
    }
    // A body can have two of them. The one that is read then comes first.
    const both = (a: any, b: any): any =>
      typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)
        ? Array.isArray(a)
          ? [both(a[0], b[0])]
          : Object.fromEntries(
              [...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [
                k,
                k in a && k in b ? both(a[k], b[k]) : (a[k] ?? b[k]),
              ]),
            )
        : b;
    const sorted: string[] = [];
    for (const p of out) {
      let place = sorted.length;
      for (const [i, before] of sorted.entries()) {
        const body = both(at(p, "zqlaterqz"), at(before, "zqmessageqz"));
        const { error } = await call(env, new Set(), 418, body, probe);
        if (read(error) === "zqlaterqz") {
          place = i;
          break;
        }
      }
      sorted.splice(place, 0, p);
    }
    return sorted;
  };
  const messages = (
    "/error/message /errors/0/message /message /error/detail /errors/0/detail /detail /error_description " +
    "/error/error_description /error/description /description /error/msg /msg /errorMessage /error_message " +
    "/Message /title /errors/0/title /errors/0/description /reason /errors/0/error /errors/0/msg " +
    "/meta/message /status/message /fault/message /error/info /details /errors/0 /error /err /statusMessage"
  ).split(" ");
  messages.push(
    ...said.flatMap((w) =>
      [`/${w}`, `/error/${w}`, `/errors/0/${w}`, `/${w}/0`].filter((p) => !messages.includes(p)),
    ),
  );
  const messageAt = await found(messages, (e) => e?.message);
  const codes = (
    "/error/code /errors/0/code /code /error/type /name /error_code /errorCode /errcode /type " +
    "/errors/0/name /error/errorCode /error/name /errors/0/errorCode /key /error/status /status /error"
  ).split(" ");
  codes.push(
    ...said.flatMap((w) =>
      [`/${w}`, `/error/${w}`, `/errors/0/${w}`].filter((p) => !codes.includes(p)),
    ),
  );
  const codeAt = await found(codes, (e) => e?.code);
  // An API whose codes are numbers says nothing to a string.
  for (const p of [
    "/errors/0/code",
    "/error/code",
    "/code",
    "/error_code",
    "/errcode",
    "/errorCode",
    "/error/errorCode",
    "/status",
  ]) {
    if (codeAt.includes(p)) continue;
    const { error } = await call(env, new Set(), 418, at(p, 9_876_543));
    if (String(error?.code) === "9876543") codeAt.push(p);
  }

  // ---- Envelopes ----
  let resultAt = "";
  for (const p of ["/result", "/data", "/Response", "/response", "/payload"]) {
    const { value } = await call(env, new Set(), 200, {
      success: true,
      ok: true,
      ...(at(p, { zqkey: 1 }) as object),
    });
    if (value && typeof value === "object" && (value as any).zqkey === 1) resultAt = p;
  }
  let failsWhen: string | undefined;
  for (const [body, rule] of [
    [{ success: false, ok: true }, '.Is { at: "/success", is: "false" }'],
    [{ ok: false }, '.Is { at: "/ok", is: "false" }'],
    [{ errors: [{ message: "zq" }] }, '.Present("/errors")'],
  ] as const) {
    const got = await call(env, new Set(), 200, body);
    const parse = String(got.error?._tag).endsWith("ParseError");
    if (got.error !== undefined && !parse && got.sent.length === 1) {
      failsWhen = rule;
      break;
    }
  }
  // ---- The other hosts ----
  const others = new Map<string, Place>();
  for (const [name, probe] of byServer) {
    const usual = await sentWith(env, probe);
    if (usual === undefined) continue;
    const tweaks = (await tweaksOf(probe, env, usual)).filter(
      (t) => !equal(t.seen.base, usual.base),
    );
    others.set(name, { base: usual.base, tweaks });
  }
  // ---- Services with a client of their own ----
  const foreign = new Map<string, string>();
  const anonymous = new Set<string>();
  const apart = new Map<string, Seen & { readonly tweaks?: readonly Tweak[] }>();
  const unread: string[] = [];
  // What every request says of the client goes with a public one too.
  const publicHeaders = new Set([...seen.headers.keys()].filter((h) => /^accept$/i.test(h)));
  /** Where each protocol's errors keep their message. */
  const messagesOf = new Map<unknown, readonly string[]>([[main.protocol, messageAt]]);
  const foreignOperations = new Map<string, string>();
  for (const [name, probes] of byModule) {
    // Operations of another protocol can go to another host, with other credentials.
    const counts = new Map<unknown, number>();
    for (const p of probes) counts.set(p.protocol, (counts.get(p.protocol) ?? 0) + 1);
    // The package's own protocol is the usual one wherever it is used.
    const usual = counts.has(main.protocol)
      ? main.protocol
      : [...counts].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    const [probe, ...more] = probes.filter((p) => p.protocol === usual);
    const usually = operationSent((await call(env, new Set(), 200, {}, probe)).sent, probe.uri);
    for (const protocol of counts.keys()) {
      if (protocol === usual || usually === undefined) continue;
      const those = probes.filter((p) => p.protocol === protocol);
      const sent = operationSent(
        (await call(env, new Set(), 200, {}, those[0])).sent,
        those[0].uri,
      );
      const its = sent && seenOf(sent, env, those[0]);
      const main = seenOf(usually, env, probe);
      // A public operation goes to the same place without credentials.
      if (
        its &&
        equal(its.base, main.base) &&
        [...its.headers].every(([k, v]) => equal(main.headers.get(k), v))
      ) {
        for (const name of its.headers.keys()) publicHeaders.add(name);
        continue;
      }
      for (const p of those)
        foreignOperations.set(
          `${name} ${operationKey(p.name)}`,
          "it is sent to a host, or with credentials, that differ from the service's other operations",
        );
    }
    const got = await call(env, new Set(), 200, {}, probe);
    const sent = operationSent(got.sent, probe.uri);
    if (sent === undefined) {
      const why = String(got.error?.message ?? got.error);
      const service = /Service not found: ([\w-]+)/.exec(why)?.[1];
      if (service) foreign.set(name, `it is called with ${service}, not the package's credentials`);
      else if (got.sent.length === 0 && !/label|required|expected|missing key/i.test(why))
        foreign.set(name, `it has a client of its own: ${oneLine(why)?.slice(0, 120)}`);
      else unread.push(`${name}: ${oneLine(why)?.slice(0, 160)}`);
      continue;
    }
    if (got.sent.length > 1) continue;
    const others = await Promise.all(
      more.slice(0, 5).map(async (p) => {
        const s = operationSent((await call(env, new Set(), 200, {}, p)).sent, p.uri);
        return s === undefined ? [] : [{ probe: p, seen: seenOf(s, env, p) }];
      }),
    );
    const all = [{ probe, seen: seenOf(sent, env, probe) }, ...others.flat()];
    // A public operation leaves headers out, so the one with most says what the service sends.
    const { probe: from, seen: own } = all.reduce((a, b) =>
      b.seen.headers.size > a.seen.headers.size ? b : a,
    );
    const base = from.hosted ? seen.base : own.base;
    if (!messagesOf.has(from.protocol))
      messagesOf.set(from.protocol, await found(messages, (e) => e?.message, from));
    const says = messagesOf.get(from.protocol)!;
    const words = says.length && !equal(says, messageAt) ? { messageAt: says } : {};
    if (
      !("messageAt" in words) &&
      own.headers.size === 0 &&
      seen.headers.size > 0 &&
      equal(base, seen.base)
    ) {
      // One operation without credentials can be public. Several are a service without them.
      anonymous.add(name);
      continue;
    }
    const plain =
      equal([...own.query], [...seen.query]) &&
      own.headers.size === seen.headers.size &&
      [...own.headers].every(([k, v]) => equal(seen.headers.get(k), v));
    if (equal(base, seen.base) && plain && !("messageAt" in words)) continue;
    const agree = all.every(
      (o) =>
        (o.probe.hosted || from.hosted || equal(o.seen.base, own.base)) &&
        [...o.seen.headers].every(([k, v]) => equal(own.headers.get(k), v)),
    );
    if (agree)
      apart.set(name, {
        tweaks: await tweaksOf(from, env, own),
        base,
        headers: own.headers,
        query: own.query,
        bare: own.bare,
        ...words,
      });
    else foreign.set(name, "its operations differ in the host or the headers they are sent with");
  }
  return {
    publicHeaders: [...publicHeaders],
    foreignOperations,
    unread,
    apart,
    foreign,
    anonymous,
    env,
    required,
    aliases,
    addresses,
    optional,
    seen,
    messageAt,
    codeAt,
    resultAt,
    failsWhen,
    servers: others,
    ways: [],
  };
};

// ---- Emission ---------------------------------------------------------------

/** Config field names: the variables without the prefix they share with the package. */
const fieldNames = (names: readonly string[], pkg: string): Map<string, string> => {
  const prefix = `${pkg.replace(/[^a-z0-9]+/gi, "_").toUpperCase()}_`;
  const used = new Set<string>();
  return new Map(
    names.map((name) => {
      const short = name.startsWith(prefix)
        ? name.slice(prefix.length)
        : name.replace(/^[A-Z0-9]+_(?=[A-Z])/, "");
      let out = ident(short);
      if (used.has(out)) out = ident(name);
      used.add(out);
      return [name, out];
    }),
  );
};

const isSecret = (env: string): boolean =>
  /KEY|TOKEN|SECRET|PASS|AUTH(?!0)|CREDENTIAL|COOKIE|DSN/.test(env) &&
  !/^AUTH0_DOMAIN$|_(TYPE|SCHEME|URL|HOST|FILE)$/.test(env);

/** A template as a Blood string, its variables read from `config`. */
const exprOf = (
  names: ReadonlyMap<string, string>,
  t: Template,
  /** Names bound by a test around it, by variable. */
  bound: Readonly<Record<string, string>> = {},
  addresses: ReadonlyMap<string, string> = new Map(),
): string => {
  const value = (env: string): string => {
    const base = bound[env] ?? `config.${names.get(env)}`;
    const whole = isSecret(env) ? `${base}.expose()` : base;
    const word = addresses.get(env);
    return word === undefined ? whole : `distilled.address(${whole}, ${str(word)})`;
  };
  const inner = (parts: Template): string =>
    parts
      .map((p) =>
        typeof p === "string"
          ? str(p).slice(1, -1)
          : "env" in p
            ? `\${${value(p.env)}}`
            : `\${std.enc.base64_str(${`"${inner(p.base64)}"`}, .Standard)}`,
      )
      .join("");
  return `"${inner(t)}"`;
};

/** The settings that are sent, among what the optional variables change. */
const withSettings = (client: BloodClient): BloodClient => ({
  ...client,
  optional: [
    ...client.optional,
    ...(client.settings ?? [])
      .filter((s) => s.header !== undefined || s.base === true)
      .map((s): Tweak => ({
        env: s.env,
        seen: {
          ...client.seen,
          ...(s.base ? { base: [{ env: s.env }] } : {}),
          ...(s.header
            ? { headers: new Map([...client.seen.headers, [s.header, [{ env: s.env }]]]) }
            : {}),
        },
      })),
  ],
});

/** Environments that each set one more variable than a call needs, or an older name of one. */
export const settingsOf = (client: BloodClient): Record<string, string>[] => {
  const known = Object.fromEntries(client.env);
  const out: Record<string, string>[] = [];
  const walk = (tweaks: readonly Tweak[], around: Record<string, string>): void => {
    for (const t of tweaks) {
      const value = t.value ?? t.tried ?? "zz";
      const set = { ...around, [t.env]: value };
      out.push(set);
      if (client.addresses.has(t.env)) out.push({ ...around, [t.env]: "bare.example.com" });
      for (const older of client.aliases.get(t.env) ?? []) out.push({ ...around, [older]: value });
      walk(t.inner ?? [], set);
    }
  };
  for (const tweaks of [
    client.optional,
    ...[...client.servers.values()].map((s) => s.tweaks),
    ...[...client.apart.values()].map((s) => s.tweaks ?? []),
  ])
    walk(tweaks, known);
  for (const s of client.settings ?? []) {
    const value = s.base
      ? "https://other.example.com"
      : /NAMESPACE/.test(s.env)
        ? "/companies/acme"
        : "nl-ams";
    out.push({ ...known, [s.env]: value });
  }
  for (const name of client.required) {
    const { [name]: value, ...rest } = known;
    for (const older of client.aliases.get(name) ?? []) out.push({ ...rest, [older]: value });
    if (client.addresses.has(name)) out.push({ ...known, [name]: "bare.example.com" });
  }
  // All at once, too: some have the last word over others.
  if (client.optional.length > 1)
    out.push(
      Object.assign({}, known, ...client.optional.map((t) => ({ [t.env]: t.value ?? t.tried }))),
    );
  return [...new Map(out.map((e) => [JSON.stringify(e), e])).values()];
};

/** Every variable that can be left out, whatever it changes. */
const optionalNames = (client: BloodClient): string[] => {
  const all = (tweaks: readonly Tweak[]): string[] =>
    tweaks.flatMap((t) => [t.env, ...all(t.inner ?? [])]);
  return [
    ...new Set([
      ...all(client.optional),
      ...[...client.servers.values()].flatMap((s) => all(s.tweaks)),
      ...[...client.apart.values()].flatMap((s) => all(s.tweaks ?? [])),
      ...(client.settings ?? []).map((s) => s.env),
    ]),
  ].filter((name) => !client.required.includes(name));
};

/** The test a tweak applies by. Its value is `v` inside, and an inner one's is `w`. */
const whenOf = (names: ReadonlyMap<string, string>, t: Tweak, as = "v"): string =>
  t.value === undefined
    ? `if config.${names.get(t.env)} is .Some(${as})`
    : `if config.${names.get(t.env)} == .Some(${str(t.value)})`;

/** The statements that change `to` from what is sent as `from` to what is sent with `tweaks`. */
const tweakLines = (
  names: ReadonlyMap<string, string>,
  tweaks: readonly Tweak[],
  from: Seen,
  indent: string,
  bound: Readonly<Record<string, string>> = {},
  addresses: ReadonlyMap<string, string> = new Map(),
): string[] =>
  // An address that is given whole has the last word.
  [...tweaks]
    .sort((a, b) => Number(a.value === undefined) - Number(b.value === undefined))
    .flatMap((t) => {
      const as = Object.keys(bound).length ? "w" : "v";
      const own = t.value === undefined ? { ...bound, [t.env]: as } : bound;
      const text = (x: Template): string => exprOf(names, x, own, addresses);
      const inside = [
        ...(equal(t.seen.base, from.base) ? [] : [`to.base_url = ${text(t.seen.base)}`]),
        ...[...t.seen.headers]
          .filter(([name, x]) => !equal(x, from.headers.get(name)))
          .map(([name, x]) => `distilled.set_header(mut to, ${str(name)}, ${text(x)})`),
        ...[...from.headers.keys()]
          .filter((name) => !t.seen.headers.has(name))
          .map((name) => `distilled.remove_header(mut to, ${str(name)})`),
        ...tweakLines(names, t.inner ?? [], t.seen, "", own, addresses),
      ];
      return inside.length
        ? [
            `${indent}${whenOf(names, t, as)} {`,
            ...inside.map((l) => `${indent}    ${l}`),
            `${indent}}`,
          ]
        : [];
    });

/** The variables of every sign-in, and of what else the client reads. */
const namesOf = (client: BloodClient, pkg: string): Map<string, string> =>
  fieldNames(
    [
      ...new Set([
        ...client.required,
        ...optionalNames(client),
        ...client.ways.flatMap((w) => w.required),
        ...(client.login?.grants ?? []).flatMap((g) => g.vars.map((v) => v.replace(/\?$/, ""))),
      ]),
    ],
    pkg,
  );

/** The endpoint of a service with a host or headers of its own. */
/**
 * `text` with a second form of each function it names, for calls that take no credentials: it signs
 * nothing in, and so can't fail.
 */
const withUnsigned = (text: string, names: readonly string[]): string =>
  names.reduce((all, name) => {
    const block = new RegExp(`pub fn ${name}\\([^]*?\\n\\}\\n`).exec(all)?.[0];
    if (block === undefined) return all;
    const twin = block
      .replace(`pub fn ${name}(`, `pub fn ${name}_unsigned(`)
      .replace(" fails { distilled.CredentialsError }", "")
      .replace(/\b(endpoint(?:_at)?)\(([^()]*)\)\?/g, "$1_unsigned($2)")
      .replaceAll("Credentials.resolve()?", "Credentials.unsigned()");
    return `${all}\n/// [[${name}]], for a call that takes no credentials: nothing is signed in for it.\n${twin}`;
  }, text);

export const emitServiceEndpoint = (
  pkg: string,
  root: string,
  namespace: string,
  client: BloodClient,
  own: Seen & { readonly tweaks?: readonly Tweak[] },
  module: string,
): string => {
  const names = namesOf(client, pkg);
  const home = client.homes?.[module];
  const headers = [
    ...[...own.headers]
      .filter(([name, t]) => !equal(client.seen.headers.get(name), t))
      .map(([name, t]) => `    distilled.set_header(mut to, ${str(name)}, ${exprOf(names, t)})`),
    ...[...client.seen.headers.keys()]
      .filter((name) => !own.headers.has(name))
      .map((name) => `    distilled.remove_header(mut to, ${str(name)})`),
  ];
  const base = home
    ? [`    to.base_url = distilled.address(config.${home.field} ?? ${str(home.usual)}, "")`]
    : equal(own.base, client.seen.base)
      ? []
      : [`    to.base_url = ${exprOf(names, own.base, {}, client.addresses)}`];
  if (!equal([...own.query], [...client.seen.query])) {
    const pairs = [...own.query].map(
      ([name, t]) => `(${str(name)}, distilled.Secret.new(${exprOf(names, t)}))`,
    );
    headers.push(`    to.query = [${pairs.join(", ")}]`);
  }
  const changed = tweakLines(names, own.tweaks ?? [], own, "    ", {}, client.addresses);
  if (own.messageAt) headers.push(`    to.message_at = [${own.messageAt.map(str).join(", ")}]`);
  const [q, fails] =
    client.login || client.fallible ? ["?", " fails { distilled.CredentialsError }"] : ["", ""];
  const body = (from: string, lines: readonly string[]): string[] => [
    ...(lines.some((l) => l.includes("config."))
      ? [`    let config = ${root}.Credentials.resolve()${q}`]
      : []),
    `    let to = ${from}`,
    ...lines,
    "    to",
    "}",
  ];
  const text = `// AUTO-GENERATED by pnpm generate:blood. Do not edit.
namespace ${namespace}

/// Where this service's requests go: it has a host or headers of its own.
pub fn endpoint() -> distilled.Endpoint needs { ${root}.Credentials }${fails} {
${body(`${root}.endpoint()${q}`, [...base, ...headers, ...changed]).join("\n")}

/// [[endpoint]], for operations served from \`place\`.
pub fn endpoint_at(place: str) -> distilled.Endpoint needs { ${root}.Credentials }${fails} {
${body(`${root}.endpoint_at(place)${q}`, headers).join("\n")}
`;
  return client.login && (client.ownToken || client.publicCalls)
    ? withUnsigned(text, ["endpoint", "endpoint_at"])
    : text;
};

/** A variant of `Auth`: what one way to sign in needs. */
interface Variant {
  readonly name: string;
  readonly doc: string;
  readonly vars: ReadonlyArray<{ readonly env: string; readonly optional: boolean }>;
  readonly seen?: Seen;
  readonly grant?: Grant;
}

const pascalOf = (name: string): string =>
  name
    .replace(/^r#/, "")
    .split("_")
    .map((w) => w.slice(0, 1).toUpperCase() + w.slice(1))
    .join("");

export const emitClient = (pkg: string, namespace: string, probed: BloodClient): string => {
  const client = withSettings(probed);
  const names = namesOf(client, pkg);
  const { login } = client;
  const several = client.ways.length > 0 || login !== undefined;
  /** Whether a call can do without the token a sign-in trades for. */
  const unsigned = login !== undefined && (client.ownToken || client.publicCalls);
  const all = [{ required: client.required, seen: client.seen }, ...client.ways];
  const inAll = (env: string): boolean => all.every((w) => w.required.includes(env));
  /** What every sign-in needs, such as the API's address. */
  const shared = several
    ? client.required.filter((e) => (client.ways.length ? inAll(e) : e !== login?.token))
    : client.required;
  const listed = (envs: readonly string[]): string => envs.map((e) => `\`${e}\``).join(" and ");
  const variants: Variant[] = several
    ? [
        ...all.map((w): Variant => {
          const own = w.required.filter((e) => !shared.includes(e));
          const told = own.filter(isSecret).at(-1) ?? own.at(-1)!;
          return {
            name: pascalOf(names.get(told)!),
            doc: listed(own),
            vars: own.map((env) => ({ env, optional: false })),
            seen: w.seen,
          };
        }),
        ...(login?.grants ?? []).map((g): Variant => {
          const vars = g.vars.map((v) => ({
            env: v.replace(/\?$/, ""),
            optional: v.endsWith("?"),
          }));
          const needed = vars.filter((v) => !v.optional).map((v) => v.env);
          return { name: g.name, doc: `${g.doc} ${listed(needed)}`, vars, grant: g };
        }),
      ]
    : [];
  const typeOf = (env: string): string => (isSecret(env) ? "distilled.Secret" : "str");
  const plain = (env: string): string => names.get(env)!;
  /** A template read where the variables of `own` are bound by a match. */
  const exprIn = (t: Template, own: ReadonlySet<string>): string => {
    const bound = new Map([...names].map(([e, n]) => [e, own.has(e) ? `\u0000${n}` : n]));
    return exprOf(bound, t).replaceAll("config.\u0000", "");
  };
  const pattern = (v: Variant): string =>
    v.vars.length === 1 && !v.vars[0].optional
      ? `.${v.name}(${plain(v.vars[0].env)})`
      : v.vars.length === 0
        ? `.${v.name}`
        : `.${v.name} { ${v.vars.map((x) => plain(x.env)).join(", ")} }`;

  const expr = (t: Template, optional?: string): string =>
    exprOf(names, t, optional ? { [optional]: "v" } : {}, client.addresses);
  // An address that is given whole comes before one that a word stands for.
  const bases = client.optional
    .filter(({ seen }) => !equal(seen.base, client.seen.base))
    .sort((a, b) => Number(a.value !== undefined) - Number(b.value !== undefined));
  // `Config.base` has said what they change of the address.
  const optionals = tweakLines(
    names,
    client.optional.map((t) => ({
      ...t,
      seen: { ...t.seen, base: client.seen.base },
      inner: t.inner?.map((i) => ({ ...i, seen: { ...i.seen, base: client.seen.base } })),
    })),
    client.seen,
    "    ",
  );
  const list = (pointers: readonly string[]): string => `[${pointers.map(str).join(", ")}]`;
  // The headers of every sign-in are the endpoint's, and those of one are set for it.
  const own = (t: Template | undefined): boolean =>
    t?.some((p) =>
      typeof p === "string"
        ? false
        : "env" in p
          ? !shared.includes(p.env) && !optionalNames(client).includes(p.env)
          : own(p.base64),
    ) ?? false;
  const common = [...client.seen.headers].filter(
    ([name, t]) => !several || (!own(t) && all.every((w) => equal(w.seen.headers.get(name), t))),
  );
  const headers = common.map(([name, t]) => `(${str(name)}, ${expr(t)})`);
  const arms = variants.map((v) => {
    const mine = new Set(v.vars.map((x) => x.env));
    const lines = [...(v.seen?.headers ?? [])]
      .filter(([name]) => !common.some(([c]) => c === name))
      .map(([name, t]) => `distilled.set_header(mut to, ${str(name)}, ${exprIn(t, mine)})`);
    if (v.seen?.query.size)
      lines.push(
        `to.query = [${[...v.seen.query].map(([name, t]) => `(${str(name)}, distilled.Secret.new(${exprIn(t, mine)}))`).join(", ")}]`,
      );
    return v.seen
      ? `        ${pattern(v)} => { ${lines.join("; ")} }`
      : `        .${v.name}${v.vars.length ? " { .. }" : ""} => {}`;
  });
  const spelled = (fn: string, e: string): string => {
    const older = client.aliases.get(e) ?? [];
    return older.length
      ? `distilled.${fn}_of([${[e, ...older].map(str).join(", ")}])`
      : `distilled.${fn}(${str(e)})`;
  };
  const read = (e: string, required: boolean): string => {
    const made = login?.derive?.[e];
    if (required && login?.grants.some((g) => g.also?.[e])) return `distilled.env(${str(e)}) ?? ""`;
    if (required && made)
      return `distilled.env(${str(e)}) ?? ${str(made[1]).replace(`{${made[0]}}`, `\${distilled.require_env(${str(made[0])})?}`)}`;
    return isSecret(e)
      ? required
        ? `${spelled("require_secret", e)}?`
        : spelled("secret_env", e)
      : required
        ? `${spelled("require_env", e)}?`
        : spelled("env", e);
  };
  const extras = optionalNames(client);
  const envs = [
    ...shared.map((e) => [e, true] as const),
    ...extras.map((e) => [e, false] as const),
  ];
  /** A variable, its older names, and the words it can be. */
  const told = (e: string): string => {
    const all = (tweaks: readonly Tweak[]): Tweak[] =>
      tweaks.flatMap((t) => [t, ...all(t.inner ?? [])]);
    const values = [
      ...new Set(
        [
          ...all(client.optional),
          ...[...client.servers.values()].flatMap((s) => all(s.tweaks)),
          ...[...client.apart.values()].flatMap((s) => all(s.tweaks ?? [])),
        ].flatMap((t) => (t.env === e && t.value !== undefined ? [`\`${t.value}\``] : [])),
      ),
    ];
    const names = [e, ...(client.aliases.get(e) ?? [])].map((n) => `\`${n}\``).join(" or ");
    const doc = client.settings?.find((s) => s.env === e)?.doc;
    if (doc) return `${names}: ${doc}`;
    return values.length ? `${names}: ${values.join(" or ")}, in place of the usual one` : names;
  };
  const fields = [
    ...(several ? ["    pub auth: Auth"] : []),
    ...shared.map((e) => `    /// ${told(e)}\n    pub ${names.get(e)}: ${typeOf(e)}`),
    ...extras.map(
      (e) => `    /// ${told(e)}\n    pub ${names.get(e)}: Option<${typeOf(e)}> = .None`,
    ),
  ];
  for (const home of Object.values(client.homes ?? {}))
    fields.push(`    /// ${home.doc}\n    pub ${home.field}: Option<str> = .None`);
  fields.push(
    "    /// Sent with every request: an API's version, an environment, a jurisdiction.\n    pub headers: Vec<(str, str)> = []",
  );
  const fallible = client.required.length > 0;
  const lookup = (env: string): string => spelled(isSecret(env) ? "secret_env" : "env", env);
  const signIns = variants
    .map((v) => v.vars.filter((x) => !x.optional).map((x) => x.env))
    .filter((e) => e.length)
    .map((e) => e.join(" and "));
  const authSource = several
    ? `
/// The ways to sign in.
pub enum Auth {
${variants
  .map(
    (v) =>
      `    /// ${v.doc}\n    ${
        v.vars.length === 1 && !v.vars[0].optional
          ? `${v.name}(${typeOf(v.vars[0].env)})`
          : v.vars.length === 0
            ? v.name
            : `${v.name} { ${v.vars.map((x) => `${plain(x.env)}: ${x.optional ? `Option<${typeOf(x.env)}>` : typeOf(x.env)}`).join(", ")} }`
      }`,
  )
  .join("\n")}
}

/// The first sign-in the environment has everything for.
pub fn Auth.from_env() -> Auth needs { std.sys.Env } fails { distilled.ConfigError } {
${variants
  .filter((v) => v.vars.some((x) => !x.optional))
  .map((v) => {
    const needed = v.vars.filter((x) => !x.optional);
    const given = v.vars.map(
      (x) => `${plain(x.env)}: ${x.optional ? lookup(x.env) : `${plain(x.env)}.clone()`}`,
    );
    return `    if ${needed.map((x) => `${lookup(x.env)} is .Some(${plain(x.env)})`).join(" && ")} { return .${v.name}${v.vars.length === 1 ? `(${plain(v.vars[0].env)}.clone())` : ` { ${given.join(", ")} }`} }`;
  })
  .join("\n")}
    fail distilled.ConfigError { message: ${str(`${signIns.join(", or ")} is required`)}, key: .Some(${str(variants[0].vars[0].env)}) }
}
`
    : "";
  const fails = login || client.fallible ? " fails { distilled.CredentialsError }" : "";
  const q = login || client.fallible ? "?" : "";
  const layers = login
    ? emitLogin(namespace, client, variants, names)
    : `/// Credentials from a \`Config\`, read once when the layer is provided.
pub layer Credentials.Of(move config: Config): Credentials {
    fn resolve() -> Config { config.clone() }
}`;
  /** What the calls that take no credentials are made with: no secret, and the API's address. */
  const publicConfig = (): string => {
    const empty = (e: string): string => (isSecret(e) ? 'distilled.Secret.new("")' : '""');
    const params = shared.filter((e) => !isSecret(e));
    const [way] = variants.filter((v) => v.seen);
    const auth = way
      ? way.vars.length === 1
        ? `.${way.name}(${empty(way.vars[0].env)})`
        : `.${way.name} { ${way.vars.map((x) => `${plain(x.env)}: ${empty(x.env)}`).join(", ")} }`
      : "";
    const given = [
      ...(several ? [`auth: ${auth}`] : []),
      ...shared.map((e) => `${plain(e)}: ${isSecret(e) ? empty(e) : `${plain(e)}.clone()`}`),
    ];
    return `/// For a program without credentials: what the operations that take none are called with.
pub fn Config.signed_out(${params.map((e) => `${plain(e)}: str`).join(", ")}) -> Config { Config { ${given.join(", ")} } }

`;
  };
  const text = `// AUTO-GENERATED by pnpm generate:blood. Do not edit.
namespace ${namespace}

/// What calls are made with. \`Config.from_env\` reads it from the environment.
pub struct Config {
${fields.join("\n")}
}

pub fn Config.from_env() -> Config${envs.length || several ? " needs { std.sys.Env }" : ""}${fallible ? " fails { distilled.ConfigError }" : ""} {
    Config {
${[...(several ? ["        auth: Auth.from_env()?,"] : []), ...envs.map(([e, required]) => `        ${names.get(e)}: ${read(e, required)},`)].join("\n")}
    }
}
${authSource}
${client.publicCalls ? publicConfig() : ""}/// Where every call reads its credentials and endpoint.
pub shareable service Credentials {
    fn resolve() -> Config${fails}${unsigned ? "\n    /// The same, without a token traded for: all a call that brings its own needs.\n    fn unsigned() -> Config" : ""}
}

${unsigned ? layers.replace(/(\n)( {4}fn resolve\(\) -> Config)/g, "$1    fn unsigned() -> Config { config.clone() }\n$2") : layers}

${(client.settings ?? [])
  .flatMap(({ env, label }) =>
    label
      ? [
          `/// The ${label.member} of a call that names none.`,
          `pub fn usual_${label.member}() -> str needs { Credentials }${fails} { Credentials.resolve()${q}.${names.get(env)} ?? ${str(label.usual)} }`,
          "",
        ]
      : [],
  )
  .join("\n")}
/// The credentials around it, for calls that also send \`headers\`.
pub layer Credentials.With(move headers: Vec<(str, str)>): Credentials needs { Credentials } {
    fn resolve() -> Config${fails} {
        let config = Credentials.resolve()${q}
        for h in headers { config.headers.push(h.clone()) }
        config
    }${unsigned ? "\n    fn unsigned() -> Config {\n        let config = Credentials.unsigned()\n        for h in headers { config.headers.push(h.clone()) }\n        config\n    }" : ""}
}

/// The API's base URL, for \`config\`.
pub fn Config.base(config: Config) -> str {
${bases
  .map((t) => {
    const bound = t.value === undefined ? t.env : undefined;
    const inner = (t.inner ?? [])
      .filter((i) => !equal(i.seen.base, t.seen.base))
      .map((i) => {
        const both = {
          ...(bound ? { [bound]: "v" } : {}),
          ...(i.value === undefined ? { [i.env]: "w" } : {}),
        };
        return `        ${whenOf(names, i, "w")} { return ${exprOf(names, i.seen.base, both, client.addresses)} }\n`;
      });
    return inner.length
      ? `    ${whenOf(names, t)} {\n${inner.join("")}        return ${expr(t.seen.base, bound)}\n    }`
      : `    ${whenOf(names, t)} { return ${expr(t.seen.base, bound)} }`;
  })
  .join("\n")}
    ${expr(client.seen.base)}
}

/// How the API words a failure.
pub const WORDS: distilled.Dialect = distilled.Dialect {
    message_at: ${list(client.messageAt.length ? client.messageAt : ["/message"])}
    code_at: ${list(client.codeAt.length ? client.codeAt : ["/code"])}${client.seen.bare ? "\n    no_accept: true" : ""}${client.resultAt ? `\n    result_at: ${str(client.resultAt)}` : ""}${client.failsWhen ? `\n    fails_when: ${client.failsWhen}` : ""}${client.more ? `\n    ${client.more}` : ""}
}

/// Where requests go.
pub fn endpoint() -> distilled.Endpoint needs { Credentials }${fails} {
    ${
      unsigned
        ? `endpoint_from(Credentials.resolve()${q})
}

/// [[endpoint]], for a call that can bring its own token and then needs no other.
pub fn endpoint_with(token: Option<distilled.Secret>) -> distilled.Endpoint needs { Credentials }${fails} {
    if token is .Some(_) { endpoint_from(Credentials.unsigned()) } else { endpoint()${q} }
}

/// [[endpoint]], for a call that takes no credentials: nothing is signed in for it.
pub fn endpoint_unsigned() -> distilled.Endpoint needs { Credentials } { endpoint_from(Credentials.unsigned()) }

priv fn endpoint_from(config: Config) -> distilled.Endpoint {`
        : `let config = Credentials.resolve()${q}`
    }
    let to = distilled.Endpoint {
        base_url: config.base(),
        headers: [${headers.join(", ")}],${client.seen.query.size && !several ? `\n        query: [${[...client.seen.query].map(([name, t]) => `(${str(name)}, distilled.Secret.new(${expr(t)}))`).join(", ")}],` : ""}
        ${client.publicHeaders.length ? `public_headers: ${list(client.publicHeaders)},` : ""}
    }
${[...(several ? ["    match config.auth {", ...arms, "    }"] : []), ...optionals, "    distilled.add_headers(mut to, config.headers)", "    to"].join("\n")}
}

/// [[endpoint]], for operations served from \`place\`: a host the API names, or a base URL.
pub fn endpoint_at(place: str) -> distilled.Endpoint needs { Credentials }${fails} {
${[...client.servers.values()].some((s) => s.tweaks.length || s.base.some((p) => typeof p !== "string")) ? `    let config = Credentials.resolve()${q}\n` : ""}    let to = endpoint()${q}
${[...client.servers]
  .flatMap(([name, s]) => {
    const from = { ...client.seen, base: s.base };
    const lines = tweakLines(
      names,
      s.tweaks.map((t) => ({ ...t, inner: [], seen: { ...from, base: t.seen.base } })),
      from,
      "        ",
    );
    return lines.length
      ? [
          `    if place == ${str(name)} {`,
          `        to.base_url = ${expr(s.base)}`,
          ...lines,
          "    }",
        ]
      : [`    if place == ${str(name)} { to.base_url = ${expr(s.base)} }`];
  })
  .join("\n")}
    if place.starts_with("https://")${client.seen.base.every((p) => typeof p === "string") ? ` && place != ${exprOf(names, client.seen.base)}` : ""} { to.base_url = place.clone() }
    to
}
`;
  return unsigned ? withUnsigned(text, ["endpoint_at"]) : text;
};

/** The layers of a provider that trades a credential for a token, and the trade. */
const emitLogin = (
  _namespace: string,
  client: BloodClient,
  variants: readonly Variant[],
  names: ReadonlyMap<string, string>,
): string => {
  const { token, grants } = client.login!;
  const uses = (g: Grant, name: string): boolean => JSON.stringify(g).includes(`{${name}}`);
  const rotates = grants.some((g) => g.rotates);
  const federated = grants.some((g) => uses(g, "subject"));
  const sent = variants.find((v) => v.seen && v.vars.some((x) => x.env === token));
  if (!sent) throw new Error(`Error: no sign-in sends ${token}`);
  const also = [...new Set(grants.flatMap((g) => Object.keys(g.also ?? {})))];
  /** A text with its variables, as a Blood string. */
  const fill = (text: string, own: ReadonlySet<string>): string =>
    `"${text
      .split(/(\{[^}]+\})/)
      .map((part) => {
        const name = /^\{([^}]+)\}$/.exec(part)?.[1];
        if (name === undefined) return str(part).slice(1, -1);
        if (name === "base") return "${config.base()}";
        if (name === "subject" || name === "refresh") return `\${${name}.expose()}`;
        const basic = /^basic:(\w+):(\w+)$/.exec(name);
        const usual = /^(\w+)\|(.*)$/.exec(name);
        if (usual)
          return `\${distilled.trim_slashes(config.${names.get(usual[1])} ?? ${str(usual[2])})}`;
        const value = (env: string): string => {
          const at = `${own.has(env) ? "" : "config."}${names.get(env)}`;
          return isSecret(env) ? `${at}.expose()` : at;
        };
        return basic
          ? `\${distilled.basic_auth("\${${value(basic[1])}}", "\${${value(basic[2])}}")}`
          : `\${${value(name)}}`;
      })
      .join("")}"`;
  const mints = variants.flatMap((v) => {
    const g = v.grant;
    if (!g) return [];
    const own = new Set(v.vars.map((x) => x.env));
    const optional = new Set(v.vars.filter((x) => x.optional).map((x) => x.env));
    const entries = Object.entries(g.form ?? g.json ?? {});
    const given = (value: string): string | undefined =>
      [...optional].find((env) => value === `{${env}}`);
    const pairs = entries
      .filter(([, value]) => given(value) === undefined)
      .map(([k, value]) => `(${str(k)}, ${fill(value, own)})`);
    const extra = entries.flatMap(([k, value]) => {
      const env = given(value);
      return env
        ? [
            `            if ${names.get(env)} is .Some(v) { fields.push((${str(k)}, "\${${isSecret(env) ? "v.expose()" : "v"}}")) }`,
          ]
        : [];
    });
    const headers = Object.entries(g.headers ?? {}).map(
      ([k, value]) => `(${str(k)}, ${fill(value, own)})`,
    );
    const request =
      g.request ??
      (g.form
        ? `distilled.form_request(${fill(g.url, own)}, fields, [${headers.join(", ")}])`
        : `distilled.json_request(${fill(g.url, own)}, distilled.json_fields(fields), [${headers.join(", ")}])`);
    const how = [
      ...(g.tokenAt ? [`token_at: ${str(g.tokenAt)}`] : []),
      ...(g.earlyMs ? [`early_ms: ${g.earlyMs}`] : []),
      ...(g.lifetimeMs ? [`lifetime_ms: ${g.lifetimeMs}`] : []),
      ...(g.alsoOn ? [`also_on: ${str(g.alsoOn)}`] : []),
      ...(g.also
        ? [
            `also: [${Object.entries(g.also)
              .map(([env, at]) => `(${str(env)}, ${str(at)})`)
              .join(", ")}]`,
          ]
        : []),
    ];
    const refreshVar = v.vars.find((x) => /REFRESH_TOKEN$/.test(x.env));
    return [
      `        .${v.name}${
        v.vars.length === 1 && !v.vars[0].optional
          ? `(${names.get(v.vars[0].env)})`
          : ` { ${v.vars.map((x) => names.get(x.env)).join(", ")} }`
      } => {`,
      ...(uses(g, "refresh")
        ? [`            let refresh = last ?? ${names.get(refreshVar!.env)}.clone()`]
        : []),
      ...(uses(g, "subject")
        ? [
            '            let .Some(subject) = subject else { fail distilled.CredentialsError { message: "this sign-in needs the layer Credentials.Federated" } }',
          ]
        : []),
      ...(g.request || g.mint
        ? []
        : [`            let fields: Vec<(str, str)> = [${pairs.join(", ")}]`]),
      ...extra,
      ...(g.mint
        ? [`            ${g.mint}`, "        }"]
        : [
            `            distilled.trade(${str(g.step)}, ${request}, distilled.Trade { ${how.join(", ")} })?`,
            "        }",
          ]),
    ];
  });
  const traded = variants
    .filter((v) => v.grant)
    .map((v) => `.${v.name}${v.vars.length === 1 && !v.vars[0].optional ? "(_)" : " { .. }"}`);
  const resolver = (last: string, subject: string, save: string): string =>
    `    fn resolve() -> Config fails { distilled.CredentialsError } {
        if !config.auth.is_traded() { return config.clone() }
        let t = match distilled.refreshing<distilled.CredentialsError>(cache, { => try {
            let t = mint(config, ${last}, ${subject})?${save}
            t
        } }) { .Ok(t) => t, .Err(e) => fail e }
        config.with_token(t)
    }`;
  const cache =
    "    let cache: std.sync.Shared<std.sync.Mutex<distilled.TokenState>> = distilled.token_cache()";
  const sentVars = sent.vars.length === 1 ? `(t.secret.clone())` : undefined;
  if (!sentVars) throw new Error(`Error: ${token} is not all its sign-in sends`);
  return `/// Credentials from a \`Config\`. A sign-in that trades for a token does so when a call first needs
/// one, and again before it expires; calls that need it at once share the request.
pub layer Credentials.Of(move config: Config): Credentials needs { http.Client, std.sys.Clock } {
${cache}
${resolver(rotates ? "distilled.last_refresh(cache)" : ".None", ".None", "")}
}
${
  rotates
    ? `
/// [[Credentials.Of]], for a refresh token that changes with each use: the newest is kept in
/// \`distilled.RefreshTokens\`, so that a restart goes on from it.
pub layer Credentials.Stored(move config: Config): Credentials needs { distilled.RefreshTokens, http.Client, std.sys.Clock } {
${cache}
${resolver(
  "distilled.RefreshTokens.load()?",
  ".None",
  '\n            if t.fields.get_cloned("refresh_token") is .Some(next) { distilled.RefreshTokens.save(next)? }',
)}
}
`
    : ""
}${
    federated
      ? `
/// [[Credentials.Of]], for a workload that signs in with its own platform's identity token.
pub layer Credentials.Federated(move config: Config): Credentials needs { distilled.IdentityToken, http.Client, std.sys.Clock } {
${cache}
${resolver(".None", ".Some(distilled.IdentityToken.token()?)", "")}
}
`
      : ""
  }
priv fn Auth.is_traded(a: Auth) -> bool { a is ${traded.join(" | ")} }

/// \`c\` signed in with a token.
priv fn Config.with_token(c: Config, t: distilled.Token) -> Config {
    let out = c.clone()
    out.auth = .${sent.name}${sentVars}
${also.map((env) => `    if t.fields.get_cloned(${str(env)}) is .Some(v) { out.${names.get(env)} = ${isSecret(env) ? "v" : '"${v.expose()}"'} }`).join("\n")}
    out
}

/// Trades the configured credential for a token. \`last\` is the refresh token of the last answer.
priv fn mint(config: Config, last: Option<distilled.Secret>, subject: Option<distilled.Secret>) -> distilled.Token
    needs { http.Client, std.sys.Clock } fails { distilled.CredentialsError } {
    match config.auth {
${mints.join("\n")}
        _ => fail distilled.CredentialsError { message: "this sign-in trades for no token" }
    }
}`;
};

/**
 * The client of a provider whose credentials can't be read from outside:
 * they sign in, sign requests, or exchange a token at run time. The caller
 * brings the base URL and the headers.
 */
export const emitOpenClient = (
  namespace: string,
  why: string,
): string => `// AUTO-GENERATED by pnpm generate:blood. Do not edit.
namespace ${namespace}

/// What calls are made with. This provider's sign-in is not generated (${why.replace(/\s+/g, " ").replaceAll("[[", "[ [").slice(0, 160)}),
/// so bring what it returns: the API's base URL, and the headers that carry the credential.
///
/// \`\`\`blood
/// ${namespace}.Config { base_url: "https://...", headers: [("Authorization", distilled.Secret.new("Bearer ..."))] }
/// \`\`\`
pub struct Config {
    pub base_url: str
    pub headers: Vec<(str, distilled.Secret)> = []
}

/// Where every call reads its credentials and endpoint.
pub shareable service Credentials {
    fn resolve() -> Config
}

/// Credentials from a \`Config\`, read once when the layer is provided.
pub layer Credentials.Of(move config: Config): Credentials {
    fn resolve() -> Config { config.clone() }
}

/// How the API words a failure.
pub const WORDS: distilled.Dialect = distilled.Dialect {
    message_at: ["/error/message", "/errors/0/message", "/message", "/error_description", "/detail", "/error"]
    code_at: ["/error/code", "/errors/0/code", "/code", "/name"]
}

/// Where requests go.
pub fn endpoint() -> distilled.Endpoint needs { Credentials } {
    let config = Credentials.resolve()
    let headers: Vec<(str, str)> = []
    for h in config.headers { headers.push((h.0.clone(), "\${h.1.expose()}")) }
    distilled.Endpoint {
        base_url: config.base_url,
        headers,
    }
}

/// [[endpoint]], for operations served from the base URL \`place\`.
pub fn endpoint_at(place: str) -> distilled.Endpoint needs { Credentials } {
    let to = endpoint()
    if place.starts_with("https://") { to.base_url = place.clone() }
    to
}
`;
