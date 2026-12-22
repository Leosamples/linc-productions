import type { Metadata } from "next";
import Link from "next/link";
import { STOPS } from "@/components/servicesData";
import ServicesList from "@/components/ServicesList";
import Plate from "@/components/Plate";

export const metadata: Metadata = {
  title: { absolute: "Services | Linc Productions" },
  description:
    "Six services from one studio: brand and website, content, lead generation, film and commercials, AI-assisted production and client reporting.",
};

export default function ServicesPage() {
  return (
    <section className="relative isolate">
      <Plate variant="mid" bloom="left" />
      <div className="container-edit py-24 md:py-32">
        <p className="text-xs uppercase tracking-[0.18em] text-paper/55">Services</p>
        <h1 className="mt-4 max-w-[30ch] font-heading text-3xl leading-tight text-paper md:text-4xl">
          Six ways we work with you. Open any one to see what it includes.
        </h1>
        <ServicesList stops={STOPS} />
        <div className="mt-14 flex flex-wrap items-center gap-5">
          <Link href="/strategy" className="focus-ring inline-block rounded-md bg-paper px-7 py-3 text-sm font-semibold text-ink">
            Book a strategy session
          </Link>
          <span className="text-sm text-paper/60">Not sure which fits? Start there.</span>
        </div>
      </div>
    </section>
  );
}
