import Link from "next/link";
import EarthHero from "@/components/earth/EarthHero";
import FeaturedWork from "@/components/work/FeaturedWork";
import ProductionChapter from "@/components/chapters/ProductionChapter";
import Reveal from "@/components/Reveal";
import { Section, SectionHeading } from "@/components/site/Section";
import { ButtonLink, TextLink } from "@/components/site/Button";
import { APPROACH } from "@/content/home";
import { PILLARS } from "@/content/pillars";
import { DISCOVERY } from "@/content/site";

export const metadata = {
  title: { absolute: "Linc Productions | Brand strategy, film and digital experiences" },
  description:
    "Linc Productions is a strategic creative company. We work with founders, executives and brands on brand systems, content, websites and cinematic production.",
};

export default function HomePage() {
  return (
    <>
      {/* A. Hero: Earth as the environment, three scroll scenes (V2 first delivery) */}
      <EarthHero />

      {/* B. Featured work as film premieres (V2 first delivery) */}
      <FeaturedWork />

      {/* Sample service chapter (V2 first delivery). The other three chapters arrive in delivery 2. */}
      <ProductionChapter />

      {/* C. What we build: the four pillars (the page's one card grid) */}
      <Section tone="raised" labelledBy="build-title">
        <SectionHeading id="build-title" number="02">Four connected systems behind a stronger presence.</SectionHeading>
        <ul className="mt-14 grid gap-4 md:grid-cols-2">
          {PILLARS.map((p) => (
            <li key={p.slug} className="rounded-xl border border-line bg-ink p-7 md:p-9">
              <span className="section-no">{p.no}</span>
              <h3 className="mt-3 font-heading text-2xl text-paper">{p.title}</h3>
              <p className="mt-3 max-w-md text-paper/80">{p.summary}</p>
              <TextLink href={`/what-we-build#${p.slug}`} className="mt-5 inline-block text-sm">About {p.title}</TextLink>
            </li>
          ))}
        </ul>
      </Section>

      {/* D. Our approach: light section, sticky heading */}
      <Section tone="light" labelledBy="approach-title">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <div>
            <div className="lg:sticky lg:top-32">
              <SectionHeading id="approach-title" number="03">Strategy, story, systems and execution, held by one team.</SectionHeading>
              <p className="mt-6 max-w-sm text-ink/75">The thinking comes first, and the same people carry it all the way to the finished work.</p>
            </div>
          </div>
          <ol className="border-t border-ink/15">
            {APPROACH.map((s, i) => (
              <li key={s.title} className="grid gap-2 border-b border-ink/15 py-8 md:grid-cols-[4rem_1fr]">
                <span className="section-no">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="font-heading text-2xl text-ink">{s.title}</h3>
                  <p className="mt-2 max-w-lg text-ink/75">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      {/* E. Executive partnerships: single statement */}
      <Section labelledBy="partner-title">
        <Reveal>
          <p className="label text-paper/70">Executive partnerships</p>
          <h2 id="partner-title" className="mt-5 max-w-4xl font-heading text-4xl leading-[1.05] text-paper md:text-6xl">
            For leaders who want one creative partner for the long run, not a string of separate vendors.
          </h2>
          <p className="mt-7 max-w-copy text-paper/80">
            An ongoing partnership keeps strategy, content, production and your website moving together month after month,
            so each new piece builds on the last instead of starting over.
          </p>
          <div className="mt-10">
            <ButtonLink href="/partnerships">Explore a partnership</ButtonLink>
          </div>
        </Reveal>
      </Section>

      {/* F. Linc OS: short and truthful */}
      <Section tone="raised" labelledBy="os-title">
        <div className="grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-end">
          <SectionHeading id="os-title" number="04">Linc OS is the private workspace our clients sign in to.</SectionHeading>
          <div>
            <p className="max-w-copy text-paper/80">
              It is not a product we sell. Each client gets a private space with their phased roadmap, the objectives behind
              each phase and a shared task list, with more added as we build it.
            </p>
            <TextLink href="/linc-os" className="mt-6 inline-block text-sm">How Linc OS works</TextLink>
          </div>
        </div>
      </Section>

      {/* G. Final call to action */}
      <Section labelledBy="cta-title" className="border-t border-line">
        <div className="grid gap-12 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end">
          <div>
            <h2 id="cta-title" className="max-w-2xl font-heading text-4xl text-paper md:text-5xl">Start with an Executive Discovery.</h2>
            <p className="mt-6 max-w-copy text-paper/80">
              Six short questions about where you are and where you want to go. We read every answer and reply personally.
            </p>
            <div className="mt-9">
              <ButtonLink href={DISCOVERY.href}>Begin Executive Discovery</ButtonLink>
            </div>
          </div>
          <div className="border-t border-line pt-6 md:border-l md:border-t-0 md:pl-10 md:pt-0">
            <h3 className="font-heading text-xl text-paper">Have a single project in mind?</h3>
            <p className="mt-3 text-sm text-paper/75">
              A film, a podcast or a website does not need a partnership. Tell us about it and we will reply with next steps.
            </p>
            <Link href="mailto:info@lincproductions.com?subject=Project%20inquiry" className="tap focus-ring mt-4 inline-block rounded-sm text-sm text-link underline underline-offset-4">
              info@lincproductions.com
            </Link>
          </div>
        </div>
      </Section>
    </>
  );
}
