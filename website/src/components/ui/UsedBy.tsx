import { For } from "solid-js";
import type { Consumer } from "../../../build/used-by.ts";

export const UsedByLinks = (props: { usedBy: ReadonlyArray<Consumer> }) => (
  <For each={props.usedBy}>
    {(c, i) => (
      <>
        {i() > 0 ? ", " : ""}
        <a href={c.url} rel="noopener">
          {c.name}
        </a>
      </>
    )}
  </For>
);

export const UsedBadges = (props: { usedBy: ReadonlyArray<Consumer> }) => (
  <For each={props.usedBy}>
    {(c) => (
      <a
        class="rounded-full border border-[color-mix(in_oklab,var(--teal)_55%,var(--line-2))] px-2 py-[0.14rem] font-mono text-[0.66rem] tracking-[0.06em] whitespace-nowrap text-teal uppercase hover:no-underline"
        href={c.url}
        rel="noopener"
      >
        used by {c.name}
      </a>
    )}
  </For>
);
