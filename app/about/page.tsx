import Link from "next/link";
import Reveal from "@/components/Reveal";
import Plate from "@/components/Plate";

export const metadata = { title: { absolute: "About | Linc Productions" } };

const DO = [
  "Photography, film, podcasts and commercials",
  "Brand identity, websites and content",
  "Lead generation: funnels, search and email follow-up",
  "Linc OS, the client workspace behind every project",
];

export default function AboutPage() {
  return (
    <section className="relative isolate">
<Plate variant="hero" bloom="right" />
<div className="container-edit py-20 md:py-28">
      <Reveal>
        <h1 className="max-w-3xl font-heading text-4xl text-paper md:text-6xl">
          We make brands, websites and films, and we stay with clients after launch.
        </h1>
      </Reveal>

      <div className="mt-12 grid gap-12 md:grid-cols-[1fr_1fr]">
        <Reveal delay={0.05}>
          <p className="max-w-copy text-lg leading-relaxed text-paper/80">
            Linc Productions is a strategic creative company. We help founders, executives and brands build a presence
            that matches the scale of what they are building, through brand strategy, cinematic storytelling and digital
            experiences.
          </p>
          <p className="mt-5 max-w-copy text-lg leading-relaxed text-paper/80">
            You work with the people who shoot, design and build your project, from the first call to the final files.
          </p>
          <Link
            href="/strategy"
            className="mt-8 inline-block focus-ring rounded-md bg-paper px-6 py-3 text-sm font-medium text-ink transition-transform hover:-translate-y-0.5"
          >
            Book a strategy session
          </Link>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="rounded-xl border border-line p-8">
            <h2 className="label">What we make</h2>
            <ul className="mt-5 space-y-4">
              {DO.map((d) => (
                <li key={d} className="flex gap-3 text-sm leading-relaxed text-paper">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                  {d}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </div>
</section>
  );
}
