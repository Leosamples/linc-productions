import { Section, SectionHeading } from "@/components/site/Section";
import { ButtonLink, TextLink } from "@/components/site/Button";
import { PILLARS, PILLARS_TOGETHER } from "@/content/pillars";

export const metadata = {
  title: { absolute: "What We Build | Linc Productions" },
  description: "Brand Systems, Content Systems, Growth Systems and Production: the four connected parts of the work Linc Productions does.",
};

export default function WhatWeBuildPage() {
  return (
    <>
      <Section innerClassName="pb-12 md:pb-16">
        <SectionHeading as="h1">Four systems that work best when one team builds them together.</SectionHeading>
        <p className="mt-6 max-w-copy text-lg leading-relaxed text-paper/80">
          Every project we take on sits in one or more of these. You can start with any of them on its own.
        </p>
        <nav aria-label="Pillars" className="mt-10">
          <ul className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
            {PILLARS.map((p) => (
              <li key={p.slug}><TextLink href={`#${p.slug}`}>{p.no} {p.title}</TextLink></li>
            ))}
          </ul>
        </nav>
      </Section>

      {PILLARS.map((p, i) => (
        <section key={p.slug} id={p.slug} aria-labelledby={`${p.slug}-t`} className={`scroll-mt-24 border-t border-line ${i % 2 ? "bg-raised" : "bg-ink"}`}>
          <div className="container-edit grid gap-10 py-20 md:py-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
            <div>
              <div className="lg:sticky lg:top-32">
                <span className="section-no">{p.no}</span>
                <h2 id={`${p.slug}-t`} className="mt-3 font-heading text-4xl text-paper md:text-5xl">{p.title}</h2>
                <p className="mt-5 max-w-sm text-paper/80">{p.summary}</p>
              </div>
            </div>
            <dl className="divide-y divide-line border-y border-line">
              <div className="grid gap-2 py-7 md:grid-cols-[11rem_1fr]">
                <dt className="label">Purpose</dt>
                <dd className="text-paper/85">{p.purpose}</dd>
              </div>
              <div className="grid gap-2 py-7 md:grid-cols-[11rem_1fr]">
                <dt className="label">Capabilities</dt>
                <dd><ul className="space-y-1 text-paper/85">{p.capabilities.map((c) => <li key={c}>{c}</li>)}</ul></dd>
              </div>
              <div className="grid gap-2 py-7 md:grid-cols-[11rem_1fr]">
                <dt className="label">Deliverables</dt>
                <dd><ul className="space-y-1 text-paper/85">{p.deliverables.map((c) => <li key={c}>{c}</li>)}</ul></dd>
              </div>
              <div className="grid gap-2 py-7 md:grid-cols-[11rem_1fr]">
                <dt className="label">What you get</dt>
                <dd className="text-paper/85">{p.value}</dd>
              </div>
            </dl>
          </div>
        </section>
      ))}

      <Section tone="light" labelledBy="together-title">
        <SectionHeading id="together-title">How the four reinforce each other.</SectionHeading>
        <p className="mt-6 max-w-3xl text-lg leading-relaxed text-ink/80">{PILLARS_TOGETHER}</p>
      </Section>

      <Section labelledBy="routes-title">
        <h2 id="routes-title" className="sr-only">Two ways to work with us</h2>
        <div className="grid gap-12 md:grid-cols-2">
          <div>
            <h3 className="font-heading text-3xl text-paper">An ongoing partnership</h3>
            <p className="mt-4 max-w-md text-paper/80">All four systems, planned and run together over time.</p>
            <div className="mt-7"><ButtonLink href="/partnerships">Explore a partnership</ButtonLink></div>
          </div>
          <div className="border-t border-line pt-10 md:border-l md:border-t-0 md:pl-12 md:pt-0">
            <h3 className="font-heading text-3xl text-paper">A focused project</h3>
            <p className="mt-4 max-w-md text-paper/80">One film, one website or one brand identity. No retainer needed.</p>
            <div className="mt-7"><ButtonLink href="mailto:info@lincproductions.com?subject=Project%20inquiry" variant="secondary">Email a project inquiry</ButtonLink></div>
          </div>
        </div>
      </Section>
    </>
  );
}
