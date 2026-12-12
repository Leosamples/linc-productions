import Reveal from "@/components/Reveal";
import ScreeningRoom from "@/components/ScreeningRoom";
import { orderedWork } from "@/components/studioData";

export const metadata = { title: { absolute: "Studio — Linc Productions" } };

export default function StudioPage() {
  return (
    <section className="container-edit py-20 md:py-28">
      <Reveal>
        <span className="kicker">Production</span>
        <h1 className="mt-4 max-w-2xl font-serif text-4xl text-paper md:text-5xl">
          The studio.
        </h1>
        <p className="mt-5 max-w-copy text-base leading-relaxed text-muted md:text-lg">
          Photography, film, podcast and commercial production — run with
          cinematic control from concept to final cut.
        </p>
      </Reveal>

      <div className="mt-14 md:mt-20">
        <ScreeningRoom work={orderedWork()} />
      </div>
    </section>
  );
}
