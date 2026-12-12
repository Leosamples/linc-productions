import Reveal from "@/components/Reveal";
import StrategyForm from "@/components/StrategyForm";
import Plate from "@/components/Plate";

export const metadata = { title: { absolute: "Book a strategy session | Linc Productions" } };

export default function StrategyPage() {
  return (
    <section className="relative isolate">
<Plate variant="hero" bloom="center" />
<div className="container-edit py-20 md:py-28">
      <Reveal className="mx-auto max-w-2xl text-center">
        <h1 className="font-heading text-4xl text-paper md:text-6xl">
          Tell us about your business and we will plan the first step.
        </h1>
        <p className="mx-auto mt-5 max-w-lg text-paper/80">Four short questions. It takes about two minutes.</p>
      </Reveal>

      <div className="mx-auto mt-14 max-w-2xl">
        <StrategyForm />
      </div>
    </div>
</section>
  );
}
