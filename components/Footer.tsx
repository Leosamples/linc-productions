import Link from "next/link";
import Plate from "@/components/Plate";

export default function Footer() {
  return (
    <footer className="relative isolate border-t border-line">
      <Plate variant="cta" bloom="right" />
      <div className="container-edit grid gap-10 py-16 md:grid-cols-[1.3fr_1fr_1fr] md:py-20">
        <div>
          <div className="font-logo text-sm tracking-[0.08em] text-paper">
            Linc Productions
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            A studio for brand identity, websites, films and podcasts.
          </p>
        </div>

        <div>
          <div className="text-sm text-paper">Pages</div>
          <ul className="mt-3 space-y-1 text-sm text-muted">
            <li><Link className="tap hover:text-paper focus-ring rounded-sm" href="/studio">Studio</Link></li>
            <li><Link className="tap hover:text-paper focus-ring rounded-sm" href="/services">Services</Link></li>
            <li><Link className="tap hover:text-paper focus-ring rounded-sm" href="/portfolio">Portfolio</Link></li>
          </ul>
        </div>

        <div>
          <div className="text-sm text-paper">Clients</div>
          <ul className="mt-3 space-y-1 text-sm text-muted">
            <li><Link className="tap hover:text-paper focus-ring rounded-sm" href="/linc-os">Linc OS</Link></li>
            <li><Link className="tap hover:text-paper focus-ring rounded-sm" href="/portal">Client Portal</Link></li>
            <li><Link className="tap hover:text-paper focus-ring rounded-sm" href="/strategy">Strategy Session</Link></li>
          </ul>
        </div>
      </div>

      <div className="rule" />

      <div className="container-edit flex flex-col gap-2 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>© 2026 Linc Productions. All rights reserved.</span>
        <div className="flex gap-5">
          <Link href="/about" className="tap hover:text-paper focus-ring rounded-sm">About</Link>
          <Link href="/accessibility" className="tap hover:text-paper focus-ring rounded-sm">Accessibility</Link>
        </div>
      </div>
    </footer>
  );
}
