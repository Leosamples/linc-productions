import Image from "next/image";
import Link from "next/link";
import { PILLARS } from "@/content/pillars";

const P = PILLARS.find((p) => p.slug === "production")!;

/**
 * Service chapter 04, Production: the sample of the new visual system.
 * Oversized chapter title, an asymmetric pair of real frames from Linc's own
 * productions (the commercial and the video podcast),
 * then capabilities as an editorial list rather than cards.
 */
export default function ProductionChapter() {
  return (
    <section aria-labelledby="ch-production" className="overflow-hidden bg-[#0E0D0C] text-paper">
      <div className="container-edit pt-28 md:pt-40">
        <p className="label text-paper/60"><span className="text-accent">04</span> &nbsp;What we build</p>
        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <h2 id="ch-production" className="font-heading text-[4.2rem] font-bold leading-[0.85] tracking-[-0.05em] sm:text-[7rem] lg:col-span-12 lg:text-[11.5rem]">
            {P.title}
          </h2>
          <p className="max-w-sm text-lg leading-relaxed text-paper/80 lg:col-span-4 lg:col-start-8">{P.purpose}</p>
        </div>
      </div>

      {/* Frames: real work leads, the stand-in sits lower and smaller. */}
      <div className="mt-14 grid gap-6 md:mt-20 md:grid-cols-12 md:gap-0">
        <figure className="md:col-span-8">
          <div className="relative aspect-[16/9] md:aspect-[16/10]">
            <Image
              src="/video/studio/commercial-v2-table.jpg"
              alt="A man in a pink shirt sitting at a family dinner table, a frame from a Linc Productions commercial."
              fill
              sizes="(min-width: 768px) 66vw, 100vw"
              className="object-cover"
            />
          </div>
          <figcaption className="container-edit mt-3 text-xs text-paper/60 md:pl-12">From our commercial production. Directed and edited by Linc Productions.</figcaption>
        </figure>
        <figure className="ml-auto w-2/3 pr-6 md:col-span-4 md:ml-0 md:mt-40 md:w-auto md:pl-6 md:pr-12 lg:pr-[max(3rem,calc((100vw-78rem)/2+3rem))]">
          <div className="relative aspect-[4/5] overflow-hidden">
            <Image
              src="/video/studio/podcast-v2-host.jpg"
              alt="A podcast host seated on a styled studio set, a frame from a Linc Productions video podcast."
              fill
              sizes="(min-width: 768px) 30vw, 66vw"
              className="object-cover object-[56%_45%]"
            />
          </div>
          <figcaption className="mt-3 text-xs text-paper/60">From our video podcast production.</figcaption>
        </figure>
      </div>

      <div className="container-edit grid gap-14 pb-28 pt-20 md:pb-40 md:pt-28 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h3 className="label text-paper/60">What we make</h3>
          <ul className="mt-6">
            {P.capabilities.map((c) => (
              <li key={c} className="border-t border-paper/10 py-4 font-heading text-3xl font-medium tracking-[-0.025em] md:text-[2.75rem] md:leading-[1.1]">
                {c}
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-4 lg:col-start-9 lg:pt-12">
          <h3 className="label text-paper/60">What you receive</h3>
          <ul className="mt-5 space-y-2 text-paper/85">
            {P.deliverables.map((d) => <li key={d}>{d}</li>)}
          </ul>
          <p className="mt-10 font-heading text-2xl font-medium leading-snug text-[#E8C9A4]">{P.value}</p>
          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm">
            <Link href="/work" className="tap focus-ring rounded-sm font-semibold text-paper underline decoration-paper/40 underline-offset-[6px] hover:decoration-paper">Watch our films</Link>
            <Link href="/what-we-build#production" className="tap focus-ring rounded-sm text-paper/80 underline decoration-paper/30 underline-offset-[6px] hover:text-paper">More about Production</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
