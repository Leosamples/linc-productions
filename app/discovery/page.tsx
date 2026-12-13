import { Section, SectionHeading } from "@/components/site/Section";
import DiscoveryFlow from "@/components/discovery/DiscoveryFlow";

/**
 * New Executive Discovery (v2). Unlinked and not indexed until the safety
 * check passes in production (REVIEW-ITEMS.md): the Linc OS API is configured
 * and a real test submission succeeds. Until then /strategy stays as it is.
 */
export const metadata = {
  title: { absolute: "Executive Discovery | Linc Productions" },
  description: "Six short questions about where you are and where you want to go.",
  robots: { index: false, follow: false },
};

export default function DiscoveryPage() {
  return (
    <Section innerClassName="max-w-3xl">
      <p className="label text-paper/70">Executive Discovery</p>
      <SectionHeading as="h1" className="mt-5">Six questions about where you are and where you want to go.</SectionHeading>
      <div className="mt-14 min-h-[40rem]">
        <DiscoveryFlow />
      </div>
    </Section>
  );
}
