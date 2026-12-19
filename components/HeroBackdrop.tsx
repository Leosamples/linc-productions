"use client";

import { useEffect, useRef } from "react";
import EarthCanvas from "@/components/EarthCanvas";

// The home page's Earth layer: the one photoreal planet (EarthCanvas) that the
// hero's portal opens onto, fixed behind the whole page. SunScrollBackdrop
// fades this layer out (and the Sun in) below the hero. A dark shade fades in
// over the first screen after the hero so the sections stay readable; it never
// dims the planet while the hero is on screen. No video is loaded.
export default function HeroBackdrop() {
  const shadeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const shade = shadeRef.current;
    if (!shade) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const hero = document.getElementById("hero-portal");
      // Distance scrolled past the end of the hero (or from the top if there is none).
      const after = hero ? window.innerHeight - hero.getBoundingClientRect().bottom : window.scrollY;
      const progress = Math.min(Math.max(after / (window.innerHeight * 0.85), 0), 1);
      shade.style.opacity = String(progress);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <EarthCanvas />
      {/* Scroll-driven shade for the sections below the hero */}
      <div ref={shadeRef} className="absolute inset-0 bg-ink/75" style={{ opacity: 0 }} />
    </div>
  );
}
