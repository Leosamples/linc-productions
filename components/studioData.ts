import type { StudioVideo } from "@/components/StudioVideoCard";

/**
 * ─── Studio page content ────────────────────────────────────────────────
 *
 * ADDING A NEW PRODUCTION takes two steps:
 *
 *   1. Drop its files into public/video/studio/:
 *        my-film.mp4          the full film (H.264, faststart)
 *        my-film-preview.mp4  a short muted loop for the stage
 *        my-film-poster.jpg   a still (16:9 works best)
 *        my-film.en.vtt       captions (optional, recommended if it has speech)
 *
 *   2. Add one object to STUDIO_WORK below, for example:
 *
 *      {
 *        name: "My Film Title",
 *        type: "brand-film",              // an id from STUDIO_TYPES
 *        added: "2027-01-15",             // newest first within its type
 *        category: "Brand Film",
 *        format: "Brand film",
 *        runtime: "2:30",                 // m:ss of the full film
 *        tagline: "One short line.",
 *        description: "Two or three sentences about the production.",
 *        img: "/video/studio/my-film-poster.jpg",
 *        video: {
 *          poster: "/video/studio/my-film-poster.jpg",
 *          preview: "/video/studio/my-film-preview.mp4",
 *          full: "/video/studio/my-film.mp4",
 *          captions: { src: "/video/studio/my-film.en.vtt", srcLang: "en", label: "English" },
 *        },
 *      },
 *
 * The type filter on /studio builds itself from the data: a type only shows
 * once at least one project uses it, with its count. To add a new type (e.g.
 * "Music Video"), add one line to STUDIO_TYPES; its position sets the order.
 *
 * showClient: set to false to hide the client on the documentary card. When it
 * is false nothing on the card, in its labels or in the player names the client.
 * (The film's own titles, logo and dialogue still do, and so do its captions,
 * which transcribe that dialogue.)
 */
export const showClient = true;
const DOCUMENTARY_CLIENT = "ACLU of Georgia";

/** Project types, in display order. A type appears in the filter only when a project uses it. */
export const STUDIO_TYPES = [
  { id: "podcast", label: "Podcast" },
  { id: "commercial", label: "Commercial" },
  { id: "documentary", label: "Documentary" },
  { id: "brand-film", label: "Brand Film" },
  { id: "photography", label: "Photography" },
] as const satisfies readonly { id: string; label: string }[];

export type StudioTypeId = (typeof STUDIO_TYPES)[number]["id"];

export type StudioWork = {
  name: string;
  /** One of the ids in STUDIO_TYPES. */
  type: StudioTypeId;
  /** ISO date the project was added (newest first within a type). */
  added: string;
  tagline: string;
  img: string;
  /** Present for cards with a video reel (poster, hover preview, full-screen player). */
  video?: StudioVideo;
  description?: string;
  category?: string;
  /** Short format label shown in the metadata line, e.g. "Video podcast". */
  format?: string;
  /** Runtime of the full film (m:ss), measured from the file. Omitted for stills. */
  runtime?: string;
  client?: string;
};

export const STUDIO_WORK: StudioWork[] = [
  {
    name: "Photography",
    type: "photography",
    added: "2026-10-01",
    category: "Photography",
    format: "Editorial & product",
    tagline: "Editorial and product photography with art direction.",
    img: "/images/mood-newspaper.png",
  },
  {
    name: "Film",
    type: "brand-film",
    added: "2026-10-01",
    category: "Film",
    format: "Brand film",
    tagline: "Brand film and commercial production, concept to final cut.",
    img: "/images/mood-clapperboard.png",
  },
  {
    name: "60 Years, In Their Own Words",
    type: "documentary",
    added: "2026-12-11",
    category: "Documentary / Brand Film",
    format: "Anniversary film",
    runtime: "4:52",
    client: showClient ? DOCUMENTARY_CLIENT : undefined,
    tagline: "A milestone told by the people who lived it.",
    description:
      "A documentary-style anniversary film built around on-camera interviews, archival and exterior footage, and a clean, branded edit. We direct the interviews, shape the story and finish it so a long history plays in under five minutes.",
    img: "/video/studio/aclu-v1-poster.jpg",
    video: {
      poster: "/video/studio/aclu-v1-poster.jpg",
      preview: "/video/studio/aclu-v1-preview.mp4",
      full: "/video/studio/aclu-v1.mp4",
      // Source is 640x338: never stretch it full-bleed in the player (max ~1.6x).
      aspectRatio: "640 / 338",
      playerMaxWidth: 1024,
      captions: { src: "/video/studio/aclu-v1.en.vtt", srcLang: "en", label: "English" },
    },
  },
  {
    name: "Podcast",
    type: "podcast",
    added: "2026-12-11",
    category: "Podcast",
    format: "Video podcast",
    runtime: "1:04",
    tagline: "Conversation, framed like a show.",
    description:
      "We produce podcasts end to end: a styled set, multi-camera coverage, professional audio and a polished edit with cinematic touches, so every episode looks as good as it sounds.",
    img: "/video/studio/podcast-v2-poster.jpg",
    video: {
      poster: "/video/studio/podcast-v2-poster.jpg",
      preview: "/video/studio/podcast-v2-preview.mp4",
      full: "/video/studio/podcast-v2.mp4",
      captions: { src: "/video/studio/podcast-v2.en.vtt", srcLang: "en", label: "English" },
    },
  },
  {
    name: "Commercial Production",
    type: "commercial",
    added: "2026-12-11",
    category: "Commercial",
    format: "Commercial spot",
    runtime: "0:47",
    tagline: "Stories that move people to act.",
    description:
      "Narrative-driven commercials with a clear message at the center. A dramatized story that moves from the family table to the exam room, directed and edited to earn trust and prompt action.",
    img: "/video/studio/commercial-v2-poster.jpg",
    video: {
      poster: "/video/studio/commercial-v2-poster.jpg",
      preview: "/video/studio/commercial-v2-preview.mp4",
      full: "/video/studio/commercial-v2.mp4",
      captions: { src: "/video/studio/commercial-v2.en.vtt", srcLang: "en", label: "English" },
      keepBottomClear: true, // the opening's dramatization disclaimer sits bottom-center
    },
  },
];

/** All projects grouped in STUDIO_TYPES order, newest first within a type. */
export function orderedWork(work: StudioWork[] = STUDIO_WORK): StudioWork[] {
  const rank = new Map<string, number>(STUDIO_TYPES.map((t, i) => [t.id, i]));
  return [...work].sort(
    (a, b) => (rank.get(a.type) ?? 99) - (rank.get(b.type) ?? 99) || b.added.localeCompare(a.added),
  );
}

/** Types that at least one project uses, in display order, with counts. */
export function typesInUse(work: StudioWork[] = STUDIO_WORK) {
  return STUDIO_TYPES.map((t) => ({ id: t.id as string, label: t.label as string, count: work.filter((w) => w.type === t.id).length })).filter(
    (t) => t.count > 0,
  );
}
