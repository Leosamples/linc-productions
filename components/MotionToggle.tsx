"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { isMotionPaused, onMotionChange, setMotionPaused } from "@/lib/motion";

/** Pages with ambient animation that runs longer than five seconds. */
const AMBIENT_ROUTES = new Set(["/", "/services", "/linc-os"]);

/**
 * Visible Pause/Play control for ambient motion (WCAG 2.2.2). Hidden when the
 * visitor already prefers reduced motion, since nothing moves for them.
 */
export default function MotionToggle() {
  const pathname = usePathname();
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true); // assume reduced until measured: no flash of the button

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    setPaused(isMotionPaused());
    mq.addEventListener("change", sync);
    const off = onMotionChange(setPaused);
    return () => {
      mq.removeEventListener("change", sync);
      off();
    };
  }, []);

  if (reduced || !AMBIENT_ROUTES.has(pathname)) return null;

  return (
    <button
      type="button"
      onClick={() => setMotionPaused(!paused)}
      className="focus-ring fixed bottom-4 left-4 z-40 flex min-h-9 items-center gap-2 rounded-full border border-white/15 bg-black/70 px-3.5 py-2 text-xs font-medium text-paper shadow-[0_8px_30px_rgba(0,0,0,0.4)] backdrop-blur-xl transition-colors hover:border-signal/50 hover:text-signal"
    >
      {paused ? (
        <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 fill-current"><path d="M3 1.5v9L10.5 6z" /></svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 fill-current"><path d="M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z" /></svg>
      )}
      {paused ? "Play motion" : "Pause motion"}
    </button>
  );
}
