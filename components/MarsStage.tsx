"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createMars } from "@/lib/marsStage";
import { createSky } from "@/lib/marsSky";
import type { Stop } from "@/components/servicesData";
import { isMotionPaused, onMotionChange } from "@/lib/motion";

const TOUR_MS = 7500;
const pad = (n: number) => String(n + 1).padStart(2, "0");

export default function MarsStage({ stops }: { stops: Stop[] }) {
  const skyRef = useRef<HTMLCanvasElement>(null);
  const markersRef = useRef<HTMLDivElement>(null);
  const engine = useRef<{
    focus: (i: number) => void;
    hover: (i: number, silent?: boolean) => void;
    destroy: () => void;
  } | null>(null);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [ok, setOk] = useState(true);
  const [ready, setReady] = useState(false);
  const [hot, setHot] = useState(-1);
  const [tip, setTip] = useState(-1);
  const count = stops.length;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || isMotionPaused()) setPlaying(false);
    const markersEl = markersRef.current;
    const skyEl = skyRef.current;
    if (!markersEl || !markersEl.parentElement) return;
    // A fresh canvas per engine: destroy() releases the WebGL context, so a
    // remount (React Strict Mode does this in development) can't reuse it.
    const canvas = document.createElement("canvas");
    canvas.className = "mars-canvas";
    canvas.setAttribute("aria-hidden", "true");
    markersEl.parentElement.insertBefore(canvas, markersEl);
    const sky = skyEl ? createSky(skyEl) : null;
    const e = createMars({
      canvas,
      markersEl,
      stops,
      onSelect: (n: number) => {
        setI(n);
        setPlaying(false);
      },
      onDrift: () => setPlaying(false),
      onHover: (n: number) => {
        setHot(n);
        // On narrow screens the crater cards are hidden (they'd be cut off);
        // show the hovered crater in the tooltip above the bar instead.
        if (window.matchMedia("(max-width: 759px)").matches) setTip(n);
      },
      onReady: () => setReady(true),
    });
    if (e) engine.current = e;
    else setOk(false);
    return () => {
      sky?.destroy();
      e?.destroy();
      canvas.remove();
      engine.current = null;
    };
  }, [stops]);

  useEffect(() => {
    engine.current?.focus(i);
  }, [i]);

  // Site-wide "Pause motion" also stops the auto tour.
  useEffect(() => onMotionChange((paused) => paused && setPlaying(false)), []);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % count), TOUR_MS);
    return () => window.clearInterval(id);
  }, [playing, count]);

  const select = useCallback((n: number) => {
    setI(n);
    setPlaying(false);
    engine.current?.focus(n);
  }, []);

  const over = (n: number) => {
    setHot(n);
    setTip(n);
    engine.current?.hover(n, true);
  };
  const out = () => {
    setHot(-1);
    setTip(-1);
    engine.current?.hover(-1, true);
  };

  const s = stops[i];
  const prevIdx = (i - 1 + count) % count;
  const nextIdx = (i + 1) % count;

  return (
    <section
      className={`mars-stage${ready ? " ready" : ""}${ok ? "" : " nogl"}`}
      aria-label="Linc Productions services"
    >
      <canvas ref={skyRef} className="mars-sky" aria-hidden="true" />
      <div ref={markersRef} className="mars-markers" />
      <div className="mars-veil" aria-hidden="true" />

      <div className="mars-top">
        <button type="button" className="mars-nav" onClick={() => select(prevIdx)}>
          <span className="mars-dot">{pad(prevIdx)}</span>{" "}
          <span className="mars-nav-t">{stops[prevIdx].short}</span>
          <span className="vh">, previous service: {stops[prevIdx].title}</span>
        </button>
        <Link href="/strategy" className="mars-cta">
          Discuss this project
        </Link>
        <button type="button" className="mars-nav mars-nav-r" onClick={() => select(nextIdx)}>
          <span className="mars-dot">{pad(nextIdx)}</span>{" "}
          <span className="mars-nav-t">{stops[nextIdx].short}</span>
          <span className="vh">, next service: {stops[nextIdx].title}</span>
        </button>
      </div>

      <header className="mars-head">
        <p className="mars-kick">
          {pad(i)} / {String(count).padStart(2, "0")}
        </p>
        <h1 className="mars-h1">We offer six services, all run from one studio.</h1>
      </header>

      <aside className="mars-panel" aria-live="polite" key={s.id}>
        <h2>{s.title}</h2>
        <p>{s.desc}</p>
        <ul>
          {s.includes.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <Link href="/strategy" className="mars-link">
          Book a strategy session
        </Link>
      </aside>

      <div className="mars-bar">
        {tip >= 0 && (
          <div className="mars-tip" role="tooltip">
            <b>{stops[tip].title}</b>
            <span>{stops[tip].desc}</span>
          </div>
        )}
        <button
          type="button"
          className="mars-play"
          aria-label={playing ? "Pause tour" : "Play tour"}
          onClick={() => {
            if (!playing) engine.current?.focus(i);
            setPlaying((p) => !p);
          }}
        >
          {playing ? "❚❚" : "▶"}
        </button>
        <div className="mars-chapters">
          {stops.map((st, n) => (
            <button
              key={st.id}
              type="button"
              className={`mars-ch${n === i ? " on" : ""}${n === hot ? " hot" : ""}`}
              aria-current={n === i}
              onClick={() => select(n)}
              onMouseEnter={() => over(n)}
              onMouseLeave={out}
              onFocus={() => over(n)}
              onBlur={out}
            >
              {pad(n)}
              <span className="vh"> {st.title}</span>
              <i className={playing && n === i ? "run" : ""} />
            </button>
          ))}
        </div>
      </div>

      <a href="#all-services" className="mars-down" aria-label="See all services">
        ↓
      </a>
    </section>
  );
}
