import fs from "fs";
import path from "path";
import PlateMotion from "@/components/PlateMotion";

export type PlateVariant = "hero" | "mid" | "cta";
export type PlateBloom = "left" | "center" | "right";

/**
 * Atmospheric background for a full-width section. Put it as the first child
 * of a `relative isolate` section. If public/backdrops/backdrop-<variant>.(webp|avif|jpg)
 * exists, that photo is used (served through <picture>, 1200px / 2400px);
 * otherwise a CSS plate is drawn: deep-blue field, off-center bloom, light arc,
 * faint stars. Both get a vignette and 5% grain. Text contrast is handled by the
 * vignette falling to near-black; add a scrim behind text on bright plates.
 */
function photoFor(variant: PlateVariant) {
  const dir = path.join(process.cwd(), "public", "backdrops");
  const has = (f: string) => fs.existsSync(path.join(dir, f));
  const base = `backdrop-${variant}`;
  if (!has(`${base}.jpg`) && !has(`${base}.webp`)) return null;
  return {
    avif: has(`${base}-2400.avif`) ? `/backdrops/${base}-2400.avif` : null,
    webp: has(`${base}-2400.webp`) ? `/backdrops/${base}-2400.webp` : null,
    webpSm: has(`${base}-1200.webp`) ? `/backdrops/${base}-1200.webp` : null,
    fallback: has(`${base}.webp`) ? `/backdrops/${base}.webp` : `/backdrops/${base}.jpg`,
  };
}

export default function Plate({ variant = "mid", bloom = "center" }: { variant?: PlateVariant; bloom?: PlateBloom }) {
  const photo = photoFor(variant);
  return (
    <div aria-hidden="true" className={`plate plate--${variant} plate--${bloom}`}>
      <PlateMotion>
        {photo ? (
          <picture>
            {photo.avif && <source type="image/avif" srcSet={photo.avif} />}
            {photo.webp && <source type="image/webp" media="(min-width: 900px)" srcSet={photo.webp} />}
            {photo.webpSm && <source type="image/webp" srcSet={photo.webpSm} />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.fallback} alt="" className="plate-photo" decoding="async" loading="lazy" />
          </picture>
        ) : (
          <>
            <div className="plate-field" />
            <div className="plate-arc" />
            <div className="plate-stars" />
          </>
        )}
      </PlateMotion>
      <div className="plate-vignette" />
      <div className="plate-grain" />
    </div>
  );
}
