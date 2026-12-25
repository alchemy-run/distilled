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

import { existsSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { getAnn } from "@distilled.cloud/core/annotations";
import { categoriesKey, isThrottling, isTransientError } from "@distilled.cloud/core/category";
import { HTTP_STATUS_MAP } from "@distilled.cloud/core/errors";
import { getPropAnn, getProps } from "@distilled.cloud/core/protocol-http";
import { getErrorMatchers, headerSymbol, httpSymbol } from "@distilled.cloud/core/trait";
import * as Cause from "effect/Cause";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import type { BloodSdk } from "./blood-sdks.ts";
import { ident, str, type BloodEndpoint, type BloodServiceError } from "./blood.ts";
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

export interface BloodClient {
  /** The values the client was read with. */
  readonly env: ReadonlyMap<string, string>;
  readonly required: readonly string[];
  /** What each optional variable changes. */
  readonly optional: ReadonlyArray<{ readonly env: string; readonly seen: Seen }>;
  readonly seen: Seen;
  readonly messageAt: readonly string[];
  readonly codeAt: readonly string[];
  readonly resultAt: string;
  readonly failsWhen: string | undefined;
  /** The base URL of each other host the API's operations name. */
  /** More fields of the endpoint, as Blood source. */
  readonly more?: string;
  readonly servers: ReadonlyMap<string, Template>;
  /** The headers a public operation sends as well. */
  readonly publicHeaders: readonly string[];
  /** Service modules no operation of which could be called, and why: nothing says how they differ. */
  readonly unread: readonly string[];
  /** Service modules sent to a host, or with headers, of their own. */
  readonly apart: ReadonlyMap<string, Seen>;
  /** Why the operations of a service module need a client of their own, by its file. */
  readonly foreign: ReadonlyMap<string, string>;
  /** Why single operations do, by `<module> <operation key>`. */
  readonly foreignOperations: ReadonlyMap<string, string>;
  /** Service modules whose operations are sent without credentials. */
  readonly anonymous: ReadonlySet<string>;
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

/** Where core keeps an operation's config, and Cloudflare an operation's own host. */
const OPERATION = Symbol.for("@distilled.cloud/core/api/OperationState");
const CLOUDFLARE_HOST = Symbol.for("@distilled.cloud/cloudflare/host");

/** An operation's name, however it is cased. */
export const operationKey = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Where the AWS SDK keeps the status of an error class. */
const HTTP_ERROR = "distilled-aws/http-error" as any;

/** The headers an operation's own members are sent as. */
const headerMembers = (op: any): string[] =>
  getProps(op.input.ast).flatMap((p) => {
    const header = getPropAnn(p, headerSymbol);
    return typeof header === "string" ? [header.toLowerCase()] : [];
  });

/** What the generated TypeScript says of an operation. */
export interface OperationFacts {
  /** The name `protocol.ts` gives the protocol it is sent with. */
  readonly protocol: string | undefined;
  /** Its HTTP binding, with what the package's generate script adds to the model's. */
  readonly http: Readonly<Record<string, unknown>>;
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
        matchers: getErrorMatchers(cls) ?? statuses.map(([status]) => ({ status: Number(status) })),
        categories: Object.keys(marks[categoriesKey] ?? {}),
        transient: isTransientError(marks),
        throttling: isThrottling(marks),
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
  const fromEnv = credentials.CredentialsFromEnv;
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
  let failures = 0;
  let good = 0;
  for (const main of candidates) {
    try {
      const client = await probeWith(
        sdk.name,
        fromEnv,
        main,
        byServer,
        apart ? byModule : new Map(),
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
        if (best === undefined || client.apart.size < best.apart.size) best = client;
        if (best.apart.size * 2 <= byModule.size || ++good >= 8) return best;
      } else open ??= client;
    } catch (e) {
      if (failures++ === 0) failure = e;
      else if (failures > 24) break;
    }
  }
  if (best ?? open) return (best ?? open)!;
  throw failure;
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

const probeWith = async (
  name: string,
  fromEnv: unknown,
  main: Probe,
  byServer: ReadonlyMap<string, Probe>,
  byModule: ReadonlyMap<string, readonly Probe[]>,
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
  const hints = Object.entries(HINTS[name] ?? {});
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
      (a) => /^[A-Z][A-Z0-9_]*$/.test(a) && !env.has(a) && !IGNORED.test(a),
    );
    const next =
      named.find((w) => !env.has(w) && asked.has(w)) ??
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
    "user-agent",
    "content-length",
    "traceparent",
    "b3",
    "idempotency-key",
    "x-request-id",
    "x-idempotency-key",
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
            // Nor the tokens and members of the one operation that was called.
            !SKIP.has(name.toLowerCase()) &&
            !headerMembers(probe.op).includes(name.toLowerCase()),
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

  // ---- What an optional variable changes ----
  const optional: Array<{ env: string; seen: Seen }> = [];
  for (const name of [...asked].filter((a) => !env.has(a) && /^[A-Z][A-Z0-9_]*$/.test(a))) {
    if (IGNORED.test(name)) continue;
    index.set(name, index.size);
    for (const value of guesses(name, index.get(name)!)) {
      const values = new Map([...env, [name, value]]);
      const got = await call(values, new Set());
      const sent = operationSent(got.sent);
      if (sent === undefined || got.sent.length > 1) continue;
      const changed = seenOf(sent, values);
      const same =
        JSON.stringify([changed.base, [...changed.headers]]) ===
        JSON.stringify([seen.base, [...seen.headers]]);
      if (!same) optional.push({ env: name, seen: changed });
      break;
    }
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
    return out;
  };
  const messages = (
    "/error/message /errors/0/message /message /error/detail /errors/0/detail /detail /error_description " +
    "/error/error_description /error/description /description /error/msg /msg /errorMessage /error_message " +
    "/Message /title /errors/0/title /errors/0/description /reason /errors/0/error /errors/0/msg " +
    "/meta/message /status/message /fault/message /error/info /details /errors/0 /error /err /statusMessage"
  ).split(" ");
  const messageAt = await found(messages, (e) => e?.message);
  const codeAt = await found(
    (
      "/error/code /errors/0/code /code /error/type /name /error_code /errorCode /errcode /type " +
      "/errors/0/name /error/errorCode /error/name /errors/0/errorCode /key /error/status /status /error"
    ).split(" "),
    (e) => e?.code,
  );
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
  const others = new Map<string, Template>();
  for (const [name, probe] of byServer) {
    const sent = operationSent((await call(env, new Set(), 200, {}, probe)).sent, probe.uri);
    if (sent === undefined) continue;
    others.set(
      name,
      templateOf(decodeURI(sent.url.split("?")[0]).slice(0, -probe.uri.length), env),
    );
  }
  // ---- Services with a client of their own ----
  const foreign = new Map<string, string>();
  const anonymous = new Set<string>();
  const apart = new Map<string, Seen>();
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
    const usual = [...counts].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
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
    optional,
    seen,
    messageAt,
    codeAt,
    resultAt,
    failsWhen,
    servers: others,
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
  /KEY|TOKEN|SECRET|PASS|AUTH|CREDENTIAL|COOKIE|DSN/.test(env);

/** A template as a Blood string, its variables read from `config`. */
const exprOf = (names: ReadonlyMap<string, string>, t: Template, optional?: string): string => {
  const value = (env: string): string => {
    const base = env === optional ? "v" : `config.${names.get(env)}`;
    return isSecret(env) ? `${base}.expose()` : base;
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

const namesOf = (client: BloodClient, pkg: string): Map<string, string> =>
  fieldNames([...client.required, ...client.optional.map((o) => o.env)], pkg);

/** The endpoint of a service with a host or headers of its own. */
export const emitServiceEndpoint = (
  pkg: string,
  root: string,
  namespace: string,
  client: BloodClient,
  own: Seen,
): string => {
  const names = namesOf(client, pkg);
  const headers = [
    ...[...own.headers]
      .filter(([name, t]) => !equal(client.seen.headers.get(name), t))
      .map(([name, t]) => `    distilled.set_header(mut to, ${str(name)}, ${exprOf(names, t)})`),
    ...[...client.seen.headers.keys()]
      .filter((name) => !own.headers.has(name))
      .map((name) => `    distilled.remove_header(mut to, ${str(name)})`),
  ];
  const base = equal(own.base, client.seen.base)
    ? []
    : [`    to.base_url = ${exprOf(names, own.base)}`];
  if (!equal([...own.query], [...client.seen.query])) {
    const pairs = [...own.query].map(
      ([name, t]) => `(${str(name)}, distilled.Secret.new(${exprOf(names, t)}))`,
    );
    headers.push(`    to.query = [${pairs.join(", ")}]`);
  }
  if (own.messageAt) headers.push(`    to.message_at = [${own.messageAt.map(str).join(", ")}]`);
  const body = (from: string, lines: readonly string[]): string[] => [
    ...(lines.some((l) => l.includes("${config."))
      ? [`    let config = ${root}.Credentials.resolve()`]
      : []),
    `    let to = ${from}`,
    ...lines,
    "    to",
    "}",
  ];
  return `// AUTO-GENERATED by pnpm generate:blood. Do not edit.
namespace ${namespace}

/// Where this service's requests go: it has a host or headers of its own.
pub fn endpoint() -> distilled.Endpoint needs { ${root}.Credentials } {
${body(`${root}.endpoint()`, [...base, ...headers]).join("\n")}

/// [[endpoint]], for operations served from \`place\`.
pub fn endpoint_at(place: str) -> distilled.Endpoint needs { ${root}.Credentials } {
${body(`${root}.endpoint_at(place)`, headers).join("\n")}
`;
};

export const emitClient = (pkg: string, namespace: string, client: BloodClient): string => {
  const names = namesOf(client, pkg);
  const fields = client.required.map(
    (e) => `    /// \`${e}\`\n    pub ${names.get(e)}: ${isSecret(e) ? "distilled.Secret" : "str"}`,
  );
  const expr = (t: Template, optional?: string): string => exprOf(names, t, optional);
  const optionals = client.optional.flatMap(({ env, seen }) => {
    const lines: string[] = [];
    if (!equal(seen.base, client.seen.base))
      lines.push(`        to.base_url = ${expr(seen.base, env)}`);
    for (const [name, t] of seen.headers) {
      if (!equal(t, client.seen.headers.get(name)))
        lines.push(`        distilled.set_header(mut to, ${str(name)}, ${expr(t, env)})`);
    }
    for (const name of client.seen.headers.keys()) {
      if (!seen.headers.has(name))
        lines.push(`        distilled.remove_header(mut to, ${str(name)})`);
    }
    return lines.length ? [`    if config.${names.get(env)} is .Some(v) {`, ...lines, "    }"] : [];
  });
  const list = (pointers: readonly string[]): string => `[${pointers.map(str).join(", ")}]`;
  const headers = [...client.seen.headers].map(([name, t]) => `(${str(name)}, ${expr(t)})`);
  const read = (e: string, required: boolean): string =>
    isSecret(e)
      ? required
        ? `distilled.require_secret(${str(e)})?`
        : `distilled.secret_env(${str(e)})`
      : required
        ? `distilled.require_env(${str(e)})?`
        : `distilled.env(${str(e)})`;
  const all = [
    ...client.required.map((e) => [e, true] as const),
    ...client.optional.map((o) => [o.env, false] as const),
  ];
  return `// AUTO-GENERATED by pnpm generate:blood. Do not edit.
namespace ${namespace}

/// What calls are made with. \`Config.from_env\` reads it from the environment.
pub struct Config {
${[...fields, ...client.optional.map((o) => `    /// \`${o.env}\`\n    pub ${names.get(o.env)}: Option<${isSecret(o.env) ? "distilled.Secret" : "str"}> = .None`)].join("\n")}
}

pub fn Config.from_env() -> Config${all.length ? " needs { std.sys.Env }" : ""}${client.required.length ? " fails { distilled.ConfigError }" : ""} {
    Config {
${all.map(([e, required]) => `        ${names.get(e)}: ${read(e, required)},`).join("\n")}
    }
}

/// Where every call reads its credentials and endpoint.
pub shareable service Credentials {
    fn resolve() -> Config
}

/// Credentials from a \`Config\`, read once when the layer is provided.
pub layer Credentials.Of(move config: Config): Credentials {
    fn resolve() -> Config { config.clone() }
}

/// Where requests go, and how the API words a failure.
pub fn endpoint() -> distilled.Endpoint needs { Credentials } {
    let ${client.required.length || optionals.length ? "config" : "_"} = Credentials.resolve()
    let to = distilled.Endpoint {
        base_url: ${expr(client.seen.base)},
        headers: [${headers.join(", ")}],${client.seen.query.size ? `\n        query: [${[...client.seen.query].map(([name, t]) => `(${str(name)}, distilled.Secret.new(${expr(t)}))`).join(", ")}],` : ""}
        ${client.seen.bare ? "no_accept: true,\n        " : ""}message_at: ${list(client.messageAt.length ? client.messageAt : ["/message"])},
        ${
          client.publicHeaders.length
            ? `public_headers: ${list(client.publicHeaders)},
        `
            : ""
        }code_at: ${list(client.codeAt.length ? client.codeAt : ["/code"])},${client.resultAt ? `\n        result_at: ${str(client.resultAt)},` : ""}${client.failsWhen ? `\n        fails_when: ${client.failsWhen},` : ""}${client.more ? `\n        ${client.more},` : ""}
    }
${[...optionals, "    to"].join("\n")}
}

/// [[endpoint]], for operations served from \`place\`: a host the API names, or a base URL.
pub fn endpoint_at(place: str) -> distilled.Endpoint needs { Credentials } {
${[...client.servers.values()].some((t) => t.some((p) => typeof p !== "string")) ? "    let config = Credentials.resolve()\n" : ""}    let to = endpoint()
${[...client.servers].map(([name, t]) => `    if place == ${str(name)} { to.base_url = ${expr(t)} }`).join("\n")}
    if place.starts_with("https://")${client.seen.base.every((p) => typeof p === "string") ? ` && place != ${exprOf(names, client.seen.base)}` : ""} { to.base_url = place.clone() }
    to
}
`;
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

/// Where requests go, and how the API words a failure.
pub fn endpoint() -> distilled.Endpoint needs { Credentials } {
    let config = Credentials.resolve()
    let headers: Vec<(str, str)> = []
    for h in config.headers { headers.push((h.0.clone(), "\${h.1.expose()}")) }
    distilled.Endpoint {
        base_url: config.base_url,
        headers,
        message_at: ["/error/message", "/errors/0/message", "/message", "/error_description", "/detail", "/error"],
        code_at: ["/error/code", "/errors/0/code", "/code", "/name"],
    }
}

/// [[endpoint]], for operations served from the base URL \`place\`.
pub fn endpoint_at(place: str) -> distilled.Endpoint needs { Credentials } {
    let to = endpoint()
    if place.starts_with("https://") { to.base_url = place.clone() }
    to
}
`;
