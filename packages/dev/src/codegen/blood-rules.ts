/**
 * AWS's endpoint rules as Blood code (dev-time only).
 *
 * A service's rules are a tree of conditions over what a call names. Read at
 * run time they are JSON to parse and walk on each call, which for S3 is most
 * of a call's work. Here each rule becomes an `if`, and a parameter that no
 * operation sets is decided now, so most rules are gone: nothing in the SDK
 * turns on FIPS or dual-stack, and a caller's own endpoint never reaches them.
 */

type Expression = any;

/** A parameter an operation can set. */
export interface RuleParam {
  readonly name: string;
  readonly type: "str" | "bool";
}

export interface CompiledRules {
  /** The parameters the rules still read, in the order `place_of` takes them. */
  readonly params: readonly RuleParam[];
  /** The lines of `place_of`. */
  readonly lines: readonly string[];
}

/** A partition as `partitions.json` has it. */
export interface Partition {
  readonly id: string;
  readonly regionRegex: string;
  readonly regions: Record<string, unknown>;
  readonly outputs: Record<string, string | boolean>;
}

type Kind = "str" | "bool" | "arn" | "partition" | "list";

/** What an expression is worth: known now, or code that says it on the call. */
interface Known {
  readonly known: unknown;
}
type Value =
  | Known
  | {
      readonly kind: Kind;
      readonly code: string;
      /** Whether the code is an `Option`. */
      readonly maybe?: boolean;
      /** For part of a text: the condition under which it is there. */
      readonly when?: string;
    };

const snake = (name: string): string =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .toLowerCase();

const refuse = (why: string): never => {
  throw new Error(`endpoint rules: ${why}`);
};

const isKnown = (v: Value): v is Known => "known" in v;

const OUTPUTS: Record<string, Kind> = {
  name: "str",
  dnsSuffix: "str",
  dualStackDnsSuffix: "str",
  implicitGlobalRegion: "str",
  supportsFIPS: "bool",
  supportsDualStack: "bool",
};

/** `aws.rules.PARTITIONS`: a region is in the first that lists it, or whose regions start like it. */
export const emitPartitions = (
  partitions: readonly Partition[],
  str: (s: string) => string,
): string[] => {
  const rows = partitions.map((p) => {
    // `^(us|eu)\-\w+\-\d+$`: what a region starts with, a word and a number.
    const shape = /^\^(.*?)\\-\\w\+\\-\\d\+\$$/.exec(p.regionRegex)?.[1];
    if (shape === undefined) return refuse(`a partition's regions are ${p.regionRegex}`);
    const starts = shape
      .replaceAll("\\-", "-")
      .split(/(\([^)]*\))/)
      .reduce<string[]>(
        (all, part) =>
          all.flatMap((a) =>
            (part.startsWith("(") ? part.slice(1, -1).split("|") : [part]).map((x) => a + x),
          ),
        [""],
      )
      .map((s) => (/^[a-z-]+$/.test(s) ? `${s}-` : refuse(`a region starts with ${s}`)));
    const out = p.outputs;
    return `    Partition { name: ${str(String(out.name))}, dns_suffix: ${str(String(out.dnsSuffix))}, dual_stack_dns_suffix: ${str(String(out.dualStackDnsSuffix))}, implicit_global_region: ${str(String(out.implicitGlobalRegion))}, supports_fips: ${out.supportsFIPS === true}, supports_dual_stack: ${out.supportsDualStack === true}, starts: [${starts.map(str).join(", ")}], regions: [${Object.keys(p.regions).map(str).join(", ")}] }`;
  });
  if (partitions[0]?.id !== "aws") refuse("the first partition is not aws");
  return [
    "/// AWS's partitions: the regions of each, and its DNS suffixes. The first is that of a region",
    "/// nothing else says is its own.",
    "pub const PARTITIONS: Vec<Partition> = [",
    ...rows,
    "]",
  ];
};

/** `tests` with one check of a text's length for each text: the longest any of them asks for. */
const longest = (tests: readonly string[]): string[] => {
  const all = [...new Set(tests.flatMap((t) => t.split(" && ")))];
  const reach = (t: string) => /^aws\.rules\.reaches\((.+), (\d+)\)$/.exec(t);
  const most = new Map<string, number>();
  for (const t of all) {
    const m = reach(t);
    if (m) most.set(m[1]!, Math.max(most.get(m[1]!) ?? 0, Number(m[2])));
  }
  return all.flatMap((t) => {
    const m = reach(t);
    if (!m) return [t];
    const n = most.get(m[1]!);
    most.delete(m[1]!);
    return n === undefined ? [] : [`aws.rules.reaches(${m[1]}, ${n})`];
  });
};

/** Compiles `set` for operations that only ever set `provided`. */
export const compileRules = (
  set: { readonly parameters: Record<string, any>; readonly rules: readonly any[] },
  provided: ReadonlyMap<string, "str" | "bool">,
  str: (s: string) => string,
): CompiledRules => {
  const used = new Set<string>();
  let partitionOfRegion = false;
  let names = 0;
  const fresh = (name: string): string => `${snake(name)}_${++names}`;

  type Scope = ReadonlyMap<string, Value>;

  const top = new Map<string, Value>();
  for (const [name, p] of Object.entries(set.parameters)) {
    const given = provided.get(name);
    if (name === "Region") top.set(name, { kind: "str", code: "at" });
    else if (given === undefined) top.set(name, { known: p.default ?? null });
    else if (p.default === undefined)
      top.set(name, { kind: given, code: snake(name), maybe: true });
    else
      top.set(name, {
        kind: given,
        code: `(${snake(name)} ?? ${typeof p.default === "string" ? str(p.default) : p.default})`,
      });
  }
  const read = (scope: Scope, name: string): Value => {
    if (provided.has(name) && scope.get(name) === top.get(name)) used.add(name);
    return scope.get(name) ?? refuse(`nothing is named ${name}`);
  };

  /** The code of a text that is there. */
  const textOf = (v: Value): string => {
    if (isKnown(v)) return str(v.known === null ? "" : String(v.known));
    if (v.kind !== "str") return refuse(`${v.code} is not text`);
    return v.maybe ? `(${v.code} ?? "")` : v.code;
  };

  /** A text with `{name}` and `{name#path}` in it. */
  const filled = (text: string, scope: Scope): Value => {
    let out = "";
    let known = true;
    let whole = "";
    for (const part of text.split(/(\{\{|\}\}|\{[^{}]+\})/)) {
      if (part === "") continue;
      if (part === "{{" || part === "}}" || !part.startsWith("{")) {
        const plain = part === "{{" ? "{" : part === "}}" ? "}" : part;
        out += str(plain).slice(1, -1);
        whole += plain;
        continue;
      }
      const [name, path] = part.slice(1, -1).split("#");
      const value = path ? attribute(read(scope, name!), path) : read(scope, name!);
      if (isKnown(value)) {
        const plain = value.known === null ? "" : String(value.known);
        out += str(plain).slice(1, -1);
        whole += plain;
      } else {
        known = false;
        out += `\${${textOf(value)}}`;
      }
    }
    return known ? { known: whole } : { kind: "str", code: `"${out}"` };
  };

  const attribute = (v: Value, path: string): Value => {
    if (isKnown(v)) return refuse(`${path} of ${JSON.stringify(v.known)}`);
    if (v.maybe) return refuse(`${path} of ${v.code}, which may not be there`);
    if (v.kind === "partition")
      return {
        kind: OUTPUTS[path] ?? refuse(`a partition's ${path}`),
        code: `aws.rules.PARTITIONS[${v.code}].${snake(path)}`,
      };
    if (v.kind === "arn") {
      const item = /^resourceId\[(\d+)\]$/.exec(path);
      if (item)
        return { kind: "str", code: `${v.code}.resource.get_cloned(${item[1]})`, maybe: true };
      if (["partition", "service", "region", "accountId"].includes(path))
        return { kind: "str", code: `${v.code}.${path === "region" ? "place" : snake(path)}` };
    }
    return refuse(`${path} of ${v.code}`);
  };

  const evaluate = (e: Expression, scope: Scope): Value => {
    if (e === null || typeof e === "boolean" || typeof e === "number") return { known: e };
    if (typeof e === "string") return e.includes("{") ? filled(e, scope) : { known: e };
    if (e.ref !== undefined) return read(scope, e.ref);
    if (e.fn === undefined) return refuse(JSON.stringify(e));
    const arg = (i: number): Value => evaluate(e.argv[i], scope);
    const falsy = (v: Value) => isKnown(v) && (v.known === null || v.known === false);
    switch (e.fn) {
      case "isSet": {
        const v = arg(0);
        if (isKnown(v)) return { known: v.known !== null };
        if (v.when) return { kind: "bool", code: v.when };
        return v.maybe ? { kind: "bool", code: `${v.code} is .Some(_)` } : { known: true };
      }
      case "not": {
        const v = arg(0);
        if (isKnown(v)) return { known: falsy(v) };
        if (v.kind !== "bool" || v.maybe) return refuse(`not ${v.code}`);
        return { kind: "bool", code: `!(${v.code})` };
      }
      case "booleanEquals": {
        const [a, b] = [arg(0), arg(1)];
        if (isKnown(a) && isKnown(b)) return { known: a.known !== null && a.known === b.known };
        const [left, right] = isKnown(a) ? [b, a] : [a, b];
        if (isKnown(left) || !isKnown(right) || typeof right.known !== "boolean")
          return refuse("a boolean compared with what is not a constant");
        return {
          kind: "bool",
          code: left.maybe
            ? `${left.code} == .Some(${right.known})`
            : right.known
              ? left.code
              : `!${left.code}`,
        };
      }
      case "stringEquals": {
        const [a, b] = [arg(0), arg(1)];
        if (falsy(a) || falsy(b)) return { known: false };
        if (isKnown(a) && isKnown(b)) return { known: a.known === b.known };
        const [left, right] = isKnown(a) ? [b, a] : [a, b];
        if (isKnown(left)) return refuse("two constants");
        if (!isKnown(right) && (right.maybe || right.when))
          return refuse("a text compared with one that may not be there");
        if (!left.maybe)
          return {
            kind: "bool",
            code: `${left.when ? `${left.when} && ` : ""}${left.code} == ${textOf(right)}`,
          };
        const held = fresh("is");
        return {
          kind: "bool",
          code: `${left.code} is .Some(${held}) && ${held} == ${textOf(right)}`,
        };
      }
      case "getAttr":
        return attribute(arg(0), e.argv[1]);
      case "isValidHostLabel":
      case "aws.isVirtualHostableS3Bucket": {
        const v = arg(0);
        const fn = e.fn === "isValidHostLabel" ? "distilled.is_host_label" : "aws.rules.hostable";
        if (isKnown(v) && v.known === null) return { known: false };
        const dotted = e.argv[1] === true;
        if (!isKnown(v) && v.maybe) {
          const held = fresh("label");
          return { kind: "bool", code: `${v.code} is .Some(${held}) && ${fn}(${held}, ${dotted})` };
        }
        return { kind: "bool", code: `${fn}(${textOf(v)}, ${dotted})` };
      }
      case "aws.partition": {
        const v = arg(0);
        if (!isKnown(v) && v.code === "at") {
          partitionOfRegion = true;
          return { kind: "partition", code: "here" };
        }
        return { kind: "partition", code: `aws.rules.partition_of(${textOf(v)})` };
      }
      case "aws.parseArn": {
        const v = arg(0);
        if (isKnown(v)) return v.known === null ? v : refuse("the ARN of a constant");
        return { kind: "arn", code: `aws.rules.parse_arn(${textOf(v)})`, maybe: true };
      }
      case "uriEncode":
        return { kind: "str", code: `aws.rules.encoded(${textOf(arg(0))})` };
      case "substring": {
        const v = arg(0);
        if (isKnown(v)) return v.known === null ? v : refuse("part of a constant");
        const [from, to, back] = [e.argv[1], e.argv[2], e.argv[3]] as [number, number, boolean];
        if (from >= to) return { known: null };
        if (v.maybe) return refuse(`part of ${v.code}, which may not be there`);
        const place = (n: number) =>
          back ? (n === 0 ? `` : `${v.code}.len() - ${n}`) : n === 0 ? "" : String(n);
        return {
          kind: "str",
          code: `${v.code}[${back ? `${place(to)}..${place(from)}` : `${place(from)}..${place(to)}`}]`,
          when: `aws.rules.reaches(${v.code}, ${to})`,
        };
      }
      default:
        return refuse(`the function ${e.fn}`);
    }
  };

  /** Rules in order. Whether the last always decides, so that nothing after it is reached. */
  const block = (
    rules: readonly any[],
    outer: Scope,
    indent: string,
  ): { lines: string[]; ends: boolean } => {
    const lines: string[] = [];
    for (const rule of rules) {
      const scope = new Map(outer);
      const tests: string[] = [];
      let never = false;
      for (const c of rule.conditions ?? []) {
        // What is set is there from here on.
        const at = c.fn === "isSet" ? c.argv[0]?.ref : undefined;
        if (at !== undefined && !c.assign) {
          const v = read(scope, at);
          if (isKnown(v)) {
            if (v.known === null) never = true;
          } else if (v.maybe) {
            const held = fresh(at);
            tests.push(`${v.code} is .Some(${held})`);
            scope.set(at, { kind: v.kind, code: held });
          } else if (v.when) {
            tests.push(v.when);
            scope.set(at, { kind: v.kind, code: v.code });
          }
          if (never) break;
          continue;
        }
        const v = evaluate({ ...c, assign: undefined }, scope);
        if (isKnown(v)) {
          if (v.known === null || v.known === false) {
            never = true;
            break;
          }
          if (c.assign) scope.set(c.assign, v);
          continue;
        }
        if (!c.assign) {
          if (v.kind !== "bool" || v.maybe) refuse(`the condition ${v.code}`);
          tests.push(v.code);
        } else if (v.maybe) {
          const held = fresh(c.assign);
          tests.push(`${v.code} is .Some(${held})`);
          scope.set(c.assign, { kind: v.kind, code: held });
        } else {
          if (v.when) tests.push(v.when);
          scope.set(c.assign, { kind: v.kind, code: v.code });
        }
      }
      if (never) continue;
      const inside = tests.length ? `${indent}    ` : indent;
      let body: string[];
      let decides = true;
      if (rule.rules) {
        // A tree whose conditions hold decides, whatever is in it.
        const inner = block(rule.rules, scope, inside);
        body = inner.ends
          ? inner.lines
          : [...inner.lines, `${inside}fail aws.rules.refused("no endpoint rule matches")`];
      } else if (rule.error !== undefined) {
        body = [`${inside}fail aws.rules.refused(${textOf(evaluate(rule.error, scope))})`];
      } else if (rule.endpoint) {
        body = [`${inside}return ${placeOf(rule.endpoint, scope)}`];
      } else {
        body = [];
        decides = false;
      }
      if (tests.length)
        lines.push(`${indent}if ${longest(tests).join(" && ")} {`, ...body, `${indent}}`);
      else {
        lines.push(...body);
        if (decides) return { lines, ends: true };
      }
    }
    return { lines, ends: false };
  };

  const placeOf = (end: any, scope: Scope): string => {
    const out = [`url: ${textOf(evaluate(end.url, scope))}`];
    const schemes: any[] = end.properties?.authSchemes ?? [];
    const first = schemes[0];
    if (first) {
      const text = (e: Expression) => textOf(evaluate(e, scope));
      if (first.signingName !== undefined)
        out.push(`signing_name: .Some(${text(first.signingName)})`);
      if (first.signingRegion !== undefined)
        out.push(`signing_region: .Some(${text(first.signingRegion)})`);
      if (first.name === "sigv4a" && !schemes.some((s) => s.name === "sigv4")) {
        const regions = first.signingRegionSet?.length ? first.signingRegionSet : ["*"];
        out.push(`regions: [${regions.map(text).join(", ")}]`);
      }
    }
    return `aws.rules.Place { ${out.join(", ")} }`;
  };

  const { lines, ends } = block(set.rules, top, "    ");
  const params = [...provided]
    .filter(([name]) => used.has(name))
    .map(([name, type]) => ({ name, type }));
  return {
    params,
    lines: [
      `priv fn place_of(${["at: str", ...params.map((p) => `${snake(p.name)}: Option<${p.type}>`)].join(", ")}) -> aws.rules.Place fails { distilled.InvalidInput } {`,
      ...(partitionOfRegion ? ["    let here = aws.rules.partition_of(at)"] : []),
      ...lines,
      ...(ends ? [] : ['    fail aws.rules.refused("no endpoint rule matches")']),
      "}",
    ],
  };
};

/** The name of a parameter in `endpoint_for`. */
export const ruleParamName = snake;
