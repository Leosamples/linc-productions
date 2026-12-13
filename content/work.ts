/**
 * Staged project records for Our Work (directive §07). Built only from what is
 * already in the public portfolio (components/studioData.ts). Each field
 * carries a verification flag; "unverified" fields are shown cautiously or not
 * at all, and are listed in REVIEW-ITEMS.md for the founder to confirm.
 *
 * Hidden-client rule: the commercial's client is never named anywhere.
 */
import { STUDIO_WORK, type StudioWork } from "@/components/studioData";

export type Verified = "approved" | "from-site" | "unverified";
export type PublicationStatus = "published" | "staged" | "hidden";

export type ProjectRecord = {
  slug: string;
  name: string;
  /** Client name, only when approved for display. */
  client: { value: string | null; status: Verified };
  category: string;
  role: { value: string; status: Verified };
  brief: { value: string; status: Verified };
  why: { value: string | null; status: Verified };
  media: StudioWork;
  publication: PublicationStatus;
};

const byName = (n: string) => STUDIO_WORK.find((w) => w.name === n)!;

export const PROJECTS: ProjectRecord[] = [
  {
    slug: "60-years-in-their-own-words",
    name: "60 Years, In Their Own Words",
    client: { value: byName("60 Years, In Their Own Words").client ?? null, status: "approved" },
    category: "Documentary film",
    role: { value: "Interview direction, story and edit", status: "from-site" },
    brief: {
      value:
        "A documentary-style anniversary film built around on-camera interviews, archival and exterior footage, with a clean, branded edit that tells a long history in under five minutes.",
      status: "from-site",
    },
    why: { value: "A milestone told by the people who lived it.", status: "from-site" },
    media: byName("60 Years, In Their Own Words"),
    publication: "published",
  },
  {
    slug: "video-podcast",
    name: "Video podcast",
    client: { value: null, status: "unverified" },
    category: "Podcast production",
    role: { value: "Set styling, multi-camera recording, audio and edit", status: "from-site" },
    brief: {
      value: "A conversation framed like a show: a styled set, multi-camera coverage, professional audio and an edit with cinematic touches.",
      status: "from-site",
    },
    why: { value: null, status: "unverified" },
    media: byName("Podcast"),
    publication: "published",
  },
  {
    slug: "commercial",
    name: "Commercial",
    client: { value: null, status: "approved" }, // hidden by rule, never displayed
    category: "Commercial",
    role: { value: "Direction and edit", status: "from-site" },
    brief: {
      value: "A dramatized, narrative-driven spot that moves from the family table to the exam room, directed and edited to earn trust and prompt action.",
      status: "from-site",
    },
    why: { value: null, status: "unverified" },
    media: byName("Commercial Production"),
    publication: "published",
  },
];
