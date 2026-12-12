import type { StudioVideo } from "@/components/StudioVideoCard";

/**
 * Studio page content.
 *
 * showClient: set to false to hide the client on the documentary card. When it
 * is false nothing on the card, in its labels or in the player names the client.
 * (The film's own titles, logo and dialogue still do, and so do its captions,
 * which transcribe that dialogue.)
 */
export const showClient = true;
const DOCUMENTARY_CLIENT = "ACLU of Georgia";

export type StudioWork = {
  name: string;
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
  { name: "Photography", category: "Photography", format: "Editorial & product", tagline: "Editorial and product photography with art direction.", img: "/images/mood-newspaper.png" },
  { name: "Film", category: "Film", format: "Brand film", tagline: "Brand film and commercial production, concept to final cut.", img: "/images/mood-clapperboard.png" },
  {
    name: "60 Years, In Their Own Words",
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
