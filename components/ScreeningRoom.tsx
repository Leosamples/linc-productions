"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { PlayerOverlay } from "@/components/StudioVideoCard";
import { typesInUse, type StudioWork } from "@/components/studioData";
import { isMotionPaused, onMotionChange } from "@/lib/motion";

const EASE = [0.16, 1, 0.3, 1] as const; // slow ease-out
const WIPE_MS = 700;

function useMedia(query: string, initial = false) {
  const [match, setMatch] = useState(initial);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const sync = () => setMatch(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [query]);
  return match;
}

const pad = (n: number) => String(n + 1).padStart(2, "0");
const metaLine = (w: StudioWork) => [w.category, w.format, w.runtime].filter(Boolean).join(" · ");

/**
 * /studio "screening room": an index of projects on the left and one pinned
 * stage on the right (desktop); a stack of wide stages on phones. Only the
 * active stage loads a video, and only on desktop; everything else is a poster.
 */
const firstVideoIn = (list: StudioWork[]) => Math.max(0, list.findIndex((w) => w.video));

export default function ScreeningRoom({ work: all }: { work: StudioWork[] }) {
  const types = useMemo(() => typesInUse(all), [all]);
  const [type, setType] = useState<string>("all");
  const work = useMemo(() => (type === "all" ? all : all.filter((w) => w.type === type)), [all, type]);
  const [active, setActive] = useState(() => firstVideoIn(all));
  const [layer, setLayer] = useState(0); // increments per switch so the newest stage layer sits on top
  const [noWipe, setNoWipe] = useState(false); // applying ?type= on first load: no wipe
  const filterRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [open, setOpen] = useState<number | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const desktop = useMedia("(min-width: 1024px)");
  const finePointer = useMedia("(hover: hover) and (pointer: fine)");
  const reduced = useMedia("(prefers-reduced-motion: reduce)");

  const validType = useCallback((t: string | null) => (t && types.some((x) => x.id === t) ? t : "all"), [types]);

  /** Switch filter: list fades, the stage wipes to the filter's first film. */
  const applyType = useCallback(
    (t: string, opts: { push?: boolean; initial?: boolean } = {}) => {
      const next = validType(t);
      const list = next === "all" ? all : all.filter((w) => w.type === next);
      setType(next);
      setActive(firstVideoIn(list));
      if (opts.initial) setNoWipe(true);
      else {
        setNoWipe(false);
        setLayer((n) => n + 1);
      }
      if (opts.push) {
        const url = next === "all" ? window.location.pathname : `${window.location.pathname}?type=${encodeURIComponent(next)}`;
        window.history.pushState(null, "", url); // shallow: no navigation, nothing reloads
      }
    },
    [all, validType],
  );

  // ?type= on first load (unknown or empty falls back to All) and on Back/Forward.
  useEffect(() => {
    const read = (initial: boolean) => {
      const t = validType(new URLSearchParams(window.location.search).get("type"));
      if (initial && t === "all") return;
      applyType(t, { initial });
    };
    read(true);
    const onPop = () => read(false);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the active filter visible in the scrollable row on phones.
  const firstScroll = useRef(true);
  useEffect(() => {
    if (firstScroll.current) {
      firstScroll.current = false;
      if (type === "all") return; // nothing to reveal on a plain first load
    }
    const el = filterRefs.current[type];
    const row = el?.parentElement;
    if (!el || !row) return;
    // Scroll the row only (never the page).
    row.scrollTo({ left: el.offsetLeft - row.clientWidth / 2 + el.offsetWidth / 2, behavior: reduced ? "auto" : "smooth" });
  }, [type, reduced]);

  const filters = [{ id: "all", label: "All", count: all.length }, ...types];
  const onFilterKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    let n = -1;
    if (e.key === "ArrowRight") n = (i + 1) % filters.length;
    if (e.key === "ArrowLeft") n = (i - 1 + filters.length) % filters.length;
    if (e.key === "Home") n = 0;
    if (e.key === "End") n = filters.length - 1;
    if (n < 0) return;
    e.preventDefault();
    applyType(filters[n].id, { push: true });
    filterRefs.current[filters[n].id]?.focus();
  };
  const activeFilter = filters.find((f) => f.id === type) ?? filters[0];
  const announce = type === "all" ? `Showing all ${work.length} projects` : `Showing ${work.length} ${work.length === 1 ? "project" : "projects"}: ${activeFilter.label}`;
  const listMotion = reduced
    ? { initial: false as const, animate: { opacity: 1 }, exit: { opacity: 1 }, transition: { duration: 0 } }
    : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -4 }, transition: { duration: 0.28, ease: EASE } };

  const select = useCallback(
    (i: number) => {
      if (i === active) return;
      setActive(i);
      setLayer((n) => n + 1);
    },
    [active],
  );

  const openPlayer = (i: number, from: HTMLElement | null) => {
    if (!work[i].video) return;
    returnFocus.current = from;
    setOpen(i);
  };
  const closePlayer = useCallback(() => {
    setOpen(null);
    requestAnimationFrame(() => returnFocus.current?.focus());
  }, []);

  // Roving focus for the vertical tablist: arrows move and select, Enter/Space opens the film.
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    let n = -1;
    if (e.key === "ArrowDown") n = (i + 1) % work.length;
    if (e.key === "ArrowUp") n = (i - 1 + work.length) % work.length;
    if (e.key === "Home") n = 0;
    if (e.key === "End") n = work.length - 1;
    if (n >= 0) {
      e.preventDefault();
      select(n);
      tabRefs.current[n]?.focus();
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && work[i].video) {
      e.preventDefault();
      openPlayer(i, e.currentTarget);
    }
  };

  const hoverTimer = useRef(0);
  const wasActive = useRef(false); // was this row already showing when the press began?
  const current = work[active];

  return (
    <MotionConfig reducedMotion="user">
      {/* ── Project-type filter ─────────────────────────────────────── */}
      <div
        role="tablist"
        aria-label="Filter by project type"
        className="studio-filters -mx-4 mb-10 flex gap-7 overflow-x-auto px-4 lg:mx-0 lg:mb-12 lg:px-0"
      >
        {filters.map((f, i) => {
          const on = f.id === type;
          return (
            <button
              key={f.id}
              ref={(el) => {
                filterRefs.current[f.id] = el;
              }}
              type="button"
              role="tab"
              id={`studio-filter-${f.id}`}
              aria-selected={on}
              aria-controls="studio-filter-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => !on && applyType(f.id, { push: true })}
              onKeyDown={(e) => onFilterKey(e, i)}
              className={`focus-ring relative flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-sm text-[11px] uppercase tracking-[0.12em] transition-colors duration-300 ${
                on ? "text-paper" : "text-muted hover:text-paper/85"
              }`}
            >
              {f.label}
              <span className={`tabular-nums ${on ? "text-accent" : "text-muted"}`}>{f.count}</span>
              {on && (
                <motion.span
                  layoutId="studio-filter-underline"
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-1.5 h-px bg-accent"
                  transition={{ duration: 0.45, ease: EASE }}
                />
              )}
            </button>
          );
        })}
      </div>
      <p className="vh" aria-live="polite">{announce}</p>

      <div id="studio-filter-panel" role="tabpanel" aria-labelledby={`studio-filter-${type}`}>
      {/* ── Desktop: index + pinned stage ───────────────────────────── */}
      <div className="hidden lg:grid lg:grid-cols-[35fr_65fr] lg:gap-16 xl:gap-20">
        <div>
          <p id="studio-index-help" className="vh">
            Use the up and down arrow keys to preview a project. Press Enter to play the film.
          </p>
          <AnimatePresence mode="wait" initial={false}>
          <motion.div key={type} {...listMotion} role="tablist" aria-orientation="vertical" aria-label="Studio projects" aria-describedby="studio-index-help">
            {work.map((w, i) => {
              const on = i === active;
              return (
                <button
                  key={w.name}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`studio-tab-${i}`}
                  aria-selected={on}
                  aria-controls="studio-stage"
                  tabIndex={on ? 0 : -1}
                  onPointerDown={() => {
                    wasActive.current = on;
                  }}
                  onClick={(e) => {
                    // A click on the row already on stage plays it; on any other row it selects.
                    if (wasActive.current && e.detail > 0) openPlayer(i, e.currentTarget);
                    else select(i);
                    wasActive.current = false;
                  }}
                  onFocus={() => select(i)}
                  onKeyDown={(e) => onTabKey(e, i)}
                  onMouseEnter={() => {
                    window.clearTimeout(hoverTimer.current);
                    hoverTimer.current = window.setTimeout(() => select(i), 140);
                  }}
                  onMouseLeave={() => window.clearTimeout(hoverTimer.current)}
                  className="focus-ring group relative block w-full border-b border-line py-7 text-left first:border-t"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -left-5 top-[2.35rem] h-px w-3 bg-accent transition-opacity duration-500 ${on ? "opacity-100" : "opacity-0"}`}
                  />
                  <span className="flex items-baseline gap-5">
                    <span className={`text-xs tabular-nums tracking-[0.12em] transition-colors duration-500 ${on ? "text-accent" : "text-muted"}`}>
                      {pad(i)}
                    </span>
                    <span>
                      <span
                        className={`block font-heading text-[2rem] leading-[1.05] transition-colors duration-500 xl:text-[2.4rem] ${
                          on ? "text-paper" : "text-paper/50 group-hover:text-paper/80"
                        }`}
                      >
                        {w.name}
                      </span>
                      <span className="mt-2 block text-[11px] uppercase tracking-[0.12em] text-muted">{metaLine(w)}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </motion.div>
          </AnimatePresence>
        </div>

        <div className="relative">
          <div className="sticky top-28">
            <div id="studio-stage" role="tabpanel" aria-labelledby={`studio-tab-${active}`}>
              <Stage
                work={current}
                layer={layer}
                noWipe={noWipe}
                desktop={desktop}
                finePointer={finePointer}
                reduced={reduced}
                onOpen={(el) => openPlayer(active, el)}
              />
              <StageNotes work={current} />
            </div>
          </div>
        </div>
      </div>

      {/* ── Phones and tablets: a stack of wide stages (posters only) ── */}
      <AnimatePresence mode="wait" initial={false}>
      <motion.ol key={type} {...listMotion} className="flex flex-col gap-14 lg:hidden">
        {work.map((w, i) => (
          <li key={w.name}>
            {w.video ? (
              <button
                type="button"
                onClick={(e) => openPlayer(i, e.currentTarget)}
                aria-label={`Play video: ${w.name}`}
                aria-haspopup="dialog"
                className="focus-ring relative block aspect-video w-full overflow-hidden bg-black"
              >
                <Image src={w.video.poster} alt="" fill sizes="100vw" className="object-cover" style={w.video.posterPosition ? { objectPosition: w.video.posterPosition } : undefined} />
                <Grain />
                <span
                  aria-hidden="true"
                  className={`absolute left-4 flex items-center gap-2 rounded-md border border-paper/25 bg-ink/70 px-3 py-1.5 text-xs text-paper backdrop-blur-sm ${w.video.keepBottomClear ? "top-4" : "bottom-4"}`}
                >
                  <PlayGlyph /> Play
                </span>
              </button>
            ) : (
              <div className="relative aspect-video w-full overflow-hidden bg-black">
                <Image src={w.img} alt="" fill sizes="100vw" className="object-cover" />
                <Grain />
              </div>
            )}
            <div className="mt-5 flex items-baseline gap-4">
              <span className="text-xs tabular-nums tracking-[0.12em] text-muted">{pad(i)}</span>
              <div>
                <h2 className="font-heading text-2xl leading-tight text-paper">{w.name}</h2>
                <p className="mt-1.5 text-[11px] uppercase tracking-[0.12em] text-muted">{metaLine(w)}</p>
                {w.client && <p className="mt-1 text-xs text-muted">Client: {w.client}</p>}
                <p className="mt-3 text-sm leading-relaxed text-paper/85">{w.tagline}</p>
                <Link href="/strategy" className="tap mt-1 inline-block focus-ring rounded-sm text-sm text-muted transition-colors hover:text-accent">
                  Discuss this project →
                </Link>
              </div>
            </div>
          </li>
        ))}
      </motion.ol>
      </AnimatePresence>
      </div>

      {open !== null && work[open].video && (
        <PlayerOverlay video={work[open].video!} label={`${work[open].name} video`} onClose={closePlayer} />
      )}
    </MotionConfig>
  );
}

/* ── Stage ─────────────────────────────────────────────────────────── */

function Stage({
  work,
  layer,
  noWipe,
  desktop,
  finePointer,
  reduced,
  onOpen,
}: {
  work: StudioWork;
  layer: number;
  noWipe: boolean;
  desktop: boolean;
  finePointer: boolean;
  reduced: boolean;
  onOpen: (el: HTMLElement) => void;
}) {
  const video = work.video;
  const [held, setHeld] = useState(false); // site-wide "Pause motion"
  const [userPaused, setUserPaused] = useState(false);
  const [userPlayed, setUserPlayed] = useState(false); // reduced motion: visitor chose to play
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHeld(isMotionPaused());
    return onMotionChange(setHeld);
  }, []);
  // New project on the stage: start from its own default state.
  useEffect(() => {
    setUserPaused(false);
    setUserPlayed(false);
  }, [work.name]);

  const wantsPlay = !!video && desktop && (reduced ? userPlayed : !userPaused && !held);
  const showVideo = !!video && desktop && (!reduced || userPlayed);

  // Drive the current layer's preview (an outgoing layer may still be wiping away;
  // a shared ref would be cleared when it unmounts, so look the video up by source).
  useEffect(() => {
    const vids = boxRef.current?.querySelectorAll<HTMLVideoElement>("video") ?? [];
    vids.forEach((v) => {
      const mine = !!video && v.getAttribute("src") === video.preview;
      if (mine && wantsPlay) v.play().catch(() => {});
      else v.pause();
    });
  }, [wantsPlay, work.name, showVideo, video]);

  const playing = wantsPlay;
  const playCursor = !!video && finePointer && cursor;

  return (
    <div className="relative">
      <div
        ref={boxRef}
        className={`relative aspect-video w-full overflow-hidden bg-black ${video && finePointer ? "cursor-none" : ""}`}
        onMouseMove={(e) => {
          if (!video || !finePointer) return;
          const r = e.currentTarget.getBoundingClientRect();
          setCursor({ x: e.clientX - r.left, y: e.clientY - r.top });
        }}
        onMouseLeave={() => setCursor(null)}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={`${work.name}-${layer}`}
            className="absolute inset-0"
            style={{ zIndex: layer + 1 }}
            initial={reduced || noWipe ? false : { clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: "inset(0 0% 0 0)" }}
            exit={{ clipPath: "inset(0 0% 0 0)", transition: { duration: reduced ? 0 : WIPE_MS / 1000 } }}
            transition={{ duration: reduced ? 0 : WIPE_MS / 1000, ease: EASE }}
          >
            <Image
              src={video ? video.poster : work.img}
              alt=""
              fill
              sizes="65vw"
              priority
              className="object-cover"
              style={video?.posterPosition ? { objectPosition: video.posterPosition } : undefined}
            />
            {showVideo && video && (
              <video
                key={video.preview}
                src={video.preview}
                muted
                loop
                playsInline
                preload="none"
                aria-hidden="true"
                tabIndex={-1}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
          </motion.div>
        </AnimatePresence>

        <Grain />
        {/* Faint vignette, stage only */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[90] bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.45)_100%)]" />

        {video && (
          <button
            type="button"
            onClick={(e) => onOpen(e.currentTarget)}
            aria-label={`Play video: ${work.name}`}
            aria-haspopup="dialog"
            className={`focus-ring absolute inset-0 z-[95] ${finePointer ? "cursor-none" : ""}`}
          />
        )}

        {playCursor && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute z-[99] flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-1 rounded-full border border-paper/40 bg-ink/55 text-[11px] uppercase tracking-[0.12em] text-paper backdrop-blur-sm"
            style={{ left: cursor!.x, top: cursor!.y }}
          >
            Play
          </span>
        )}

        {video && desktop && (
          <button
            type="button"
            onClick={() => (reduced ? setUserPlayed((p) => !p) : setUserPaused((p) => !p))}
            className={`focus-ring absolute left-4 z-[98] flex min-h-9 cursor-pointer items-center gap-2 rounded-md border border-paper/25 bg-ink/70 px-3.5 py-2 text-xs text-paper backdrop-blur-sm transition-colors hover:border-accent/50 hover:text-accent ${
              video.keepBottomClear ? "top-4" : "bottom-4"
            }`}
          >
            {playing ? <PauseGlyph /> : <PlayGlyph />}
            {playing ? "Pause preview" : "Play preview"}
          </button>
        )}
      </div>
    </div>
  );
}

function StageNotes({ work }: { work: StudioWork }) {
  return (
    <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_auto] xl:gap-12">
      <div>
        <p className="font-heading text-2xl leading-snug text-paper">{work.tagline}</p>
        {work.description && <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-muted">{work.description}</p>}
        <Link href="/strategy" className="tap mt-3 inline-block focus-ring rounded-sm text-sm text-muted transition-colors hover:text-accent">
          Discuss this project →
        </Link>
      </div>
      <dl className="grid h-fit grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.12em] xl:min-w-56">
        {work.category && (<><dt className="text-muted/80">Category</dt><dd className="text-paper/85">{work.category}</dd></>)}
        {work.format && (<><dt className="text-muted/80">Format</dt><dd className="text-paper/85">{work.format}</dd></>)}
        {work.runtime && (<><dt className="text-muted/80">Runtime</dt><dd className="text-paper/85">{work.runtime}</dd></>)}
        {work.client && (<><dt className="text-muted/80">Client</dt><dd className="normal-case tracking-normal text-paper/85">{work.client}</dd></>)}
      </dl>
    </div>
  );
}

/* Film grain: a tiny SVG noise tile at ~5% opacity. */
function Grain() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[89] opacity-[0.05] mix-blend-overlay"
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
      }}
    />
  );
}

function PlayGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="size-2.5 fill-current">
      <path d="M2.5 1.2v9.6L10.5 6z" />
    </svg>
  );
}
function PauseGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="size-2.5 fill-current">
      <path d="M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z" />
    </svg>
  );
}
