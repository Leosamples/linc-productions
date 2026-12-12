import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import IrisBackdrop, { type IrisOverride } from "@/components/iris/IrisBackdrop";
import { FeatureGrid, HeroPreview, Journey, Showcase } from "@/components/linc-os/Interactive";
import Plate from "@/components/Plate";

export const metadata: Metadata = {
  title: { absolute: "Linc OS: the client workspace | Linc Productions" },
  description:
    "Linc OS is the private workspace every Linc Productions client gets: the project roadmap, open tasks and updates in one place.",
};

// The real, authenticated Executive Client sign-in (the Linc OS app).
const CLIENT_LOGIN = "https://linc-os.vercel.app/client-sign-in";

// Optional high-res base layer for the iris: drop a Higgsfield (or any) macro
// eye render at public/images/portal-eye.jpg or public/images/portal-eye.mp4
// and redeploy. It is blended under the procedural fibers with the same mouse
// parallax. Frame the pupil at about 68% across, 48% down. Not required.
function irisOverride(): IrisOverride {
  const dir = path.join(process.cwd(), "public", "images");
  if (fs.existsSync(path.join(dir, "portal-eye.jpg"))) return { kind: "image", src: "/images/portal-eye.jpg" };
  if (fs.existsSync(path.join(dir, "portal-eye.mp4"))) return { kind: "video", src: "/images/portal-eye.mp4" };
  return null;
}

const SECTION = "container-edit py-24 md:py-32";

// The one high-contrast action on the site is booking a strategy session.
function PrimaryCta({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="focus-ring inline-flex items-center gap-2 rounded-md bg-paper px-6 py-3 text-sm font-semibold text-ink transition-transform hover:-translate-y-0.5">
      {children}
    </Link>
  );
}
function SecondaryCta({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="focus-ring inline-flex items-center gap-2 rounded-md border border-chrome/40 bg-ink/40 px-6 py-3 text-sm text-paper backdrop-blur-sm transition-colors hover:border-accent hover:text-accent">
      {children}
    </a>
  );
}

export default function LincOsPage() {
  return (
    <div className="lincos">
      <IrisBackdrop override={irisOverride()} fadeBelowHero />

      {/* Full-bleed iris with text over it */}
      <section className="lo-shadow container-edit grid items-center gap-12 pb-20 pt-16 md:pb-28 md:pt-24 lg:grid-cols-[1.05fr_1fr]">
        <Reveal>
          <h1 className="max-w-2xl font-heading text-[2.6rem] text-paper md:text-6xl">
            Linc OS is the private workspace every Linc Productions client gets.
          </h1>
          <p className="mt-6 max-w-copy text-lg leading-relaxed text-paper/90">
            Your roadmap, open tasks and project updates sit in one place, so nothing gets lost in email. You get a login
            when your project starts.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <PrimaryCta href="/strategy">Book a strategy session</PrimaryCta>
            <SecondaryCta href={CLIENT_LOGIN}>Client sign-in</SecondaryCta>
          </div>
          <a href="#experience" className="tap mt-6 inline-block focus-ring rounded-sm text-sm text-paper underline decoration-chrome/50 underline-offset-4 hover:text-accent">
            See what the workspace holds
          </a>
        </Reveal>
        <Reveal delay={0.15}>
          <HeroPreview />
        </Reveal>
      </section>

      {/* Asymmetric split with a sticky heading */}
      <section className="relative isolate">
<Plate variant="mid" bloom="right" />
<div className={SECTION}>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
          <div>
            <h2 className="font-heading text-4xl text-paper md:text-5xl lg:sticky lg:top-32">
              Projects get scattered across inboxes and shared folders, so we built one place for them.
            </h2>
          </div>
          <Reveal className="space-y-5 text-lg leading-relaxed text-paper/80">
            <p>
              Briefs, decisions and files usually end up in different email threads. With Linc OS, you and our team work
              from the same page, and you can check where things stand without asking.
            </p>
            <p>
              It is still in development. We add to it as our clients need more, and the parts you see below are an
              illustrative preview with sample content.
            </p>
          </Reveal>
        </div>
      </div>
</section>

      {/* The page's one card grid: parallel features */}
      <section className="relative isolate">
<Plate variant="mid" bloom="left" />
<div id="experience" className={`${SECTION} scroll-mt-28`}>
        <Reveal>
          <h2 className="max-w-2xl font-heading text-4xl text-paper md:text-5xl">Here is what the workspace holds.</h2>
        </Reveal>
        <FeatureGrid />
      </div>
</section>

      {/* Stepper */}
      <section className="relative isolate">
<Plate variant="hero" bloom="center" />
<div className={SECTION}>
        <Reveal>
          <h2 className="max-w-3xl font-heading text-4xl text-paper md:text-5xl">
            Your workspace follows the project from the first call to launch.
          </h2>
        </Reveal>
        <Journey />
      </div>
</section>

      {/* Text beside a live preview */}
      <section className="relative isolate">
<Plate variant="mid" bloom="right" />
<div id="showcase" className={`${SECTION} scroll-mt-24`}>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.6fr] lg:items-start">
          <Reveal>
            <h2 className="font-heading text-4xl text-paper md:text-5xl">Look around the preview.</h2>
            <p className="mt-6 max-w-sm text-paper/80">
              It uses sample content. Pick a section on the left, or use the arrow keys, to see how each part is laid out.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <Showcase />
          </Reveal>
        </div>
      </div>
</section>

      {/* One large statement */}
      <section className="relative isolate">
<Plate variant="cta" bloom="left" />
<div className="container-edit py-28 md:py-40">
        <Reveal>
          <p className="max-w-4xl font-heading text-4xl leading-[1.05] text-paper md:text-6xl">
            We built Linc OS so our time goes into your work instead of into email.
          </p>
        </Reveal>
      </div>
</section>

      {/* Closing panel */}
      <section className="relative isolate">
<Plate variant="cta" bloom="center" />
<div className={SECTION}>
        <Reveal className="lo-access">
          <h2 className="font-heading text-3xl text-paper md:text-5xl">Linc OS is for active clients.</h2>
          <p className="mx-auto mt-5 max-w-copy text-paper/80">
            Access comes with a project. If you are already working with us, sign in below. If not, start with a
            strategy session.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <PrimaryCta href="/strategy">Book a strategy session</PrimaryCta>
            <SecondaryCta href={CLIENT_LOGIN}>Client sign-in</SecondaryCta>
          </div>
        </Reveal>
      </div>
</section>
    </div>
  );
}
