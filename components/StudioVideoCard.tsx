"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type StudioVideo = {
  poster: string;
  preview: string;
  full: string;
  /** CSS object-position for the poster in the 4:3 frame. */
  posterPosition?: string;
  /**
   * The bottom of the frame carries something that must stay visible (e.g. an
   * on-screen disclaimer): the play badge moves to the top and the preview
   * isn't zoomed on hover.
   */
  keepBottomClear?: boolean;
  /** Source aspect ratio for the full-screen player, e.g. "640 / 338". Defaults to 16:9. */
  aspectRatio?: string;
  /** Cap the player's width (px) so low-resolution sources aren't stretched soft. */
  playerMaxWidth?: number;
  /** WebVTT captions for the full video. */
  captions?: { src: string; srcLang: string; label: string };
};

/**
 * Studio work card with video: poster by default, muted preview loop on hover
 * (desktop pointer, motion allowed), and a full-screen player with sound on
 * click. Nothing video-related downloads until it's needed: the preview on
 * first hover, the full episode only when the player opens.
 */
export default function StudioVideoCard({
  name,
  tagline,
  description,
  video,
  category,
  client,
}: {
  name: string;
  tagline: string;
  description: string;
  video: StudioVideo;
  category?: string;
  client?: string;
}) {
  const { poster, preview, full, posterPosition, keepBottomClear } = video;
  const [hoverPreview, setHoverPreview] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const previewRef = useRef<HTMLVideoElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const hovering = useRef(false);

  // Hover autoplay only for a real hover pointer and when motion is allowed.
  useEffect(() => {
    const hover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setHoverPreview(hover.matches && !reduce.matches);
    update();
    hover.addEventListener("change", update);
    reduce.addEventListener("change", update);
    return () => {
      hover.removeEventListener("change", update);
      reduce.removeEventListener("change", update);
    };
  }, []);

  const playPreview = useCallback(() => {
    const v = previewRef.current;
    if (!v || !hovering.current) return;
    v.play().catch(() => {});
  }, []);

  // preload="none" means setting src alone fetches nothing; play() starts the load.
  useEffect(() => {
    if (previewSrc) playPreview();
  }, [previewSrc, playPreview]);

  const onEnter = () => {
    if (!hoverPreview || open) return;
    hovering.current = true;
    if (!previewSrc) setPreviewSrc(preview); // first hover: the effect above starts it
    else playPreview();
  };

  const stopPreview = useCallback(() => {
    hovering.current = false;
    setPreviewVisible(false);
    const v = previewRef.current;
    if (v) {
      v.pause();
      try {
        v.currentTime = 0;
      } catch {}
    }
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    // Return focus to the card that opened the player.
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  return (
    <div className="group overflow-hidden rounded-sm border border-line" onMouseEnter={onEnter} onMouseLeave={stopPreview}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          stopPreview();
          setOpen(true);
        }}
        className="relative block aspect-[4/3] w-full overflow-hidden focus-ring"
        aria-label={`Play video: ${name}`}
        aria-haspopup="dialog"
      >
        <Image
          src={poster}
          alt=""
          fill
          sizes="(min-width: 640px) 50vw, 100vw"
          style={posterPosition ? { objectPosition: posterPosition } : undefined}
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        {previewSrc && (
          <video
            ref={previewRef}
            src={previewSrc}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={() => hovering.current && setPreviewVisible(true)}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${keepBottomClear ? "" : "scale-105"} transition-opacity duration-500 ${
              previewVisible ? "opacity-100" : "opacity-0"
            }`}
          />
        )}
        <span
          aria-hidden="true"
          className={`absolute ${keepBottomClear ? "top-4" : "bottom-4"} left-4 flex items-center gap-2 rounded-full border border-paper/25 bg-ink/60 px-3 py-1.5 text-xs text-paper backdrop-blur-sm transition-opacity duration-300 ${
            hoverPreview ? "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" : "opacity-100"
          }`}
        >
          <svg viewBox="0 0 12 12" className="size-2.5 fill-current">
            <path d="M2.5 1.2v9.6L10.5 6z" />
          </svg>
          {hoverPreview ? "Watch with sound" : "Play"}
        </span>
      </button>
      <div className="p-6">
        {category && <p className="mb-2 text-xs uppercase tracking-[0.14em] text-muted">{category}</p>}
        <h2 className="font-serif text-xl text-paper">{name}</h2>
        {client && <p className="mt-1 text-xs text-muted">Client: {client}</p>}
        <p className="mt-2 text-sm leading-relaxed text-muted">{tagline}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
        <Link
          href="/strategy"
          className="tap mt-3 inline-block focus-ring rounded-sm text-sm text-muted transition-colors hover:text-signal"
        >
          Discuss this project →
        </Link>
      </div>
      {open && <PlayerOverlay video={video} label={`${name} video`} onClose={close} />}
    </div>
  );
}

export function PlayerOverlay({ video, label, onClose }: { video: StudioVideo; label: string; onClose: () => void }) {
  const { full: src, poster, aspectRatio, playerMaxWidth, captions } = video;
  const closeRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevPad = document.body.style.paddingRight;
    // Lock scroll without the page jumping sideways when the scrollbar disappears.
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (gap > 0) document.body.style.paddingRight = `${gap}px`;
    closeRef.current?.focus();
    videoRef.current?.play().catch(() => {});

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "Tab") {
        // Keep focus inside the dialog (close button <-> video controls).
        const items = [closeRef.current, videoRef.current].filter(Boolean) as HTMLElement[];
        const i = items.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPad;
      videoRef.current?.pause();
    };
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/95 p-4 backdrop-blur-sm md:p-10"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close video"
        className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full border border-paper/25 bg-ink/70 text-paper transition-colors hover:border-signal hover:text-signal focus-ring md:right-6 md:top-6"
      >
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        controls
        playsInline
        preload="none"
        className={`max-h-full w-full rounded-sm bg-black shadow-2xl ${aspectRatio ? "" : "aspect-video"} ${playerMaxWidth ? "" : "max-w-6xl"}`}
        style={{ aspectRatio, maxWidth: playerMaxWidth }}
      >
        {captions && <track kind="captions" src={captions.src} srcLang={captions.srcLang} label={captions.label} />}
      </video>
    </div>,
    document.body,
  );
}
