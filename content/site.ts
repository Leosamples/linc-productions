/** Site-wide navigation and links (REBUILD-PLAN.md §2). */

// The real, authenticated Executive Client sign-in (the Linc OS app).
export const CLIENT_SIGN_IN = "https://linc-os.vercel.app/client-sign-in";

export const NAV = [
  { href: "/work", label: "Our Work" },
  { href: "/what-we-build", label: "What We Build" },
  { href: "/partnerships", label: "Executive Partnerships" },
  { href: "/about", label: "About" },
  { href: "/linc-os", label: "Linc OS" },
] as const;

export const DISCOVERY = { href: "/strategy", label: "Executive Discovery" } as const;
