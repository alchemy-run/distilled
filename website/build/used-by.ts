/** Projects other than Alchemy are listed by hand in `data/used-by.json`. */

import { readFile } from "node:fs/promises";

export interface Consumer {
  readonly name: string;
  readonly url: string;
}

export const ALCHEMY: Consumer = { name: "Alchemy", url: "https://alchemy.run" };

const isConsumer = (value: unknown): value is Consumer =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Consumer).name === "string" &&
  typeof (value as Consumer).url === "string" &&
  URL.parse((value as Consumer).url)?.protocol === "https:";

export const readUsedBy = async (
  file: string,
): Promise<Record<string, ReadonlyArray<Consumer>>> => {
  const data = JSON.parse(await readFile(file, "utf8")) as Record<string, unknown>;
  const usedBy: Record<string, ReadonlyArray<Consumer>> = {};
  for (const [dir, list] of Object.entries(data)) {
    if (dir.startsWith("_")) continue;
    if (!Array.isArray(list) || !list.every(isConsumer)) {
      throw new Error(`${file}: "${dir}" must be a list of { name, url } with an https: url`);
    }
    usedBy[dir] = list;
  }
  return usedBy;
};
