import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import { expect, test } from "vitest";
import { paginateNextLink } from "../src/pagination.ts";

const trait = {
  mode: "cursor",
  inputToken: "cursor",
  outputToken: "links.next",
  items: "data",
} as const;

/** Page through `reply` and return the cursor of each request. */
const cursors = async (reply: (cursor: string | undefined) => unknown) => {
  const seen: Array<string | undefined> = [];
  await paginateNextLink(
    (input: any) =>
      Effect.sync(() => {
        expect(input.limit).toBe(1);
        seen.push(input.cursor);
        return reply(input.cursor);
      }) as any,
    { limit: 1 } as any,
    trait as any,
  ).pipe(Stream.take(10), Stream.runDrain, Effect.runPromise as any);
  return seen;
};

const next = (cursor: string) => `https://elsewhere.invalid/v1/apps?limit=1&cursor=${cursor}`;

test("sends the cursor of links.next until there is none", async () => {
  const pages: Record<string, string | undefined> = { first: "B", B: "C" };
  expect(
    await cursors((cursor) => {
      const to = pages[cursor ?? "first"];
      return { data: [1], links: to === undefined ? {} : { next: next(to) } };
    }),
  ).toEqual([undefined, "B", "C"]);
});

test("stops when links.next repeats the cursor it was given", async () => {
  expect(await cursors(() => ({ data: [1], links: { next: next("A") } }))).toEqual([
    undefined,
    "A",
  ]);
});

test("stops at an empty page that still links to a next one", async () => {
  expect(
    await cursors((cursor) => ({
      data: cursor === undefined ? [1] : [],
      links: { next: next(`${cursor ?? ""}x`) },
    })),
  ).toEqual([undefined, "x"]);
});
