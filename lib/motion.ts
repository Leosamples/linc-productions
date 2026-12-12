/**
 * Site-wide "pause motion" preference for ambient animation (star fields, the
 * Earth/Sun backdrop, the iris, Mars, auto-advancing previews).
 *
 * State lives on <html data-motion="paused"> so CSS animations can pause too,
 * and in localStorage ("lp-motion") so it carries across pages, including the
 * static /portfolio page, which reads the same key.
 *
 * prefers-reduced-motion is handled separately by each component (they render
 * a still frame), so the toggle is hidden for those visitors.
 */
export const MOTION_KEY = "lp-motion";
export const MOTION_EVENT = "lp:motion";

export function isMotionPaused(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.motion === "paused";
}

export function setMotionPaused(paused: boolean) {
  document.documentElement.dataset.motion = paused ? "paused" : "running";
  try {
    localStorage.setItem(MOTION_KEY, paused ? "paused" : "running");
  } catch {}
  window.dispatchEvent(new Event(MOTION_EVENT));
}

export function onMotionChange(cb: (paused: boolean) => void): () => void {
  const h = () => cb(isMotionPaused());
  window.addEventListener(MOTION_EVENT, h);
  return () => window.removeEventListener(MOTION_EVENT, h);
}

/** Inline, render-blocking script for <head>: applies a saved "paused" before first paint. */
export const MOTION_BOOT_SCRIPT = `try{if(localStorage.getItem("${MOTION_KEY}")==="paused")document.documentElement.dataset.motion="paused"}catch(e){}`;
