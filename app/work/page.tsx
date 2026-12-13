import { Section, SectionHeading } from "@/components/site/Section";
import { ButtonLink, TextLink } from "@/components/site/Button";
import WatchButton from "@/components/work/WatchButton";
import ScreeningRoom from "@/components/ScreeningRoom";
import { orderedWork } from "@/components/studioData";
import { PROJECTS } from "@/content/work";

export const metadata = {
  title: { absolute: "Our Work | Linc Productions" },
  description: "Films, commercials and podcasts planned, shot and edited by the Linc Productions team.",
};

export default function WorkPage() {
  // Screening room: only real productions with a film (not the category placeholder cards).
  const films = orderedWork().filter((w) => w.video);
  return (
    <>
      <Section innerClassName="pb-12 md:pb-16">
        <SectionHeading as="h1">Our work, planned, shot and edited by our own team.</SectionHeading>
        <p className="mt-6 max-w-copy text-lg leading-relaxed text-paper/80">
          Each project below is real and published. We describe what it is and what we did, and we only name a client when
          they have approved it.
        </p>
      </Section>

      {PROJECTS.map((p, i) => (
        <Section key={p.slug} tone={i === 1 ? "raised" : "dark"} labelledBy={`p-${p.slug}`} innerClassName="py-16 md:py-24">
          <div className={`grid gap-10 lg:items-center lg:gap-14 ${i % 2 ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" : "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"}`}>
            <div className={i % 2 ? "lg:order-2" : ""}>
              <WatchButton video={p.media.video!} label={p.name} sizes="(min-width: 1024px) 58vw, 100vw" priority={i === 0} />
            </div>
            <div>
              <span className="section-no">{String(i + 1).padStart(2, "0")}</span>
              <h2 id={`p-${p.slug}`} className="mt-3 font-heading text-3xl text-paper md:text-4xl">{p.name}</h2>
              <dl className="mt-6 grid grid-cols-[7rem_1fr] gap-x-4 gap-y-2 text-sm">
                {p.client.value && (<><dt className="text-muted">Client</dt><dd className="text-paper">{p.client.value}</dd></>)}
                <dt className="text-muted">Category</dt><dd className="text-paper">{p.category}</dd>
                <dt className="text-muted">Our role</dt><dd className="text-paper">{p.role.value}</dd>
                {p.media.runtime && (<><dt className="text-muted">Runtime</dt><dd className="text-paper">{p.media.runtime}</dd></>)}
              </dl>
              <p className="mt-6 max-w-lg text-paper/80">{p.brief.value}</p>
            </div>
          </div>
        </Section>
      ))}

      <Section labelledBy="room-title" className="border-t border-line">
        <SectionHeading id="room-title">Watch them back to back.</SectionHeading>
        <div className="mt-12">
          <ScreeningRoom work={films} />
        </div>
      </Section>

      <Section tone="light" labelledBy="archive-title">
        <div className="grid gap-8 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end">
          <div>
            <h2 id="archive-title" className="max-w-2xl font-heading text-4xl text-ink md:text-5xl">The full archive has more of our design and web work.</h2>
            <TextLink href="/portfolio" className="mt-6 inline-block">Open the full archive</TextLink>
          </div>
          <div>
            <p className="text-ink/75">Want something like this for your brand?</p>
            <div className="mt-4"><ButtonLink href="/strategy" className="!bg-ink !text-paper hover:!bg-ink/85">Begin Executive Discovery</ButtonLink></div>
          </div>
        </div>
      </Section>
    </>
  );
}
