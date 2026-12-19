/**
 * Where the home page's one Earth sits on screen, shared between the hero
 * (which moves it: the planet rises in after the portal) and EarthCanvas
 * (which draws it). Units are relative to the viewport so it survives resizes:
 *   x: centre, as a fraction of the width
 *   y: centre, as a multiple of the height, from the top (can be > 1: below the fold)
 *   r: radius, as a multiple of the height
 */
export type EarthPose = { x: number; y: number; r: number };

// The resting pose: the horizon low on the screen, as at the end of the hero
// (and for reduced motion, or before the hero's script starts).
export const RESTING_POSE: EarthPose = { x: 0.61, y: 1.825, r: 1.35 };

let pose: EarthPose = RESTING_POSE;
const listeners = new Set<() => void>();

export function getEarthPose(): EarthPose {
  return pose;
}

export function setEarthPose(next: EarthPose) {
  if (next.x === pose.x && next.y === pose.y && next.r === pose.r) return;
  pose = next;
  listeners.forEach((l) => l());
}

export function onEarthPose(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
