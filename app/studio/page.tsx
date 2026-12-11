import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import StudioVideoCard, { type StudioVideo } from "@/components/StudioVideoCard";

const WORK = [
  { name: "Photography", tagline: "Editorial and product photography with art direction.", img: "/images/mood-newspaper.png" },
  { name: "Film", tagline: "Brand film and commercial production, concept to final cut.", img: "/images/mood-clapperboard.png" },
  { name: "Podcast", tagline: "Conversation, framed like a show.", img: "/video/studio/podcast-poster.jpg" },
  { name: "Commercial Production", tagline: "Stories that move people to act.", img: "/video/studio/commercial-poster.jpg" },
];

/** Cards with a video reel: poster, hover preview and full-screen player. */
const VIDEO_CARDS: Record<string, { description: string; video: StudioVideo }> = {
  Podcast: {
    description:
      "We produce podcasts end to end: a styled set, multi-camera coverage, professional audio and a polished edit with cinematic touches, so every episode looks as good as it sounds.",
    video: {
      poster: "/video/studio/podcast-poster.jpg",
      preview: "/video/studio/podcast-preview.mp4",
      full: "/video/studio/podcast.mp4",
    },
  },
  "Commercial Production": {
    description:
      "Narrative-driven commercials with a clear message at the center. Shot for Positive Impact Health Centers, a dramatized story that moves from the family table to the exam room, directed and edited to earn trust and prompt action.",
    video: {
      poster: "/video/studio/commercial-poster.jpg",
      preview: "/video/studio/commercial-preview.mp4",
      full: "/video/studio/commercial.mp4",
      posterPosition: "80% 50%", // keeps the brand logo (bottom right) inside the 4:3 crop
      keepBottomClear: true, // the opening's dramatization disclaimer sits bottom-center
    },
  },
};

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

      <div className="mt-14 grid gap-6 sm:grid-cols-2">
        {WORK.map((w) => VIDEO_CARDS[w.name] ? (
          <Reveal key={w.name}>
            <StudioVideoCard name={w.name} tagline={w.tagline} {...VIDEO_CARDS[w.name]} />
          </Reveal>
        ) : (
          <Reveal key={w.name}>
            <div className="group overflow-hidden rounded-sm border border-line">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image
                  src={w.img}
                  alt=""
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <div className="p-6">
                <h2 className="font-serif text-xl text-paper">{w.name}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{w.tagline}</p>
                <Link
                  href="/strategy"
                  className="mt-4 inline-block focus-ring rounded-sm text-sm text-muted transition-colors hover:text-signal"
                >
                  Discuss this project →
                </Link>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
