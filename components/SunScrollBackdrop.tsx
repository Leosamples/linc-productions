"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import HeroBackdrop from "@/components/HeroBackdrop";
import SunCanvas from "@/components/SunCanvas";

// Fixed background for the home page: the hero Earth fades out and a rising
// Sun fades in as the visitor scrolls down, and back again on the way up.
//
// The Earth layer is the existing HeroBackdrop, unchanged, so the hero looks
// exactly as before and there is only one Earth video (no hand-off pop).
// The Sun image has a black background; mix-blend-mode: screen makes that
// black see-through, so only the glowing Sun shows.
//
// startAfter: the id of the hero section. The fade then runs over the scroll
// *after* it, so the sections below look as they did before. The Earth layer is
// the hero's own planet, so it is always mounted; the Sun loads only when the
// visitor gets close to it.
export default function SunScrollBackdrop({ startAfter }: { startAfter?: string } = {}) {
  const { scrollY, scrollYProgress } = useScroll();
  const range = useRef<[number, number] | null>(null);
  const [mounted, setMounted] = useState(!startAfter);

  useEffect(() => {
    if (!startAfter) return;
    const el = document.getElementById(startAfter);
    if (!el) {
      setMounted(true);
      return;
    }
    const measure = () => {
      const start = Math.max(0, el.getBoundingClientRect().top + window.scrollY + el.offsetHeight - window.innerHeight);
      const end = document.documentElement.scrollHeight - window.innerHeight;
      range.current = [start, Math.max(start + 1, end)];
      if (window.scrollY > start - window.innerHeight * 1.5) setMounted(true);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [startAfter]);

  useMotionValueEvent(scrollY, "change", (v) => {
    const r = range.current;
    if (!mounted && r && v > r[0] - window.innerHeight * 1.5) setMounted(true);
  });

  const relative = useTransform(scrollY, (v) => {
    const r = range.current;
    return r ? Math.min(1, Math.max(0, (v - r[0]) / (r[1] - r[0]))) : 0;
  });
  const progress = useSpring(startAfter ? relative : scrollYProgress, { stiffness: 90, damping: 24, mass: 0.6, restDelta: 0.0005 });

  const earthOpacity = useTransform(progress, [0.15, 0.7], [1, 0]);
  const sunOpacity = useTransform(progress, [0.3, 0.95], [0, 1]);
  const sunScale = useTransform(progress, [0.3, 0.95], [0.85, 1.1]);
  const sunY = useTransform(progress, [0.3, 0.95], ["12%", "0%"]);
  // The readability overlay belongs to the sections: none over the hero's planet.
  const overlayOpacity = useTransform(progress, [0, 0.04], [startAfter ? 0 : 1, 1]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 overflow-hidden bg-ink"
      style={{ zIndex: -1 }}
    >
      {/* Earth: the page's one planet (the hero's), faded by scroll below the hero.
          Always mounted: the hero's portal opens onto it. */}
      <motion.div className="absolute inset-0" style={{ opacity: earthOpacity }}>
        <HeroBackdrop />
      </motion.div>

      {mounted && (
        <>
          {/* Sun: rises from the bottom. Screen blend removes its black background;
              the mask softens the image's square edges so no box can show. */}
          <motion.div
            className="sun-rise"
            // Reduced motion: globals.css cancels the scale/rise, leaving a plain cross-fade.
            // (Done in CSS rather than here so server and client render the same markup.)
            style={{ opacity: sunOpacity, scale: sunScale, y: sunY, mixBlendMode: "screen" }}
          >
            {/* Animated in WebGL (churning surface, flares); still image as fallback */}
            <SunCanvas visibility={sunOpacity} />
          </motion.div>
        </>
      )}

      {/* Keeps the copy readable where the Sun is brightest */}
      <motion.div className="absolute inset-0 bg-gradient-to-t from-[rgba(5,5,5,0.62)] via-[rgba(5,5,5,0.34)] to-transparent" style={{ opacity: overlayOpacity }} />
    </div>
  );
}
