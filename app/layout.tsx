import type { Metadata } from "next";
import { Cinzel } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";
import MotionToggle from "@/components/MotionToggle";
import { MOTION_BOOT_SCRIPT } from "@/lib/motion";

/*
 * Type system (see "Design & Copy Rules" in CLAUDE.md). Swap a family here and
 * every page follows: components use --font-heading / --font-body / --font-logo.
 * Fonts are self-hosted from public/fonts (Fontshare, ITF Free Font License).
 * next/font/local generates size-adjusted fallbacks, so swapping causes no layout shift.
 */
const heading = localFont({
  src: [
    { path: "../public/fonts/CabinetGrotesk-Medium.woff2", weight: "500", style: "normal" },
    { path: "../public/fonts/CabinetGrotesk-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-heading",
  display: "swap",
  fallback: ["Helvetica Neue", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

const body = localFont({
  src: [
    { path: "../public/fonts/Switzer-Regular.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/Switzer-Medium.woff2", weight: "500", style: "normal" },
    { path: "../public/fonts/Switzer-Semibold.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-body",
  display: "swap",
  fallback: ["Helvetica Neue", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

// Logotype only: the "Linc Productions" wordmark beside the logo mark.
const logo = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-logo",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Linc Productions | Brand, film and web studio",
    template: "%s | Linc Productions",
  },
  description:
    "Linc Productions makes brand identities, websites, films, commercials and podcasts, and runs every client project through Linc OS, our private client workspace.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} ${logo.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies a saved "pause motion" choice before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        <a href="#main" className="skip-link">Skip to content</a>
        <NavBar />
        <main id="main" tabIndex={-1} className="outline-none">{children}</main>
        <Footer />
        <MotionToggle />
      </body>
    </html>
  );
}
