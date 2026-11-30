import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import {
  extractItems,
  extractArrayItems,
  nextLink,
  paginateCursor,
  paginateKeyset,
  paginatePageNumber,
  paginateToken,
  type PaginatedTrait,
} from "../src/pagination.ts";

describe("page-number pagination without an output token", () => {
  const trait = { mode: "page", inputToken: "page", items: "items" } as const;

  test("continues through short pages, preserving page size and the starting page", async () => {
    const requests: Array<{ page: number; per_page: number }> = [];
    const stream = paginatePageNumber(
      (input: { page: number; per_page: number }) =>
        Effect.sync(() => {
          requests.push(input);
          return { items: input.page === 3 ? [1, 2] : input.page === 4 ? [3] : [] };
        }),
      { page: 3, per_page: 2 },
      trait,
    );
    expect(await Effect.runPromise(collect(extractItems(stream, "items")))).toEqual([1, 2, 3]);
    expect(requests).toEqual([3, 4, 5].map((page) => ({ page, per_page: 2 })));
  });

  test("stops before emitting a repeated collection even when page metadata changes", async () => {
    const requests: number[] = [];
    const stream = paginatePageNumber(
      (input: { page?: number }) =>
        Effect.sync(() => {
          const page = input.page ?? 1;
          requests.push(page);
          return { items: [{ id: "same" }], page };
        }),
      {},
      trait,
    );
    const items = extractItems(stream, "items");
    expect(await Effect.runPromise(collect(Stream.take(items, 3)))).toEqual([{ id: "same" }]);
    expect(requests).toEqual([1, 2]);
    // History belongs to this run, not the reusable stream.
    expect(await Effect.runPromise(collect(Stream.take(items, 3)))).toEqual([{ id: "same" }]);
    expect(requests).toEqual([1, 2, 1, 2]);
  });

  test("uses the existing nested path and item extraction utilities", async () => {
    const input = { pagination: { page: 0, per_page: 2 }, filter: "active" };
    const requests: Array<typeof input> = [];
    const stream = paginatePageNumber(
      (request: typeof input) =>
        Effect.sync(() => {
          requests.push(request);
          const page = request.pagination.page;
          return { result: { edges: page < 2 ? [{ node: page }] : [] } };
        }),
      input,
      { ...trait, inputToken: "pagination.page", items: "result.edges.node" },
    );
    expect(await Effect.runPromise(collect(extractItems(stream, "result.edges.node")))).toEqual([
      0, 1,
    ]);
    expect(requests).toEqual(
      [0, 1, 2].map((page) => ({ ...input, pagination: { page, per_page: 2 } })),
    );
    expect(input.pagination.page).toBe(0);
  });

  test("handles bare response arrays", async () => {
    const stream = paginatePageNumber(
      (input: { page?: number }) => Effect.succeed((input.page ?? 1) === 1 ? [1, 2] : []),
      {},
      { ...trait, items: "body" },
    );
    expect(await Effect.runPromise(collect(extractArrayItems(stream)))).toEqual([1, 2]);
  });
});

const pagination: PaginatedTrait = {
  mode: "cursor",
  inputToken: "cursor",
  outputToken: "pagination.cursor",
  items: "items",
  pageSize: "limit",
};

type Page = {
  items?: number[];
  pagination?: { cursor?: string | null };
};

type Scenario = {
  name: string;
  start?: string;
  pages: Page[];
  cursors: Array<string | undefined>;
};

const scenarios: Scenario[] = [
  {
    name: "advances normally until the cursor is omitted",
    pages: [
      { items: [1], pagination: { cursor: "a" } },
      { items: [2], pagination: { cursor: "b" } },
      { items: [3] },
    ],
    cursors: [undefined, "a", "b"],
  },
  ...([null, ""] as const).map((cursor) => ({
    name: `terminates on ${JSON.stringify(cursor)}`,
    pages: [
      { items: [1], pagination: { cursor: "a" } },
      { items: [2], pagination: { cursor } },
    ],
    cursors: [undefined, "a"],
  })),
  {
    name: "terminates on an empty page echoing the requested cursor",
    pages: [
      { items: [1], pagination: { cursor: "a" } },
      { items: [], pagination: { cursor: "a" } },
    ],
    cursors: [undefined, "a"],
  },
  {
    name: "emits a nonempty page before stopping on a repeated cursor",
    pages: [
      { items: [1], pagination: { cursor: "a" } },
      { items: [2], pagination: { cursor: "a" } },
    ],
    cursors: [undefined, "a"],
  },
  {
    name: "terminates when the first response echoes the initial cursor",
    start: "initial",
    pages: [{ items: [1], pagination: { cursor: "initial" } }],
    cursors: ["initial"],
  },
  {
    name: "terminates a multi-cursor cycle",
    pages: [
      { items: [1], pagination: { cursor: "a" } },
      { items: [2], pagination: { cursor: "b" } },
      { items: [3], pagination: { cursor: "a" } },
    ],
    cursors: [undefined, "a", "b"],
  },
  {
    name: "terminates a cycle returning to the initial cursor",
    start: "initial",
    pages: [
      { items: [1], pagination: { cursor: "a" } },
      { items: [2], pagination: { cursor: "initial" } },
    ],
    cursors: ["initial", "a"],
  },
  {
    name: "preserves empty and sparse pages whose cursors advance",
    pages: [
      { items: [], pagination: { cursor: "a" } },
      { pagination: { cursor: "b" } },
      { items: [1], pagination: { cursor: "c" } },
      { items: [], pagination: { cursor: "d" } },
      { items: [2] },
    ],
    cursors: [undefined, "a", "b", "c", "d"],
  },
];

const fixture = ({ pages, start }: Scenario) => {
  const requests: Array<{ cursor?: string; limit: number }> = [];
  const input = { ...(start === undefined ? {} : { cursor: start }), limit: 1 };
  const stream = paginateCursor(
    (request) =>
      Effect.sync(() => {
        const page = pages[requests.length];
        requests.push(request);
        if (!page) throw new Error("Paginator made an unexpected extra request");
        return page;
      }),
    input,
    pagination,
  );
  return { stream, requests, input };
};

const collect = <A>(stream: Stream.Stream<A>) =>
  Stream.runCollect(stream).pipe(Effect.timeout("1 second"));

describe("cursor pagination", () => {
  test.each(scenarios)("$name", (scenario) =>
    Effect.runPromise(
      Effect.gen(function* () {
        const { stream, requests, input } = fixture(scenario);
        const pages = yield* collect(stream);
        expect(Array.from(pages)).toEqual(scenario.pages);
        expect(requests.map((request) => request.cursor)).toEqual(scenario.cursors);
        expect(requests.every((request) => request.limit === 1)).toBe(true);
        expect(input.cursor).toBe(scenario.start);
      }),
    ),
  );

  test.each(scenarios)("item extraction: $name", (scenario) =>
    Effect.runPromise(
      Effect.gen(function* () {
        const { stream, requests } = fixture(scenario);
        const items = yield* collect(extractItems<Page, number, never, never>(stream, "items"));
        expect(Array.from(items)).toEqual(scenario.pages.flatMap((page) => page.items ?? []));
        expect(requests.map((request) => request.cursor)).toEqual(scenario.cursors);
      }),
    ),
  );

  test("extracts every item from a large page in order", () =>
    Effect.runPromise(
      Effect.gen(function* () {
        const items = Array.from({ length: 200_000 }, (_, index) => index);
        const stream = Stream.make({ items });
        const result = yield* collect(extractItems<Page, number, never, never>(stream, "items"));
        expect(Array.from(result)).toEqual(items);
      }),
    ));

  test("cursor history is isolated across repeated and concurrent stream runs", () =>
    Effect.runPromise(
      Effect.gen(function* () {
        let calls = 0;
        const pages: Page[] = [
          { items: [1], pagination: { cursor: "a" } },
          { items: [2], pagination: { cursor: "b" } },
          { items: [], pagination: { cursor: "b" } },
        ];
        const stream = paginateCursor(
          (input: { cursor?: string }) =>
            Effect.sync(() => {
              if (++calls > 12) throw new Error("Paginator exceeded the request bound");
              return pages[input.cursor === "a" ? 1 : input.cursor === "b" ? 2 : 0]!;
            }),
          {},
          pagination,
        );
        expect(Array.from(yield* collect(stream))).toEqual(pages);
        expect(Array.from(yield* collect(stream))).toEqual(pages);
        const concurrent = yield* Effect.all([collect(stream), collect(stream)], {
          concurrency: "unbounded",
        });
        expect(concurrent.map((result) => Array.from(result))).toEqual([pages, pages]);
        expect(calls).toBe(12);
      }),
    ));
});

describe("token pagination", () => {
  // CloudWatch Logs GetLogEvents: empty pages advance, and the end of the
  // stream echoes the token that was sent.
  test("follows advancing empty pages and stops when the token repeats", () =>
    Effect.runPromise(
      Effect.gen(function* () {
        const pages = [
          { events: [], nextForwardToken: "a" },
          { events: [1], nextForwardToken: "b" },
          { events: [], nextForwardToken: "b" },
        ];
        const sent: unknown[] = [];
        const stream = paginateToken(
          (input: { nextToken?: string }) =>
            Effect.sync(() => {
              const page = pages[sent.length];
              sent.push(input.nextToken);
              if (!page) throw new Error("Paginator made an unexpected extra request");
              return page;
            }),
          {},
          { inputToken: "nextToken", outputToken: "nextForwardToken", items: "events" },
        );
        expect(Array.from(yield* collect(stream))).toEqual(pages);
        expect(sent).toEqual([undefined, "a", "b"]);
      }),
    ));
});

describe("nextLink", () => {
  test("finds rel=next among several links", () => {
    expect(
      nextLink(
        '<https://api.github.com/repositories/1/issues?page=2>; rel="next", <https://api.github.com/repositories/1/issues?page=5>; rel="last"',
      ),
    ).toBe("https://api.github.com/repositories/1/issues?page=2");
  });

  test("reads space-separated and unquoted rel values", () => {
    expect(nextLink('<https://x.test/a?after=c1>; rel="next last"')).toBe(
      "https://x.test/a?after=c1",
    );
    expect(nextLink("<https://x.test/a?after=c1>;rel=next")).toBe("https://x.test/a?after=c1");
  });

  test("is undefined without a next link", () => {
    expect(nextLink('<https://x.test/a?page=1>; rel="first"')).toBeUndefined();
    expect(nextLink(undefined)).toBeUndefined();
  });
});

describe("keyset pagination", () => {
  const keyset: PaginatedTrait = {
    mode: "keyset",
    inputToken: "pagination.createdBefore",
    outputToken: "createdAt",
    items: "dicts",
    pageSize: "pagination.maxObjects",
  };
  // Newest first, as Modal lists objects.
  const all = [50, 40, 30, 20, 10].map((createdAt) => ({ name: `d${createdAt}`, createdAt }));

  const list =
    (requests: unknown[]) =>
    (input: {
      environmentName: string;
      pagination?: { maxObjects?: number; createdBefore?: number };
    }) =>
      Effect.sync(() => {
        requests.push(input);
        const before = input.pagination?.createdBefore ?? Infinity;
        const max = input.pagination?.maxObjects ?? 100;
        return { dicts: all.filter((d) => d.createdAt < before).slice(0, max) };
      });

  test("starts each page after the last item's key, in the nested input member", async () => {
    const requests: unknown[] = [];
    const names = await Effect.runPromise(
      Stream.runCollect(
        extractItems(
          paginateKeyset(
            list(requests),
            { environmentName: "main", pagination: { maxObjects: 2 } },
            keyset,
          ),
          "dicts",
        ),
      ),
    );
    expect(Array.from(names as Iterable<{ name: string }>).map((d) => d.name)).toEqual([
      "d50",
      "d40",
      "d30",
      "d20",
      "d10",
    ]);
    expect(requests).toEqual([
      { environmentName: "main", pagination: { maxObjects: 2 } },
      { environmentName: "main", pagination: { maxObjects: 2, createdBefore: 40 } },
      { environmentName: "main", pagination: { maxObjects: 2, createdBefore: 20 } },
    ]);
  });

  test("without a page size, ends on an empty page", async () => {
    const requests: unknown[] = [];
    await Effect.runPromise(
      Stream.runDrain(paginateKeyset(list(requests), { environmentName: "main" }, keyset)),
    );
    expect(requests).toEqual([
      { environmentName: "main" },
      { environmentName: "main", pagination: { createdBefore: 10 } },
    ]);
  });
});
