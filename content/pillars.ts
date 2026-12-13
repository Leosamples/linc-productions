/**
 * The four pillars (directive §08). Used on the home page and /what-we-build.
 * Capabilities and deliverables describe work Linc already offers on the
 * current site (services, studio and portfolio pages); nothing new is promised.
 */
export type Pillar = {
  no: string;
  slug: string;
  title: string;
  summary: string;
  purpose: string;
  capabilities: string[];
  deliverables: string[];
  value: string;
};

export const PILLARS: Pillar[] = [
  {
    no: "01",
    slug: "brand-systems",
    title: "Brand Systems",
    summary: "Positioning, messaging and identity, so everything you make says the same thing.",
    purpose: "Decide what you stand for and how you say it before money goes into content, film or a website.",
    capabilities: ["Positioning and strategy", "Messaging and voice", "Visual identity", "Creative direction"],
    deliverables: ["Logo, type and color system", "Voice and messaging guide", "Brand guidelines your team can use"],
    value: "A clear brand your team can apply without asking, and a single reference every later project is measured against.",
  },
  {
    no: "02",
    slug: "content-systems",
    title: "Content Systems",
    summary: "Recurring editorial content and executive media that build authority over time.",
    purpose: "Keep you visible between big launches with content planned around what you want to be known for.",
    capabilities: ["Editorial planning", "Executive media and interviews", "Photo and video libraries", "Social content"],
    deliverables: ["Content calendar", "Photo and video library shot for reuse", "Social post templates"],
    value: "A steady, recognizable presence that does not depend on starting from a blank page every month.",
  },
  {
    no: "03",
    slug: "growth-systems",
    title: "Growth Systems",
    summary: "Websites, funnels and digital journeys that turn attention into conversations.",
    purpose: "Give people a clear place to go once your story reaches them, and a simple way to take the next step.",
    capabilities: ["Website design and build", "Landing pages and funnels", "Booking and contact flows", "Tracking and reporting"],
    deliverables: ["Website, designed and built in-house", "Landing pages and inquiry forms", "Tracking that shows where each inquiry came from"],
    value: "A website and inquiry path that match the quality of the brand, and data on which channels actually bring people in.",
  },
  {
    no: "04",
    slug: "production",
    title: "Production",
    summary: "Cinematic films, commercials, photography and podcasts, made in-house.",
    purpose: "Show the brand at full quality, with real people and real places, in the formats people actually watch.",
    capabilities: ["Brand and documentary films", "Commercials", "Photography and art direction", "Podcast production"],
    deliverables: ["Films from script to final color", "Commercial spots and cut-downs", "Multi-camera podcast episodes", "Editorial and product photography"],
    value: "Work that carries the brand on its own, made by the same team that shaped the strategy behind it.",
  },
];

export const PILLARS_TOGETHER =
  "Each pillar works alone, and each makes the others stronger. Brand Systems decide the message. Content and Production carry it to people. Growth Systems give them somewhere to act on it. When one team holds all four, a film, a post and a landing page all say the same thing.";
