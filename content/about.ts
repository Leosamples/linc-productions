/**
 * About / Our Studio copy. The founder's working bio and the founder's own
 * account of "Living Is Not Confined" are in the content handoff, which was
 * not available (REVIEW-ITEMS.md #1). BIO stays null until then: nothing
 * biographical is invented. The text below describes only what the company
 * does and how, from the directive and the existing site.
 */
export const ABOUT = {
  headline: "Living is not confined.",
  intro:
    "Linc Productions is a strategic creative company. We help founders, executives and brands build a presence that matches the scale of what they are building, through brand strategy, cinematic storytelling and digital experiences.",
  sections: [
    {
      title: "Why we exist",
      body: "Ambitious people often outgrow the way they are seen. The work moves forward, while the brand, the website and the content stay where they were. We exist to close that gap.",
    },
    {
      title: "A filmmaker's point of view",
      body: "We come to brand work as filmmakers. We look for the real people, places and moments that make a story believable, and we shoot them so they hold attention.",
    },
    {
      title: "Story shapes the brand",
      body: "A brand is the story people tell about you when you are not in the room. We decide what that story should be, then build every film, post and page to support it.",
    },
    {
      title: "Creative expression with strategic clarity",
      body: "The work should move people and it should do a job. We agree on the job first, which leaves the creative work free to be bold.",
    },
  ],
  legal: "Linc Productions LLC",
  bio: null as string | null,
} as const;
