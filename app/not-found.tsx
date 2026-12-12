import Link from "next/link";

export const metadata = { title: { absolute: "Page not found — Linc Productions" } };

export default function NotFound() {
  return (
    <section className="container-edit py-28 text-center md:py-40">
      <span className="kicker mx-auto justify-center">404</span>
      <h1 className="mx-auto mt-4 max-w-xl font-serif text-4xl text-paper md:text-5xl">This page doesn&rsquo;t exist.</h1>
      <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-muted">
        The link may be old, or the page may have moved.
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
        <Link href="/" className="focus-ring rounded-full bg-paper px-7 py-3 text-sm font-semibold text-ink">
          Back to home
        </Link>
        <Link href="/studio" className="focus-ring rounded-full border border-white/15 px-7 py-3 text-sm text-paper hover:border-signal hover:text-signal">
          See the studio
        </Link>
      </div>
    </section>
  );
}
