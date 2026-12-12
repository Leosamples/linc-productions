import type { Metadata } from "next";
import Link from "next/link";
import MarsStage from "@/components/MarsStage";
import { STOPS } from "@/components/servicesData";
import Plate from "@/components/Plate";

export const metadata: Metadata = {
  title: { absolute: "Services | Linc Productions" },
  description:
    "Six services from one studio: brand and website, content, lead generation, film and commercials, AI-assisted production and client reporting.",
};

export default function ServicesPage() {
  return (
    <>
      <MarsStage stops={STOPS} />
      <section className="relative isolate">
<Plate variant="mid" bloom="left" />
<div id="all-services" className="container-edit py-24 md:py-32">
        <h2 className="max-w-3xl font-heading text-4xl text-paper md:text-5xl">Here is what each service includes.</h2>
        <ol className="mt-14 border-t border-line">
          {STOPS.map((s, n) => (
            <li key={s.id} className="grid gap-3 border-b border-line py-8 md:grid-cols-[4rem_minmax(0,1fr)_minmax(0,1fr)] md:gap-8">
              <span className="section-no">{String(n + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="font-heading text-2xl text-paper md:text-3xl">{s.title}</h3>
                <p className="mt-3 max-w-md text-paper/80">{s.desc}</p>
              </div>
              <ul className="space-y-1.5 text-paper/80 md:pt-1">
                {s.includes.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <div className="mt-12">
          <Link
            href="/strategy"
            className="focus-ring inline-block rounded-md bg-paper px-7 py-3 text-sm font-semibold text-ink"
          >
            Book a strategy session
          </Link>
        </div>
      </div>
</section>
    </>
  );
}
