import { For, type JSX } from "solid-js";
import "./festive.css";

/** Both texts are prerendered; `data-xmas` on `<html>` picks the visible one. */
export const Seasonal = (props: { xmas: JSX.Element; usual: JSX.Element }) => (
  <>
    <span class="xmas-on">{props.xmas}</span>
    <span class="xmas-off">{props.usual}</span>
  </>
);

export const SantaHat = (props: { class?: string }) => (
  <svg
    class={`xmas-on pointer-events-none ${props.class ?? ""}`}
    viewBox="0 0 124 84"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M17 64C20 38 38 11 66 8c25-3 43 14 47 41-9-12-20-15-29-11 6 9 9 17 10 26Z"
      fill="#d42a35"
    />
    <path d="M84 38c-7-9-16-14-27-15 13 6 22 19 25 41h12c-1-9-4-17-10-26Z" fill="#a81c28" />
    <path
      d="M12 62c5-5 11-3 15-5 6-3 11 1 17-1 7-2 12 1 18 0 7-2 12 1 18 0 6-1 11 1 15 5 6 5 5 14-1 17-5 3-11 1-16 2-7 2-12-1-18 0-7 2-12-1-18 0-6 1-11 1-16-1-6 1-12 1-15-3-4-4-3-11 1-14Z"
      fill="#fdfaf5"
      stroke="#c9c2ba"
      stroke-width="1.2"
    />
    <circle cx="112" cy="53" r="10.5" fill="#fdfaf5" stroke="#c9c2ba" stroke-width="1.2" />
  </svg>
);

/** One to five lumps, relative to the worst offender. */
export const Coal = (props: { share: number }) => {
  const lumps = Math.max(1, Math.ceil(Math.sqrt(props.share) * 5));
  return (
    <span
      class="xmas-on xmas-coal"
      style={{ width: `${lumps * 1.25}rem` }}
      role="img"
      aria-label={`${lumps} of 5 lumps of coal`}
    />
  );
};

const scatter = (i: number, salt: number) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const FLAKES = Array.from({ length: 70 }, (_, i) => ({
  left: scatter(i, 1) * 100,
  size: 2 + Math.round(scatter(i, 2) * 4),
  duration: 12 + Math.round(scatter(i, 3) * 14),
  delay: -scatter(i, 4) * 26,
}));

export const Snow = () => (
  <div class="xmas-on xmas-snow" aria-hidden="true">
    <For each={FLAKES}>
      {(f) => (
        <i
          style={{
            left: `${f.left.toFixed(1)}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            "animation-duration": `${f.duration}s`,
            "animation-delay": `${f.delay.toFixed(1)}s`,
          }}
        />
      )}
    </For>
  </div>
);

const BULBS = ["#ff4d4d", "#ffc94d", "#3fcf7f", "#5aa9ff"];

export const Lights = () => (
  <div class="xmas-on xmas-lights" aria-hidden="true">
    <For each={Array.from({ length: 40 }, (_, i) => i)}>
      {(i) => (
        <svg viewBox="0 0 72 44" style={{ "--bulb": BULBS[i % BULBS.length] }}>
          <path d="M0 2Q36 26 72 2" fill="none" stroke="var(--line-2)" stroke-width="2" />
          <rect x="32.5" y="12" width="7" height="7" rx="1.5" fill="var(--line-2)" />
          <path
            class="xmas-bulb"
            style={{ "animation-delay": `${(i % 4) * -0.6}s` }}
            d="M36 18c6 0 8 5 7 10-1 6-4 9-7 12-3-3-6-6-7-12-1-5 1-10 7-10Z"
          />
        </svg>
      )}
    </For>
  </div>
);

/** Settled snow along the top edge of a panel; the parent is `relative`. */
export const SnowCap = () => (
  <svg class="xmas-on xmas-cap" viewBox="0 0 1200 34" preserveAspectRatio="none" aria-hidden="true">
    <path d="M4 14C60 2 130 8 210 5s150 5 240 1 160 5 250 1 170 4 260 1 150-2 236 6c6 6 2 14-8 13-24-3-30 8-52 7s-24-12-50-11-34 14-62 12-30-14-66-13-40 9-72 8-38-10-76-9-36 16-64 15-32-15-70-14-44 8-78 7-34-9-70-8-34 13-62 12-32-13-68-12-40 10-70 9-34-10-66-9-34 14-60 13-30-14-58-13-34 8-58 7S14 26 6 24C0 22 0 17 4 14Z" />
  </svg>
);
