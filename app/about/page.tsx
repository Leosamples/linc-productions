import Image from "next/image";
import { Section, SectionHeading } from "@/components/site/Section";
import { ButtonLink } from "@/components/site/Button";
import { ABOUT } from "@/content/about";
import { DISCOVERY } from "@/content/site";

export const metadata = {
  title: { absolute: "About | Linc Productions" },
  description: "Linc Productions LLC is a strategic creative company working in brand strategy, cinematic storytelling and digital experiences.",
};

export default function AboutPage() {
  return (
    <>
      <Section innerClassName="pb-16 md:pb-20">
        <p className="label text-paper/70">Our studio</p>
        <SectionHeading as="h1" className="mt-5">{ABOUT.headline}</SectionHeading>
        <p className="mt-7 max-w-2xl text-lg leading-relaxed text-paper/80 md:text-xl">{ABOUT.intro}</p>
      </Section>

      {/* Already-published production still (from our own podcast production). */}
      <div className="bg-ink">
        <div className="container-edit">
          <div className="relative aspect-video overflow-hidden rounded-xl border border-line">
            <Image src="/video/studio/podcast-v2-poster.jpg" alt="A guest speaking on a styled podcast set, from a Linc Productions video podcast." fill sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover" />
          </div>
        </div>
      </div>

      <Section labelledBy="studio-title">
        <h2 id="studio-title" className="sr-only">What we believe</h2>
        <ol className="border-t border-line">
          {ABOUT.sections.map((s, i) => (
            <li key={s.title} className="grid gap-3 border-b border-line py-10 md:grid-cols-[4rem_minmax(0,18rem)_1fr] md:gap-8">
              <span className="section-no">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="font-heading text-2xl text-paper">{s.title}</h3>
              <p className="max-w-xl text-paper/80">{s.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {ABOUT.bio && (
        <Section tone="raised" labelledBy="founder-title">
          <SectionHeading id="founder-title">The founder</SectionHeading>
          <p className="mt-6 max-w-copy text-lg leading-relaxed text-paper/80">{ABOUT.bio}</p>
        </Section>
      )}

      <Section tone="light" labelledBy="next-title">
        <div className="grid gap-8 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end">
          <div>
            <h2 id="next-title" className="max-w-2xl font-heading text-4xl text-ink md:text-5xl">Tell us where you want to go next.</h2>
            <p className="mt-5 text-sm text-ink/70">{ABOUT.legal}</p>
          </div>
          <div><ButtonLink href={DISCOVERY.href} className="!bg-ink !text-paper hover:!bg-ink/85">Begin Executive Discovery</ButtonLink></div>
        </div>
      </Section>
    </>
  );
}
