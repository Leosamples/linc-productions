"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { PlayerOverlay, type StudioVideo } from "@/components/StudioVideoCard";

/** A poster that opens the full film in the shared accessible player (captions, Esc to close, focus return). */
export default function WatchButton({ video, label, sizes, priority = false }: { video: StudioVideo; label: string; sizes: string; priority?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={() => setOpen(true)}
        className="focus-ring group relative block aspect-video w-full overflow-hidden rounded-xl border border-line bg-raised"
        aria-label={`Watch ${label}`}
      >
        <Image src={video.poster} alt="" fill sizes={sizes} priority={priority} className="object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
        <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-md bg-ink/85 px-3 py-2 text-xs font-semibold text-paper">
          <svg aria-hidden viewBox="0 0 12 12" className="size-3 fill-current"><path d="M2 1l9 5-9 5z" /></svg>
          Watch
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
