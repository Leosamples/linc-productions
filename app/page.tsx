import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import SunScrollBackdrop from "@/components/SunScrollBackdrop";
import ShootingStars from "@/components/ShootingStars";
import StarField from "@/components/StarField";

// What we make: an editorial numbered list (title + one specific sentence).
const MAKE = [
  { title: "Brand identity", desc: "A logo, type, color and a voice guide your team can use without calling us." },
  { title: "Websites", desc: "Sites designed and built in-house, written in your voice and fast on a phone." },
  { title: "Film and commercials", desc: "Brand films, commercial spots and documentary pieces, from script to final color." },
  { title: "Podcasts", desc: "A styled set, multi-camera recording and an edit that looks as good as it sounds." },
  { title: "Lead generation", desc: "Landing pages, booking forms and tracking that show where each inquiry came from." },
];

// How a project runs: shown beside a sticky heading.
const STEPS = [
  { title: "Strategy session", desc: "You answer four questions about goals, problems, revenue and team, then we talk it through." },
  { title: "Plan", desc: "We split the work into phases with clear objectives and set them up in your Linc OS workspace." },
  { title: "Make", desc: "Design, filming and building happen in rounds. You review each round with us before the next starts." },
  { title: "Launch", desc: "You get the finished files and everything we built. We stay on for the next phase if you want us to." },
];

export default function HomePage() {
  return (
    <>
      {/* 1. Full-bleed backdrop with text over it */}
      <SunScrollBackdrop />
      <StarField />
      <ShootingStars fullscreen />
      <section className="relative flex min-h-[92vh] flex-col justify-center overflow-hidden">
        {/* Soft scrim so the hero copy keeps its contrast over the bright Earth glow */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-[radial-gradient(ellipse_55%_60%_at_50%_45%,rgba(5,5,5,0.62),rgba(5,5,5,0)_72%)]" />
        <div className="container-edit relative py-24 text-center [text-shadow:0_2px_24px_rgba(0,0,0,0.55)]">
          <Reveal>
            <div className="hero-mark-wrap mb-10 flex justify-center">
              <Image
                src="/images/logo-full.png"
                alt="Linc Productions"
                width={714}
                height={562}
                priority
                className="hero-mark h-auto w-56 md:w-96"
              />
            </div>
          </Reveal>

          <Reveal delay={0.05}>
            <h1 className="mx-auto max-w-4xl font-heading text-[2.6rem] text-paper sm:text-6xl md:text-7xl">
              A studio that makes your brand look as serious as your business.
            </h1>
          </Reveal>

          <Reveal delay={0.1}>
            <p className="mx-auto mt-7 max-w-xl text-base leading-relaxed text-paper/85 md:text-lg">
              We design brand identities and websites, shoot films and commercials, and produce podcasts. Every client
              project runs through Linc OS, our private workspace for plans and progress.
            </p>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/strategy"
                className="focus-ring rounded-md bg-paper px-7 py-3 text-sm font-semibold text-ink transition-transform hover:-translate-y-0.5"
              >
                Book a strategy session
              </Link>
              <Link
                href="/portfolio"
                className="focus-ring rounded-md border border-chrome/40 px-7 py-3 text-sm text-paper transition-colors hover:border-accent hover:text-accent"
              >
                See our work
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <div className="rule" />

      {/* 2. Editorial numbered list with hairline dividers */}
      <section className="container-edit py-24 md:py-32">
        <Reveal>
          <h2 className="max-w-3xl font-heading text-4xl text-paper md:text-5xl">
            One team makes the five kinds of work most brands need.
          </h2>
        </Reveal>
        <ol className="mt-14 border-t border-line">
          {MAKE.map((m, i) => (
            <li key={m.title} className="grid gap-2 border-b border-line bg-ink/70 py-7 backdrop-blur-sm md:grid-cols-[4rem_minmax(0,18rem)_1fr] md:items-baseline md:gap-8">
              <span className="section-no">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="font-heading text-2xl text-paper md:text-[1.7rem]">{m.title}</h3>
              <p className="max-w-xl text-paper/80">{m.desc}</p>
            </li>
          ))}
        </ol>
        <Link href="/services" className="tap mt-8 inline-block focus-ring rounded-sm text-sm text-accent hover:text-paper">
          See all services
        </Link>
      </section>

      {/* 3. Two-column asymmetric split with a sticky heading */}
      <section className="container-edit py-24 md:py-32">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <div>
            <div className="lg:sticky lg:top-32">
              <h2 className="font-heading text-4xl text-paper md:text-5xl">Every project follows the same four steps.</h2>
              <p className="mt-5 max-w-sm text-paper/80">You always know what is happening this week and what you need to decide.</p>
            </div>
          </div>
          <ol className="space-y-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-xl border border-line bg-ink/80 p-7 backdrop-blur-sm md:p-9">
                <span className="section-no">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 font-heading text-2xl text-paper">{s.title}</h3>
                <p className="mt-3 max-w-lg text-paper/80">{s.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. One large statement */}
      <section className="container-edit py-28 md:py-40">
        <Reveal>
          <p className="max-w-5xl font-heading text-4xl leading-[1.05] text-paper [text-shadow:0_2px_24px_rgba(0,0,0,0.7)] md:text-6xl">
            Clients follow their project in Linc OS, a private workspace with their roadmap and open tasks.
          </p>
          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link
              href="/strategy"
              className="focus-ring rounded-md bg-paper px-7 py-3 text-sm font-semibold text-ink transition-transform hover:-translate-y-0.5"
            >
              Book a strategy session
            </Link>
            <Link href="/linc-os" className="tap focus-ring rounded-sm text-sm text-paper underline decoration-chrome/50 underline-offset-4 hover:text-accent">
              How Linc OS works
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
