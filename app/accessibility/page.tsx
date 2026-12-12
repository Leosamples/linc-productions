import Link from "next/link";
import Plate from "@/components/Plate";

export const metadata = {
  title: { absolute: "Accessibility | Linc Productions" },
  description: "How Linc Productions approaches accessibility on lincproductions.com, known limitations, and how to reach us.",
};

const CONTACT = "info@lincproductions.com";

const DONE = [
  "A “Skip to content” link as the first stop on every page, and a visible focus outline for keyboard users.",
  "A Pause motion button on pages with ambient animation (the Earth and Sun backdrop, the Mars systems view and the Linc OS iris). Your choice is remembered across pages.",
  "If your device is set to reduce motion, animated backgrounds show a still frame and video previews don’t play on hover.",
  "Video players with labelled controls that open in a focused dialog, close with Esc and return focus to where you were.",
  "Captions tracks on the studio films, form fields with labels and announced errors, and text contrast checked against backgrounds, including text over video and 3D scenes.",
];

const LIMITS = [
  {
    title: "Draft captions",
    body: "Captions on the studio films (the podcast reel, the commercial and the documentary) were generated automatically and are still being reviewed, so they may contain errors, especially in names and places.",
  },
  {
    title: "3D portfolio sphere",
    body: "The portfolio’s rotating sphere is built for dragging. Every piece of work is also available in the Index view (the “Index” button at the top), which works with a keyboard and screen readers, and the sphere’s rotation can be paused.",
  },
  {
    title: "Text over moving imagery",
    body: "We add dark scrims behind text that sits over video and 3D backgrounds, but a very bright frame can briefly lower contrast. Pausing motion holds a single frame.",
  },
  {
    title: "Invoice tool",
    body: "The invoice page is an internal tool. Its fields are labelled, but its editable business-details lines are a simple text area rather than a full form.",
  },
  {
    title: "Third-party pages",
    body: "Payments open on Stripe’s hosted checkout, and the Linc OS client sign-in is a separate application. Those pages follow their own accessibility practices.",
  },
];

export default function AccessibilityPage() {
  return (
    <section className="relative isolate">
<Plate variant="hero" bloom="left" />
<div className="container-edit py-20 md:py-28">
            <h1 className="mt-4 max-w-2xl font-heading text-4xl text-paper md:text-5xl">We want this site to work for everyone who visits it.</h1>
      <p className="mt-6 max-w-copy text-base leading-relaxed text-muted md:text-lg">
        Linc Productions wants this site to work for as many people as possible, whatever device or assistive technology
        they use. We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.1 at Level AA, and we test with
        automated checkers, keyboard-only use and screen-reader spot checks. We haven&rsquo;t had an independent audit.
      </p>

      <div className="mt-14 grid gap-12 md:grid-cols-2">
        <div>
          <h2 className="font-heading text-2xl text-paper">What we&rsquo;ve done</h2>
          <ul className="mt-5 space-y-4 text-sm leading-relaxed text-muted md:text-base">
            {DONE.map((d) => (
              <li key={d} className="flex gap-3">
                <span aria-hidden="true" className="mt-2.5 h-px w-4 shrink-0 bg-accent" />
                <span>{d}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-heading text-2xl text-paper">Known limitations</h2>
          <dl className="mt-5 space-y-5 text-sm leading-relaxed md:text-base">
            {LIMITS.map((l) => (
              <div key={l.title} className="border-b border-line pb-5">
                <dt className="text-paper">{l.title}</dt>
                <dd className="mt-1.5 text-muted">{l.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="mt-16 rounded-xl border border-line p-7 md:p-10">
        <h2 className="font-heading text-2xl text-paper">Tell us about a problem</h2>
        <p className="mt-4 max-w-copy text-sm leading-relaxed text-muted md:text-base">
          If something on this site is hard to use, or you need any of our content in another format, email us at{" "}
          <a href={`mailto:${CONTACT}`} className="text-paper underline underline-offset-4 hover:text-accent focus-ring rounded-sm">
            {CONTACT}
          </a>
          . Tell us the page and what happened, and we&rsquo;ll get back to you as soon as we can.
        </p>
        <p className="mt-6 text-xs text-muted">Last reviewed: December 11, 2026.</p>
      </div>

      <p className="mt-10 text-sm text-muted">
        <Link href="/" className="tap text-paper hover:text-accent focus-ring rounded-sm">
          ← Back to home
        </Link>
      </p>
    </div>
</section>
  );
}
