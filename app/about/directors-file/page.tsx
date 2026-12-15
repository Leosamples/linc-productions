import type { Metadata } from "next";
import Link from "next/link";
import { DIRECTORS_FILE, DIRECTORS_FILE_TITLE } from "@/content/directors-file";
import manifest from "@/public/archive/manifest.json";

// THE DIRECTOR'S FILE: a hidden working scaffold (docs/DIRECTORS-FILE-BRIEF.md).
// Not linked from the nav or footer, not indexed. Structure only: the visual
// direction is set with Leo later, and every slot stays empty until Ava's
// approved copy and Leo's real media and verified credits arrive.
export const metadata: Metadata = {
  title: { absolute: `${DIRECTORS_FILE_TITLE} | Linc Productions` },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

type Shot = { title?: string; type?: string; place?: string; src?: string };
const TYPE_PLURAL: Record<string, string> = { Commercial: "Commercials", Podcast: "Podcasts", Documentary: "Documentaries", Film: "Films", Photo: "Photography" };

// Leo's real work, read from the portfolio's own manifest. Nothing is added here.
const WORK = ((manifest as { shots?: Shot[] }).shots ?? []).filter((s) => s.src && s.title);

function Slot({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line p-6">
      <h3 className="label">{title}</h3>
      <div className="mt-3 text-sm leading-relaxed text-paper/70">{children}</div>
    </div>
  );
}

export default function DirectorsFilePage() {
  return (
    <div className="container-edit py-20 md:py-28">
      <p className="label">Working scaffold · not public</p>
      <h1 className="mt-3 max-w-3xl font-heading text-4xl text-paper md:text-6xl">{DIRECTORS_FILE_TITLE}</h1>

      <ol className="mt-16 space-y-20">
        {DIRECTORS_FILE.map((ch) => (
          <li key={ch.id}>
            <section id={ch.id} aria-labelledby={`${ch.id}-title`} className="border-t border-line pt-10">
              <span className="section-no" aria-hidden="true">{ch.number}</span>
              <h2 id={`${ch.id}-title`} className="mt-3 font-heading text-3xl text-paper md:text-4xl">
                <span className="sr-only">Chapter {ch.number}: </span>
                {ch.title}
              </h2>
              <p className="mt-3 max-w-2xl text-paper/80">{ch.purpose}</p>

              <div className="mt-8 grid gap-4 md:grid-cols-3">
                <Slot title="Copy">
                  {ch.copy.length ? ch.copy.map((c, i) => <p key={i}>{c}</p>) : <p>Awaiting copy from Ava</p>}
                </Slot>
                <Slot title="Media">
                  {ch.media.length ? <p>{ch.media.length} item(s) supplied</p> : <p>Awaiting media from Leo</p>}
                </Slot>
                <Slot title="Credits">
                  {ch.credits.length ? <p>{ch.credits.length} verified item(s)</p> : <p>Awaiting verified credits from Leo</p>}
                </Slot>
              </div>

              {ch.pullQuote && (
                <figure className="mt-6 rounded-xl border border-dashed border-line p-6">
                  <h3 className="label">Pull quote ({ch.pullQuote.status === "draft" ? "draft" : "approved"})</h3>
                  <blockquote className="mt-3 max-w-3xl font-heading text-2xl text-paper md:text-3xl">
                    <p>&ldquo;{ch.pullQuote.text}&rdquo;</p>
                  </blockquote>
                  <figcaption className="mt-3 text-sm text-paper/70">Leo&rsquo;s line from the brief. Draft until approved.</figcaption>
                </figure>
              )}

              {ch.showsPortfolio && (
                <div className="mt-6 rounded-xl border border-line p-6">
                  <h3 className="label">From the portfolio</h3>
                  <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                    {WORK.map((w) => (
                      <li key={w.src}>
                        <Link
                          href={w.type ? `/portfolio?type=${w.type.toLowerCase()}` : "/portfolio"}
                          className="tap focus-ring rounded-sm text-paper hover:text-accent"
                        >
                          {w.title}
                        </Link>
                        <span className="text-sm text-paper/70"> · {[w.type ? TYPE_PLURAL[w.type] ?? w.type : "", w.place].filter(Boolean).join(" · ")}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          </li>
        ))}
      </ol>
    </div>
  );
}
