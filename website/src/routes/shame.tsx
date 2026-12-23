import shame from "site:shame";
import { Seo } from "../components/layout/Seo.tsx";
import { Lights, SantaHat, Seasonal, Snow, SnowCap } from "../components/shame/Festive.tsx";
import { HonourList, Offenders } from "../components/shame/Offenders.tsx";
import { Method, Page, SectionHead } from "../components/ui/Section.tsx";
import { StatRow } from "../components/ui/Stats.tsx";
import { n } from "../lib/format.ts";
import { ALCHEMY_URL, REPO_URL } from "../lib/site.ts";

export default function Shame() {
  const totals = shame.totals;
  return (
    <>
      <Seo
        title="Wall of Shame — Distilled"
        description="Which cloud providers ship an API spec that needs the most fixing before AI can turn it into a working SDK. Ranked by patches per 100 operations."
        social="Providers ranked by how many patches their API spec needs before AI can generate a working SDK from it."
        path="/shame"
        card={shame.card}
        cardAlt={`Distilled Wall of Shame — ${n(totals.fixes)} spec fixes across ${n(totals.patched)} providers.`}
      />
      <Snow />
      <Lights />
      <Page glow="rose">
        <section
          class="max-w-[52rem] pt-[clamp(3rem,8vw,6rem)] pb-[clamp(2rem,4vw,3rem)]"
          aria-labelledby="shame-title"
        >
          <h1 id="shame-title" class="mb-5">
            <Seasonal
              xmas={
                <>
                  The{" "}
                  <span class="relative inline-block">
                    <SantaHat class="absolute -top-[0.42em] -left-[0.12em] z-1 w-[1.05em] -rotate-[10deg]" />
                    <em>Naughty</em>
                  </span>{" "}
                  &amp; <em class="xmas-nice">Nice</em> List
                </>
              }
              usual={<em>The Wall of Shame</em>}
            />
          </h1>
          <h2 id="shame-title" class="mb-5">
            If your api is on <Seasonal xmas="the naughty list" usual="this list" />:{" "}
            <strong>fix your spec</strong>
          </h2>
          <p class="mb-7 max-w-[34em] text-[clamp(1.05rem,1rem+0.35vw,1.2rem)] text-pretty text-fg-2">
            Every generated SDK: ours, the vendor's, the one you'd write; is only ever as good as
            the api spec its built from. Most of these specs aren't generated from the source and
            regularly drift from the actual implementation. We maintain a list of who we have to
            patch the most so we can hopefully pressure these providers to fix their source of
            truth.
          </p>
          <p class="mb-7 max-w-[34em] text-base text-pretty text-fg-3 [&_strong]:font-semibold [&_strong]:text-fg-2">
            Ranked by <strong>fixes per 100 operations</strong>, so a huge API isn't punished for
            being huge. Providers with no patches at all are{" "}
            <Seasonal xmas="on the nice list" usual="in the honour roll" /> below; A{" "}
            <strong>HUGE</strong> thank you to the providers we don't have to patch. Numbers come
            from <code>packages/*/patches</code> at build time.
          </p>
        </section>

        <div class="relative mb-[clamp(3rem,7vw,5rem)]">
          <SnowCap />
          <StatRow
            class="xmas-stats"
            stats={[
              { n: n(totals.fixes), label: "spec fixes carried" },
              { n: n(totals.files), label: "patch files" },
              {
                n: n(totals.patched),
                label: <Seasonal xmas="on the naughty list" usual="providers patched" />,
              },
              {
                n: n(totals.clean),
                label: <Seasonal xmas="on the nice list" usual="on the honour roll" />,
              },
            ]}
          />
        </div>

        <section id="honour" class="pb-[clamp(3rem,7vw,5rem)]" aria-labelledby="honour-title">
          <SectionHead
            eyebrow={<Seasonal xmas="The nice list" usual="Honour roll" />}
            id="honour-title"
            title={
              <>
                Zero patches, <em>and</em> used.
              </>
            }
          >
            Used by{" "}
            <a href={ALCHEMY_URL} rel="noopener">
              Alchemy
            </a>{" "}
            or another real project today <em>and</em> don't need their spec fixed. The API spec
            generated a working SDK as published; which is what a spec is supposed to do.
          </SectionHead>
          <HonourList
            items={shame.honour}
            nice
            empty="Nobody. Every package in use has needed at least one spec fix. The bar is here; nobody has cleared it yet."
          />
        </section>

        <section id="board" class="pb-[clamp(3rem,7vw,5rem)]" aria-labelledby="board-title">
          <SectionHead
            eyebrow={<Seasonal xmas="The naughty list" usual="Worst offenders" />}
            id="board-title"
            title={
              <>
                <Seasonal xmas="Most coal" usual="Most patched" />, per 100 operations.
              </>
            }
          />
          <Offenders offenders={shame.offenders} />
        </section>

        <section class="pb-[clamp(3rem,7vw,5rem)]" aria-labelledby="unproven-title">
          <SectionHead
            eyebrow={<Seasonal xmas="Still checking it twice" usual="Not yet exercised" />}
            id="unproven-title"
            title={
              <>
                Zero patches, zero <em class="text-fg-3">evidence</em>.
              </>
            }
          >
            {shame.unproven.length} {shame.honour.length > 0 ? "more " : ""}
            providers have no patches, but no consumer has leaned on them yet. A clean sheet here
            means <em>untested</em>, not <em>correct</em> — they move up once something real depends
            on them.
          </SectionHead>
          <HonourList items={shame.unproven} muted />
        </section>

        <Method id="method" title="Method — how this is counted">
          <li>
            A <strong>fix</strong> is one{" "}
            <a href="https://jsonpatch.com" rel="noopener">
              JSON Patch
            </a>{" "}
            operation (<code>add</code>, <code>replace</code>, <code>remove</code>,{" "}
            <code>move</code>, …) in a file under <code>packages/&lt;provider&gt;/patches/</code>.
            For AWS, whose patches are declarative, each named operation, structure or error entry
            counts as one.
          </li>
          <li>
            An <strong>operation</strong> is one generated SDK call — an exported{" "}
            <code>OperationMethod</code> in <code>src/services/</code>.
          </li>
          <li>
            Patches are how an SDK is kept correct without editing generated code; they survive
            regeneration. A high count says something about the spec, not the provider's API.
          </li>
          <li>
            <strong>Used by</strong> names each project that depends on the package. For{" "}
            <a href={ALCHEMY_URL} rel="noopener">
              Alchemy
            </a>{" "}
            it is read from Alchemy's <code>package.json</code> on <code>main</code> at build time
            (checked {shame.alchemy.checked}
            {shame.alchemy.source === "fallback" ? ", cached" : ""}); other projects are listed in{" "}
            <code>website/build/data/used-by.json</code>. Zero patches on a package nobody consumes
            is not counted as clean.
          </li>
          <li>
            Think a count is wrong? Open an issue in{" "}
            <a href={REPO_URL} rel="noopener">
              alchemy-run/distilled
            </a>
            . When a provider fixes its spec upstream, the patch goes away.
          </li>
        </Method>
      </Page>
    </>
  );
}
