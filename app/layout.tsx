import type { Metadata } from "next";
import { Cinzel, Instrument_Serif, Space_Grotesk } from "next/font/google";
import "./globals.css";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";
import MotionToggle from "@/components/MotionToggle";
import { MOTION_BOOT_SCRIPT } from "@/lib/motion";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cinzel",
  display: "swap",
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const grotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Linc Productions — Creative Operating Systems",
    template: "%s — Linc Productions",
  },
  description:
    "Linc Productions builds brand systems, cinematic content, digital platforms, and the operating infrastructure behind serious businesses.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${cinzel.variable} ${instrument.variable} ${grotesk.variable}`} suppressHydrationWarning>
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
