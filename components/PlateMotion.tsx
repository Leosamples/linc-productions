"use client";

import { useEffect, useRef } from "react";
import { isMotionPaused } from "@/lib/motion";

const TRAVEL = 40; // px, maximum parallax travel

/**
 * Slow vertical parallax for a section plate (at most 40px over the section's
 * pass through the viewport). Off under prefers-reduced-motion and while the
 * site-wide "Pause motion" is on.
 */
export default function PlateMotion({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let visible = false;

    const update = () => {
      raf = 0;
      if (reduce.matches || isMotionPaused()) {
        el.style.transform = "";
        return;
      }
      const r = host.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // -1 when the section enters at the bottom, +1 when it leaves at the top
      const p = Math.max(-1, Math.min(1, ((vh - r.top) / (vh + r.height)) * 2 - 1));
      el.style.transform = `translate3d(0, ${(-p * TRAVEL) / 2}px, 0)`;
    };
    const onScroll = () => {
      if (visible && !raf) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) onScroll();
    });
    io.observe(host);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("lp:motion", onScroll);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("lp:motion", onScroll);
    };
  }, []);

  return (
    <div ref={ref} className="plate-layer">
      {children}
    </div>
  );
}
