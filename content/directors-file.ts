/**
 * THE DIRECTOR'S FILE: structure only (see docs/DIRECTORS-FILE-BRIEF.md).
 *
 * Six narrative chapters from the brief, each with its one-line purpose copied
 * from the brief and empty slots. Nothing here is final:
 * - copy: Ava's approved text, added only once approved.
 * - media: photos and videos Leo supplies. Never generated, never altered.
 * - credits: verified credits only. Never invented.
 * The visual direction is set with Leo later; this file holds no design.
 */

export type DirectorsFileMedia = { kind: "photo" | "video"; src: string; alt: string; caption?: string };
export type DirectorsFileCredit = { label: string; detail: string; source?: string };

export type DirectorsFileChapter = {
  id: string;
  number: string;
  title: string;
  /** One-line purpose, copied from the brief. Leo's voice, so first person. */
  purpose: string;
  /** Approved paragraphs from Ava. Empty until approved. */
  copy: string[];
  /** Leo's real photos and videos. Empty until supplied. */
  media: DirectorsFileMedia[];
  /** Verified credits, features or accomplishments. Empty until verified. */
  credits: DirectorsFileCredit[];
  /** A pull quote slot. Draft until Leo and Ava approve it. */
  pullQuote?: { text: string; status: "draft" | "approved" };
  /** Chapter 04 lists Leo's existing work from the portfolio manifest. */
  showsPortfolio?: boolean;
};

export const DIRECTORS_FILE_TITLE = "The Director's File";

export const DIRECTORS_FILE: DirectorsFileChapter[] = [
  {
    id: "introduction",
    number: "01",
    title: "The Introduction",
    purpose: "Who I am as a filmmaker, director, producer, and founder.",
    copy: [],
    media: [],
    credits: [],
  },
  {
    id: "journey",
    number: "02",
    title: "The Journey",
    purpose: "My creative evolution, experiences, and the moments that shaped my perspective.",
    copy: [],
    media: [],
    credits: [],
  },
  {
    id: "perspective",
    number: "03",
    title: "The Perspective",
    purpose: "How I approach storytelling, human identity, creativity, and brand development.",
    copy: [],
    media: [],
    credits: [],
    pullQuote: { text: "We don't invent an identity for our clients. We uncover what's true and build from there.", status: "draft" },
  },
  {
    id: "selected-work",
    number: "04",
    title: "Selected Work",
    purpose: "A curated presentation of my actual films, projects, and creative contributions.",
    copy: [],
    media: [],
    credits: [],
    showsPortfolio: true,
  },
  {
    id: "press",
    number: "05",
    title: "Press & Recognition",
    purpose: "Verified interviews, publications, features, and professional accomplishments.",
    copy: [],
    media: [],
    credits: [],
  },
  {
    id: "next-chapter",
    number: "06",
    title: "The Next Chapter",
    purpose: "Why I founded Linc Productions, what Living Is Not Confined represents, and what I'm building through the company.",
    copy: [],
    media: [],
    credits: [],
  },
];
