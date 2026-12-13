import Link from "next/link";
import type { ReactNode } from "react";

type Variant = "primary" | "secondary";

const BASE = "focus-ring inline-flex items-center justify-center gap-2 rounded-md px-6 py-3 text-sm font-semibold transition-colors";
const VARIANTS: Record<Variant, string> = {
  // The one filled, high-contrast action per view.
  primary: "bg-paper text-ink hover:bg-chrome",
  secondary: "border border-chrome/45 text-current hover:border-accent hover:text-accent",
};

/** Button-styled link. External links open in the same tab (the client sign-in is a sibling app). */
export function ButtonLink({ href, variant = "primary", children, className = "" }: { href: string; variant?: Variant; children: ReactNode; className?: string }) {
  const cls = `${BASE} ${VARIANTS[variant]} ${className}`;
  if (/^(https?:|mailto:)/.test(href)) return <a href={href} className={cls}>{children}</a>;
  return <Link href={href} className={cls}>{children}</Link>;
}

/** Plain text link in the accent colour. */
export function TextLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  const cls = `tap focus-ring rounded-sm text-link underline decoration-current/40 underline-offset-4 hover:decoration-current ${className}`;
  if (/^(https?:|mailto:)/.test(href)) return <a href={href} className={cls}>{children}</a>;
  return <Link href={href} className={cls}>{children}</Link>;
}
