import { Section, SectionHeading } from "@/components/site/Section";
import { ButtonLink } from "@/components/site/Button";
import { INVESTMENT, PARTNERSHIP as P } from "@/content/partnerships";
import { DISCOVERY } from "@/content/site";

export const metadata = {
  title: { absolute: "Executive Partnerships | Linc Productions" },
  description: "An ongoing strategic and creative partnership with Linc Productions for founders, executives and brands.",
};

export default function PartnershipsPage() {
  const blocks = [P.forWho, P.improves, P.role, P.rhythm];
  return (
    <>
      <Section innerClassName="pb-16 md:pb-20">
        <p className="label text-paper/70">Executive partnerships</p>
        <SectionHeading as="h1" className="mt-5">{P.headline}</SectionHeading>
        <p className="mt-6 max-w-copy text-lg leading-relaxed text-paper/80">{P.intro}</p>
        <div className="mt-10"><ButtonLink href={DISCOVERY.href}>Begin Executive Discovery</ButtonLink></div>
      </Section>

      <Section tone="raised" labelledBy="detail-title">
        <h2 id="detail-title" className="sr-only">What a partnership involves</h2>
        <ol className="border-t border-line">
          {blocks.map((b, i) => (
            <li key={b.title} className="grid gap-3 border-b border-line py-10 md:grid-cols-[4rem_minmax(0,18rem)_1fr] md:gap-8">
              <span className="section-no">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="font-heading text-2xl text-paper">{b.title}</h3>
              <p className="max-w-xl text-paper/80">{b.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section tone="light" labelledBy="invest-title">
        <div className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-baseline">
          <h2 id="invest-title" className="font-heading text-4xl text-ink md:text-5xl">Investment</h2>
          <p className="font-heading text-3xl text-ink md:text-4xl">Executive partnerships {INVESTMENT.charAt(0).toLowerCase() + INVESTMENT.slice(1)}</p>
        </div>
      </Section>

      <Section labelledBy="fit-title">
        <div className="grid gap-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end">
          <div>
            <h2 id="fit-title" className="font-heading text-4xl text-paper md:text-5xl">{P.fit.title}</h2>
            <p className="mt-5 max-w-copy text-paper/80">{P.fit.body}</p>
            <div className="mt-8"><ButtonLink href={DISCOVERY.href}>Begin Executive Discovery</ButtonLink></div>
          </div>
          <p className="border-t border-line pt-6 text-sm text-paper/75 md:border-l md:border-t-0 md:pl-10 md:pt-0">
            Only need one film, website or identity? A focused project does not require a partnership.{" "}
            <a className="tap focus-ring rounded-sm text-link underline underline-offset-4" href="mailto:info@lincproductions.com?subject=Project%20inquiry">Email a project inquiry</a>.
          </p>
        </div>
      </Section>
    </>
  );
}
