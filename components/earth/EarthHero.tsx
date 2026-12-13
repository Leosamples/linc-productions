"use client";

import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/site/Button";
import { HERO } from "@/content/home";
import { isMotionPaused, onMotionChange } from "@/lib/motion";
import type { EarthScene } from "./earthScene";

type Mode = "static" | "scroll";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 before a, 1 after b, smooth between. */
const ramp = (p: number, a: number, b: number) => {
  const t = clamp01((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * Home hero. Earth is the environment: a full-viewport 3D horizon.
 *
 * Scroll sequence (one short sticky stage, ~1.5 screens of travel, no
 * scroll-jacking): 01 arrival above Earth with the headline and CTAs; 02 the
 * camera travels along the horizon and the second line arrives; 03 a
 * horizon-shaped mask reveals a real frame from Linc's own production.
 *
 * The server renders the "static" mode: the still horizon (a render of the
 * same NASA-textured scene), all copy and both CTAs, and the production frame
 * as a normal block below. That is what visitors get with no JavaScript or
 * with reduced motion. With JavaScript, the sticky sequence takes over; the
 * 3D canvas loads after first paint, and the still stays if WebGL fails.
 */
export default function EarthHero() {
  const [mode, setMode] = useState<Mode>("static");
  const [live, setLive] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const s1 = useRef<HTMLDivElement>(null);
  const s2 = useRef<HTMLParagraphElement>(null);
  const s3 = useRef<HTMLDivElement>(null);
  const cut = useRef<HTMLDivElement>(null);
  const cutImg = useRef<HTMLImageElement>(null);
  const shade = useRef<HTMLDivElement>(null);

  // Decide the mode once on the client.
  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setMode("scroll");
  }, []);

  useEffect(() => {
    if (mode !== "scroll") return;
    const section = sectionRef.current!;
    let earth: EarthScene | null = null;
    let raf = 0;
    let disposed = false;
    let last = performance.now();
    let paused = isMotionPaused();
    let visible = true;
    let progress = 0;
    let cutCovers = false;
    const mobile = window.innerWidth < 768;

    const readProgress = () => {
      const r = section.getBoundingClientRect();
      return clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
    };

    // Copy and the cut are plain DOM styles driven by the same progress value.
    const paint = (p: number) => {
      const a1 = 1 - ramp(p, 0.1, 0.28);
      if (s1.current) {
        s1.current.style.opacity = String(a1);
        s1.current.style.transform = `translate3d(0, ${-28 * ramp(p, 0.1, 0.28)}px, 0)`;
        s1.current.style.visibility = a1 < 0.02 ? "hidden" : "visible";
      }
      const a2 = ramp(p, 0.26, 0.36) * (1 - ramp(p, 0.5, 0.58));
      if (s2.current) {
        s2.current.style.opacity = String(a2);
        s2.current.style.transform = `translate3d(0, ${18 * (1 - ramp(p, 0.26, 0.36)) - 18 * ramp(p, 0.5, 0.58)}px, 0)`;
      }
      // Scene 03: the frame rises through a curved mask that echoes the horizon.
      const c = ramp(p, 0.52, 0.84);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const rx = w * 1.5;
      const ry = h * 1.25;
      const top = h * (1.02 - 1.1 * c); // mask's top edge, from below the frame to above it
      if (cut.current) {
        cut.current.style.clipPath = `ellipse(${rx}px ${ry}px at 50% ${top + ry}px)`;
        cut.current.style.visibility = c <= 0 ? "hidden" : "visible";
      }
      if (cutImg.current) cutImg.current.style.transform = `scale(${1.08 - 0.08 * c})`;
      if (shade.current) shade.current.style.opacity = String(ramp(p, 0.45, 0.6) * 0.2);
      const a3 = ramp(p, 0.74, 0.86);
      if (s3.current) {
        s3.current.style.opacity = String(a3);
        s3.current.style.transform = `translate3d(0, ${16 * (1 - a3)}px, 0)`;
      }
      cutCovers = c >= 0.999;
    };

    const size = () => {
      const c = canvasRef.current;
      if (earth && c) earth.resize(c.clientWidth, c.clientHeight);
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(64, now - last);
      last = now;
      if (!visible) return;
      const p = readProgress();
      if (p !== progress) {
        progress = p;
        paint(p);
      }
      if (earth && !cutCovers) {
        if (!paused) earth.addDrift(dt * 0.0000035); // barely perceptible atmospheric movement
        earth.setProgress(p);
        earth.render();
      }
    };

    paint(readProgress());
    raf = requestAnimationFrame(loop);

    // Load Three.js and the textures only once the page is idle.
    const start = () => {
      if (disposed || !canvasRef.current) return;
      const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
      if (nav.connection?.saveData || (nav.deviceMemory !== undefined && nav.deviceMemory < 4)) return;
      // No WebGL: keep the still (and skip loading Three.js at all).
      const probe = document.createElement("canvas");
      if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return;
      import("./earthScene")
        .then(({ createEarthScene }) => {
          if (disposed || !canvasRef.current) return;
          earth = createEarthScene(
            canvasRef.current,
            {
              mobile,
              maxDpr: mobile ? 1.5 : 1.75,
              textures: {
                night: mobile ? "/globe/earth-night-2048.jpg" : "/globe/earth-night-4096.jpg",
                day: mobile ? "/globe/earth-day-1024.jpg" : "/globe/earth-day-2048.jpg",
                clouds: mobile ? "/globe/earth-clouds-1024.jpg" : "/globe/earth-clouds-2048.jpg",
              },
            },
            () => {
              if (disposed) return;
              size();
              earth!.setProgress(readProgress());
              earth!.render();
              setLive(true);
            },
          );
          if (earth) size();
        })
        .catch(() => {});
    };
    const idle = typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(start, { timeout: 2000 }) : window.setTimeout(start, 800);

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(section);
    const onResize = () => {
      size();
      paint(readProgress());
    };
    window.addEventListener("resize", onResize);
    const offMotion = onMotionChange((p) => (paused = p));
    const canvas = canvasRef.current;
    const onLost = (e: Event) => {
      e.preventDefault();
      setLive(false);
      earth = null;
    };
    canvas?.addEventListener("webglcontextlost", onLost);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      else clearTimeout(idle);
      io.disconnect();
      window.removeEventListener("resize", onResize);
      canvas?.removeEventListener("webglcontextlost", onLost);
      offMotion();
      earth?.dispose();
    };
  }, [mode]);

  const scroll = mode === "scroll";

  return (
    <>
      <section
        ref={sectionRef}
        aria-labelledby="hero-title"
        data-mode={mode}
        className={`relative -mt-[4.5rem] bg-[#030405] ${scroll ? "h-[250vh]" : ""}`}
      >
        <div className={`${scroll ? "sticky top-0" : "relative"} h-[100svh] min-h-[36rem] overflow-hidden`}>
          {/* Still horizon: first paint, reduced motion, no WebGL, no JavaScript. */}
          <picture>
            <source media="(max-width: 767px)" srcSet="/globe/horizon-mobile.jpg" />
            <img
              src="/globe/horizon-desktop.jpg"
              alt=""
              fetchPriority="high"
              className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${live ? "opacity-0" : "opacity-100"}`}
            />
          </picture>
          {scroll && <canvas ref={canvasRef} aria-hidden className={`absolute inset-0 size-full transition-opacity duration-700 ${live ? "opacity-100" : "opacity-0"}`} />}

          <div ref={shade} aria-hidden className="pointer-events-none absolute inset-0 bg-[#030405] opacity-0" />

          {/* Legibility: a soft top shade for the floating nav and the headline's negative space (above the cut too). */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-1/2 bg-gradient-to-b from-[#030405]/80 via-[#030405]/30 to-transparent" />

          {/* Scene 01: arrival */}
          <div ref={s1} className="absolute inset-x-0 top-0 z-[2] pt-[calc(4.5rem+8svh)] md:pt-[calc(4.5rem+9vh)]">
            <div className="container-edit">
              <p className="label text-[#9FB8D9]">{HERO.eyebrow}</p>
              <h1 id="hero-title" className="mt-5 max-w-[15ch] font-heading text-[2.75rem] font-medium leading-[0.98] tracking-[-0.035em] text-paper sm:text-6xl lg:text-[5.4rem]">
                {HERO.headline}
              </h1>
              <p className="mt-6 max-w-[34rem] text-[1.02rem] leading-relaxed text-paper/85 md:text-lg">{HERO.support}</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                <ButtonLink href={HERO.primary.href}>{HERO.primary.label}</ButtonLink>
                <a href={HERO.secondary.href} className="tap focus-ring rounded-sm text-sm font-semibold text-paper underline decoration-paper/40 underline-offset-[6px] hover:decoration-paper">
                  {HERO.secondary.label}
                </a>
              </div>
            </div>
          </div>

          {scroll && (
            <>
              {/* Scene 02: perspective shift */}
              <p ref={s2} className="absolute inset-x-0 z-[2] top-[26svh] text-center opacity-0 md:top-[24vh]">
                <span className="container-edit block font-heading text-[2.1rem] font-medium leading-[1.05] tracking-[-0.03em] text-paper md:text-6xl">
                  {HERO.scene2}
                </span>
              </p>

              {/* Scene 03: from world to work */}
              <div ref={cut} className="absolute inset-0 overflow-hidden" style={{ visibility: "hidden" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img ref={cutImg} src={HERO.cut.src} alt={HERO.cut.alt} loading="lazy" decoding="async" className="size-full origin-bottom object-cover object-[26%_50%] landscape:object-center" />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#030405]/90 via-[#030405]/25 to-[#030405]/10" />
              </div>
              <div ref={s3} className="absolute inset-x-0 z-[2] bottom-[10svh] opacity-0">
                <div className="container-edit">
                  <p className="max-w-[14ch] font-heading text-[2.4rem] font-medium leading-[1] tracking-[-0.03em] text-paper md:text-7xl">{HERO.scene3}</p>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Static modes: scenes 02 and 03 as ordinary content, nothing hidden. */}
      {!scroll && (
        <section aria-label="From possibility to production" className="bg-[#030405]">
          <div className="container-edit py-16 md:py-24">
            <p className="max-w-3xl font-heading text-3xl font-medium leading-[1.05] text-paper md:text-5xl">{HERO.scene2}</p>
          </div>
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={HERO.cut.src} alt={HERO.cut.alt} loading="lazy" decoding="async" className="aspect-[16/9] w-full object-cover md:aspect-[21/9]" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#030405]/85 via-transparent to-transparent" />
            <p className="container-edit absolute inset-x-0 bottom-8 font-heading text-3xl font-medium text-paper md:bottom-14 md:text-6xl">{HERO.scene3}</p>
          </div>
        </section>
      )}
    </>
  );
}
