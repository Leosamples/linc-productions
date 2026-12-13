import Link from "next/link";
import { CLIENT_SIGN_IN, DISCOVERY, NAV } from "@/content/site";

export default function Footer() {
  const linkCls = "tap focus-ring rounded-sm hover:text-paper";
  return (
    <footer className="border-t border-line bg-ink">
      <div className="container-edit grid gap-10 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:py-20">
        <div>
          <p className="font-logo text-sm tracking-[0.08em] text-paper">Linc Productions</p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            Brand strategy, films and digital experiences for founders, executives and brands.
          </p>
        </div>
        <nav aria-label="Footer">
          <p className="label text-paper">Site</p>
          <ul className="mt-3 space-y-1 text-sm text-muted">
            <li><Link className={linkCls} href="/">Home</Link></li>
            {NAV.map((l) => (
              <li key={l.href}><Link className={linkCls} href={l.href}>{l.label}</Link></li>
            ))}
            <li><Link className={linkCls} href={DISCOVERY.href}>{DISCOVERY.label}</Link></li>
          </ul>
        </nav>
        <div>
          <p className="label text-paper">Clients</p>
          <ul className="mt-3 space-y-1 text-sm text-muted">
            <li><a className={linkCls} href={CLIENT_SIGN_IN}>Client sign-in</a></li>
            <li><Link className={linkCls} href="/portfolio">Full archive</Link></li>
            <li><Link className={linkCls} href="/accessibility">Accessibility</Link></li>
          </ul>
        </div>
      </div>
      <div className="rule" />
      <div className="container-edit py-6 text-xs text-muted">
        <span>© {new Date().getFullYear()} Linc Productions LLC. All rights reserved.</span>
      </div>
    </footer>
  );
}
