import PlayFrame from "@/components/work/PlayFrame";
import { TextLink } from "@/components/site/Button";
import { PROJECTS } from "@/content/work";

const bySlug = (s: string) => PROJECTS.find((p) => p.slug === s)!;

/**
 * Selected work as film premieres: three real productions, three different
 * compositions. 01 a wide cinematic stage; 02 an asymmetric frame kept near
 * its native size (the source is 640px wide); 03 an immersive full-bleed
 * panel. Client named only where approved; the commercial's client never is.
 */
export default function FeaturedWork() {
  const commercial = bySlug("commercial");
  const doc = bySlug("60-years-in-their-own-words");
  const podcast = bySlug("video-podcast");

  return (
    <section aria-labelledby="featured-title" className="bg-[#030405] text-paper">
      {/* Intro: deliberately quiet, so the films carry the section. */}
      <div className="container-edit flex flex-col gap-4 pb-12 pt-24 md:flex-row md:items-end md:justify-between md:pb-16 md:pt-32">
        <h2 id="featured-title" className="label text-paper/70">Selected work</h2>
        <p className="max-w-md text-base text-paper/75 md:text-right">Three productions our team planned, shot and edited. Choose one to watch the film.</p>
      </div>

      {/* 01: the premiere stage */}
      <article aria-labelledby="fw-commercial" className="pb-24 md:pb-36">
        <div className="mx-auto max-w-[90rem] md:px-6">
          <PlayFrame
            video={commercial.media.video!}
            label={commercial.name}
            sizes="(min-width: 1440px) 1392px, 100vw"
            className="aspect-[4/5] sm:aspect-video md:aspect-[2.39/1]"
            imgClassName="object-cover object-[50%_35%]"
          />
        </div>
        <div className="container-edit mt-10 grid gap-8 md:mt-14 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="label text-paper/60"><span className="text-accent">01</span> &nbsp;{commercial.category}</p>
            <h3 id="fw-commercial" className="mt-4 font-heading text-[2.6rem] font-medium leading-[0.98] tracking-[-0.035em] md:text-7xl">{commercial.media.tagline}</h3>
          </div>
          <div className="md:col-span-4 md:col-start-9 md:pt-10">
            <p className="text-paper/80">{commercial.brief.value}</p>
            <dl className="mt-6 grid grid-cols-[6rem_1fr] gap-y-1.5 text-sm">
              <dt className="text-paper/55">Our role</dt><dd>{commercial.role.value}</dd>
              <dt className="text-paper/55">Runtime</dt><dd>{commercial.media.runtime}</dd>
            </dl>
          </div>
        </div>
      </article>

      {/* 02: asymmetric, the frame held near native size */}
      <article aria-labelledby="fw-doc" className="bg-[#0C0D0F] py-24 md:py-36">
        <div className="container-edit grid gap-10 md:grid-cols-12 md:items-end">
          <div className="md:col-span-4 md:pb-4">
            <p className="label text-paper/60"><span className="text-accent">02</span> &nbsp;{doc.category}</p>
            <h3 id="fw-doc" className="mt-4 font-heading text-4xl font-bold leading-[1.02] tracking-[-0.03em] md:text-5xl">{doc.name}</h3>
            {doc.client.value && <p className="mt-4 text-sm text-paper/70">For {doc.client.value}</p>}
            <p className="mt-6 max-w-sm text-paper/80">{doc.brief.value}</p>
            <p className="mt-6 text-sm text-paper/55">{doc.role.value} · {doc.media.runtime}</p>
          </div>
          <div className="md:col-span-8 md:col-start-5 lg:col-span-7 lg:col-start-6">
            <PlayFrame video={doc.media.video!} label={doc.name} sizes="(min-width: 1024px) 700px, 100vw" className="aspect-[640/338] md:-mb-40 lg:-mb-44" />
          </div>
        </div>
      </article>

      {/* 03: immersive wide panel */}
      <article aria-labelledby="fw-podcast" className="relative pt-24 md:pt-56 lg:pt-60">
        <div className="relative">
          <PlayFrame
            video={podcast.media.video!}
            label={podcast.name}
            sizes="100vw"
            className="aspect-[4/5] sm:aspect-video md:h-[82vh] md:min-h-[34rem] md:aspect-auto"
            imgClassName="object-cover object-[40%_40%]"
            cta="Watch the episode"
          />
          <div className="bg-[#0C0D0F] md:absolute md:bottom-0 md:right-0 md:w-[min(30rem,40vw)]">
            <div className="px-6 py-10 md:p-12">
              <p className="label text-paper/60"><span className="text-accent">03</span> &nbsp;{podcast.category}</p>
              <h3 id="fw-podcast" className="mt-4 font-heading text-3xl font-medium leading-[1.05] tracking-[-0.025em] md:text-[2.6rem]">{podcast.media.tagline}</h3>
              <p className="mt-5 text-paper/80">{podcast.brief.value}</p>
              <TextLink href="/work" className="mt-7 inline-block text-sm">All of our work</TextLink>
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}
