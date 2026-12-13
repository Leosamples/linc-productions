import Image from "next/image";
/** An AI-generated stand-in registered for staging only (see ASSET-MANIFEST.md). */
export type Placeholder = { src: string; width: number; height: number; alt: string };

/** Visible tag on staging placeholders, on when NEXT_PUBLIC_SHOW_PLACEHOLDER_TAGS=true. */
const SHOW_TAG = process.env.NEXT_PUBLIC_SHOW_PLACEHOLDER_TAGS === "true";

/**
 * An AI-generated stand-in image. Renders a small "Placeholder image" tag in
 * dev and staging so it is never mistaken for real work.
 */
export default function PlaceholderImage({
  image,
  sizes,
  className = "",
  imgClassName = "object-cover",
  priority = false,
}: {
  image: Placeholder;
  sizes: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}) {
  if (process.env.NODE_ENV !== "production" && !image.alt.startsWith("Illustrative image:")) {
    throw new Error(`Placeholder alt text must start with "Illustrative image:" (${image.src})`);
  }
  return (
    <div className={`relative overflow-hidden ${className}`} data-placeholder="true">
      <Image src={image.src} alt={image.alt} fill sizes={sizes} priority={priority} className={imgClassName} />
      {SHOW_TAG && (
        <span className="absolute left-3 top-3 z-10 rounded-sm bg-[#F2A65A] px-2 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.08em] text-ink">
          Placeholder image
        </span>
      )}
    </div>
  );
}
