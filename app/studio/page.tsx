import Reveal from "@/components/Reveal";
import ScreeningRoom from "@/components/ScreeningRoom";
import { orderedWork } from "@/components/studioData";
import Plate from "@/components/Plate";

export const metadata = { title: { absolute: "Studio | Linc Productions" } };

export default function StudioPage() {
  return (
    <section className="relative isolate">
<Plate variant="mid" bloom="right" />
<div className="container-edit py-20 md:py-28">
      <Reveal>
        <h1 className="max-w-3xl font-heading text-4xl text-paper md:text-6xl">
          These are the films, podcasts and photo projects we have made.
        </h1>
        <p className="mt-6 max-w-copy text-lg leading-relaxed text-paper/80">
          Our team planned, shot and edited each one. Pick a project to watch it.
        </p>
      </Reveal>

      <div className="mt-14 md:mt-20">
        <ScreeningRoom work={orderedWork()} />
      </div>
    </div>
</section>
  );
}
