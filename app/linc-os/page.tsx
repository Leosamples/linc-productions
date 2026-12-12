import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import IrisBackdrop, { type IrisOverride } from "@/components/iris/IrisBackdrop";
import { FeatureGrid, HeroPreview, Journey, Showcase } from "@/components/linc-os/Interactive";
import { Icon } from "@/components/linc-os/icons";

export const metadata: Metadata = {
  title: { absolute: "Linc OS — The Linc Client Experience — Linc Productions" },
  description:
    "Linc OS is the private creative and brand workspace behind every Linc Productions engagement: your roadmap, meetings, reviews and brand resources in one connected space.",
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

const SECTION = "container-edit py-20 md:py-28";

function PrimaryCta({ href, children, external }: { href: string; children: React.ReactNode; external?: boolean }) {
  const cls = "focus-ring inline-flex items-center gap-2 rounded-full bg-paper px-6 py-3 text-sm font-semibold text-ink transition-transform hover:-translate-y-0.5";
  return external ? <a href={href} className={cls}>{children}</a> : <Link href={href} className={cls}>{children}</Link>;
}
function SecondaryCta({ href, children, external }: { href: string; children: React.ReactNode; external?: boolean }) {
  const cls = "focus-ring inline-flex items-center gap-2 rounded-full border border-white/15 bg-ink/30 px-6 py-3 text-sm text-paper backdrop-blur-sm transition-colors hover:border-signal hover:text-signal";
  return external ? <a href={href} className={cls}>{children}</a> : <Link href={href} className={cls}>{children}</Link>;
}

export default function LincOsPage() {
  return (
    <div className="lincos">
      <IrisBackdrop override={irisOverride()} fadeBelowHero />

      {/* 02 — Hero */}
      <section className="lo-shadow container-edit grid items-center gap-12 pb-20 pt-16 md:pb-28 md:pt-24 lg:grid-cols-[1.05fr_1fr]">
        <Reveal>
          <span className="kicker">The Linc Client Experience</span>
          <h1 className="mt-6 max-w-2xl font-serif text-4xl leading-[1.05] text-paper md:text-6xl">
            Your Vision. One Connected Space.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-paper/90 md:text-xl">
            Introducing Linc OS — Your Private Creative &amp; Brand Workspace.
          </p>
          <p className="mt-6 max-w-copy text-base leading-relaxed text-paper/90">
            Great work requires more than creative execution. It requires clarity, communication,
            organization, and a shared understanding of where we&rsquo;re going.
          </p>
          <p className="mt-4 max-w-copy text-base leading-relaxed text-paper/90">
            Linc OS brings your work with Linc Productions into one private digital environment—giving you
            a central place to follow your brand&rsquo;s development, review creative work, access important
            resources, and stay connected throughout our partnership.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <PrimaryCta href="#experience">Explore the Experience</PrimaryCta>
            <SecondaryCta href={CLIENT_LOGIN} external>Access Your Portal</SecondaryCta>
          </div>
        </Reveal>
        <Reveal delay={0.15}>
          <HeroPreview />
        </Reveal>
      </section>

      {/* 03 — Introduction */}
      <section className={SECTION}>
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <span className="kicker">Beyond the Traditional Client Experience</span>
            <h2 className="mt-4 max-w-md font-serif text-3xl text-paper md:text-5xl">More Than a Client Portal.</h2>
          </Reveal>
          <Reveal delay={0.1} className="space-y-5 text-base leading-relaxed text-muted md:text-lg">
            <p>
              Most creative partnerships scatter important information across email threads, shared folders,
              meeting notes, and disconnected platforms.
            </p>
            <p>We believe the experience of building your brand should be just as intentional as the brand itself.</p>
            <p className="text-paper">That&rsquo;s why we&rsquo;re developing Linc OS.</p>
            <p>
              A central environment where strategy, production, communication, and creative progress come
              together—designed to make your experience with Linc Productions more connected, organized, and
              transparent.
            </p>
          </Reveal>
        </div>
        <Reveal>
          <p className="lo-statement mt-16">
            One partnership. One workspace. A clearer view of what we&rsquo;re building together.
          </p>
        </Reveal>
      </section>

      {/* 04 — The experience */}
      <section id="experience" className={`${SECTION} scroll-mt-28`}>
        <Reveal>
          <span className="kicker">Inside Your Workspace</span>
          <h2 className="mt-4 max-w-xl font-serif text-3xl text-paper md:text-5xl">Everything Connected to Your Vision.</h2>
        </Reveal>
        <FeatureGrid />
      </section>

      {/* 05 — Client journey */}
      <section className={SECTION}>
        <Reveal>
          <span className="kicker">Built Around Your Growth</span>
          <h2 className="mt-4 max-w-xl font-serif text-3xl text-paper md:text-5xl">From Vision to Execution.</h2>
          <p className="mt-5 max-w-copy text-sm leading-relaxed text-muted md:text-base">
            How we use your workspace throughout the relationship.
          </p>
        </Reveal>
        <Journey />
      </section>

      {/* 06 — Immersive showcase */}
      <section id="showcase" className={`${SECTION} scroll-mt-24`}>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.6fr] lg:items-start">
          <Reveal>
            <span className="kicker">Your Private Digital Headquarters</span>
            <h2 className="mt-4 font-serif text-3xl text-paper md:text-5xl">A Space Built Around Your Brand.</h2>
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-muted md:text-base">
              <p>Every brand has its own identity, priorities, and direction.</p>
              <p>
                Your Linc OS workspace is designed to reflect the work we&rsquo;re doing together—providing an
                organized experience that supports your specific engagement.
              </p>
              <p>
                From executive brand development to creative production, your workspace connects the resources,
                conversations, and deliverables that matter.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <Showcase />
          </Reveal>
        </div>
      </section>

      {/* 07 — Human element */}
      <section className={SECTION}>
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <Reveal>
            <span className="kicker">Technology That Supports the Partnership</span>
            <h2 className="mt-4 max-w-xl font-serif text-3xl text-paper md:text-5xl">
              The Platform Connects Us. The Partnership Moves Us.
            </h2>
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-muted md:text-base">
              <p>Linc OS was not created to replace the people behind the work.</p>
              <p>It was created to give our collaboration a stronger foundation.</p>
              <p>
                Creative partnerships depend on trust, clear direction, thoughtful communication, and consistent
                execution.
              </p>
              <p>
                Your private workspace helps keep important information accessible, decisions organized, and the
                work moving forward—while our team remains closely involved in bringing your vision to life.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <figure className="lo-quote">
              <blockquote className="font-serif text-2xl leading-snug text-paper md:text-4xl">
                Technology should make the creative experience feel more personal, not less.
              </blockquote>
              <figcaption className="mt-6 text-xs uppercase tracking-[0.2em] text-muted">Linc Productions</figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      {/* 08 — Private client access */}
      <section className={SECTION}>
        <Reveal className="lo-access">
          <span className="lo-icon lo-icon-lg"><Icon name="vault" /></span>
          <span className="kicker mt-6">Exclusively for Linc Clients</span>
          <h2 className="mt-4 font-serif text-3xl text-paper md:text-5xl">Your Work. Your Workspace.</h2>
          <div className="mx-auto mt-6 max-w-copy space-y-4 text-sm leading-relaxed text-muted md:text-base">
            <p>Linc OS Executive Portals are designed for clients working with Linc Productions.</p>
            <p>
              Each authorized client receives access to a private workspace supporting their engagement, with
              relevant project information, shared resources, and collaboration tools.
            </p>
            <p>Your workspace evolves as the partnership progresses.</p>
          </div>
          <div className="mt-8">
            <PrimaryCta href={CLIENT_LOGIN} external>Enter Client Portal</PrimaryCta>
          </div>
        </Reveal>
      </section>

      {/* 09 — Closing */}
      <section className={`${SECTION} text-center`}>
        <Reveal>
          <span className="kicker">The Linc Productions Experience</span>
          <h2 className="mx-auto mt-5 max-w-4xl font-serif text-3xl leading-tight text-paper md:text-6xl">
            We Don&rsquo;t Just Create the Work. We Build the Experience Around It.
          </h2>
          <div className="mx-auto mt-8 max-w-copy space-y-4 text-sm leading-relaxed text-muted md:text-base">
            <p>
              Your brand deserves intentional strategy, exceptional creative execution, and a partnership built for
              clarity.
            </p>
            <p>Linc OS is one more way we bring those pieces together.</p>
            <p className="text-paper/90">A connected home for the work, the vision, and the journey ahead.</p>
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <PrimaryCta href="/strategy">Work With Linc Productions</PrimaryCta>
            <SecondaryCta href={CLIENT_LOGIN} external>Client Login</SecondaryCta>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
