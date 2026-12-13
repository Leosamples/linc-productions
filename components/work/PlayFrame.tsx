"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { PlayerOverlay, type StudioVideo } from "@/components/StudioVideoCard";

/**
 * A film frame that opens the full film in the shared accessible player
 * (captions, keyboard, Esc to close, focus returns here). Nothing autoplays:
 * the frame is a still until someone chooses to watch.
 */
export default function PlayFrame({
  video,
  label,
  image,
  sizes,
  className = "",
  imgClassName = "object-cover",
  priority = false,
  cta = "Watch the film",
}: {
  video: StudioVideo;
  label: string;
  image?: string;
  sizes: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  cta?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${cta}: ${label}`}
        className={`focus-ring group relative block w-full overflow-hidden bg-raised text-left ${className}`}
      >
        <Image src={image ?? video.poster} alt="" fill sizes={sizes} priority={priority} className={`transition-transform duration-[900ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.025] ${imgClassName}`} />
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
        <span className="absolute bottom-5 left-5 inline-flex items-center gap-3 text-sm font-semibold text-paper md:bottom-7 md:left-7">
          <span aria-hidden className="grid size-11 place-items-center rounded-full bg-paper text-ink transition-transform duration-300 group-hover:scale-105">
            <svg viewBox="0 0 12 12" className="ml-0.5 size-3.5 fill-current"><path d="M2 1l9 5-9 5z" /></svg>
          </span>
          {cta}
        </span>
      </button>
      {open && (
        <PlayerOverlay
          video={video}
          label={label}
          onClose={() => {
            setOpen(false);
            ref.current?.focus();
          }}
        />
      )}
    </>
  );
}
