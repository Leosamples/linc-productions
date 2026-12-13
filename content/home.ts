/** Home page copy (REBUILD-PLAN.md §6, approved). Voice rules: CLAUDE.md. */

/**
 * Hero copy: verbatim from ~/Downloads/linc-website-revision-v2.md §03 (Scene 01).
 * Scene 02's line is hero option 3 from the rebuild directive (§04); Scene 03's
 * line is the V2 brief's own phrase for that moment.
 */
export const HERO = {
  eyebrow: "Living is not confined",
  headline: "We Build the Presence Behind the Vision.",
  support:
    "Linc Productions combines brand strategy, cinematic storytelling, and digital experiences to help ambitious founders and businesses bring their vision into focus.",
  primary: { href: "/partnerships", label: "Explore a Partnership" },
  secondary: { href: "/work", label: "View Our Work" },
  scene2: "Strategy gives it direction. Story gives it power.",
  scene3: "From possibility to production.",
  /** Real frame from Linc's own podcast production (no show or client named). */
  cut: {
    src: "/video/studio/podcast-v2-wide.jpg",
    alt: "Two people in conversation on a green sofa in a styled studio set, a frame from a Linc Productions video podcast.",
  },
} as const;

export const APPROACH = [
  { title: "Strategy", desc: "We start with what you want to be known for and who needs to hear it, then agree on the message before anything is made." },
  { title: "Story", desc: "That message becomes a story people can see and repeat: on camera, in your own words, and in the way your brand looks." },
  { title: "Systems", desc: "The story is built into the places people meet you, like your website, your content and the path from first visit to first conversation." },
  { title: "Execution", desc: "One team plans, films, designs and builds it, so nothing is lost between a strategist, a production crew and a web agency." },
] as const;
