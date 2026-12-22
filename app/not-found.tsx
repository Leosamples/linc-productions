import Link from "next/link";
import Plate from "@/components/Plate";

export const metadata = { title: { absolute: "Page not found | Linc Productions" } };

export default function NotFound() {
  return (
    <section className="relative isolate">
<Plate variant="cta" bloom="center" />
<div className="container-edit py-28 text-center md:py-40">
      <span className="section-no">404</span>
      <h1 className="mx-auto mt-4 max-w-xl font-heading text-4xl text-paper md:text-5xl">This page doesn&rsquo;t exist.</h1>
      <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-muted">
        The link may be old, or the page may have moved.
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
        <Link href="/" className="focus-ring rounded-md border border-chrome/40 px-7 py-3 text-sm text-paper hover:border-accent hover:text-accent">
          Back to home
        </Link>
        <Link href="/portfolio" className="focus-ring rounded-md border border-white/15 px-7 py-3 text-sm text-paper hover:border-accent hover:text-accent">
          See the portfolio
        </Link>
      </div>
    </div>
</section>
  );
}
