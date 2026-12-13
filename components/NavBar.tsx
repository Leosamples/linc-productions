"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { CLIENT_SIGN_IN, DISCOVERY, NAV } from "@/content/site";

/**
 * Seven-part navigation: Home (logo), Our Work, What We Build, Executive
 * Partnerships, About, Linc OS, and Executive Discovery (the one filled
 * button). "Client sign-in" goes to the real Linc OS login.
 */
export default function NavBar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  // Home: the nav floats over the Earth hero, then turns solid once the hero has passed.
  const [overHero, setOverHero] = useState(pathname === "/");
  useEffect(() => {
    if (pathname !== "/") {
      setOverHero(false);
      return;
    }
    const hero = document.querySelector<HTMLElement>("[aria-labelledby='hero-title']");
    const read = () => setOverHero(!!hero && hero.getBoundingClientRect().bottom > 72);
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [pathname]);

  // Mobile menu: Esc closes and returns focus to the menu button.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    menuRef.current?.querySelector<HTMLElement>("a")?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className={`sticky top-0 z-50 border-b transition-colors duration-300 ${overHero && !open ? "border-transparent bg-transparent" : "border-line bg-ink"}`}>
      <div className="container-edit flex h-[4.5rem] items-center justify-between gap-6">
        <Link href="/" className="focus-ring flex shrink-0 items-center gap-3 rounded-sm" aria-label="Linc Productions, home">
          <Image src="/images/logo-mark.png" alt="" width={680} height={390} priority className="h-7 w-auto md:h-8" />
          <span className="font-logo text-sm tracking-[0.08em] text-paper lg:hidden xl:inline">Linc Productions</span>
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-6 whitespace-nowrap text-sm">
            {NAV.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={`tap focus-ring rounded-sm transition-colors hover:text-paper ${
                    isActive(l.href) ? "text-paper underline decoration-accent decoration-2 underline-offset-8" : "text-paper/75"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-5 whitespace-nowrap lg:flex">
          <a href={CLIENT_SIGN_IN} className="tap focus-ring rounded-sm text-sm text-paper/75 hover:text-paper">
            Client sign-in
          </a>
          <Link href={DISCOVERY.href} className="focus-ring rounded-md bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-chrome">
            {DISCOVERY.label}
          </Link>
        </div>

        <button
          ref={buttonRef}
          type="button"
          className="focus-ring -mr-2 flex size-11 flex-col items-center justify-center gap-1.5 rounded-md lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <span className={`h-px w-5 bg-paper transition-transform ${open ? "translate-y-[3.5px] rotate-45" : ""}`} />
          <span className={`h-px w-5 bg-paper transition-transform ${open ? "-translate-y-[3.5px] -rotate-45" : ""}`} />
        </button>
      </div>

      {open && (
        <div id="mobile-menu" ref={menuRef} className="border-t border-line bg-ink lg:hidden">
          <nav aria-label="Mobile" className="container-edit flex flex-col py-4">
            <Link href="/" className="focus-ring rounded-sm py-3 text-base text-paper">Home</Link>
            {NAV.map((l) => (
              <Link key={l.href} href={l.href} aria-current={isActive(l.href) ? "page" : undefined} className="focus-ring rounded-sm py-3 text-base text-paper">
                {l.label}
              </Link>
            ))}
            <a href={CLIENT_SIGN_IN} className="focus-ring rounded-sm py-3 text-base text-paper/80">Client sign-in</a>
            <Link href={DISCOVERY.href} className="focus-ring mt-3 rounded-md bg-paper px-4 py-3 text-center text-sm font-semibold text-ink">
              {DISCOVERY.label}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
