"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import PortalPreview, { type ViewId } from "./PortalPreview";
import { type IconName } from "./icons";

const SHOW_EVENT = "lincos:show";

// ── 04 · Feature grid ───────────────────────────────────────────────
const FEATURES: { n: string; title: string; icon: IconName; body: string; view?: ViewId }[] = [
  { n: "01", title: "Overview", icon: "overview", view: "overview", body: "Current priorities, recent updates and anything waiting on you, on one screen." },
  { n: "02", title: "Roadmap", icon: "roadmap", view: "roadmap", body: "Your project phases and the objective behind each one." },
  { n: "03", title: "Brand and strategy", icon: "brand", body: "Positioning, messaging and identity work as it is written and approved." },
  { n: "04", title: "Content and media", icon: "studio", view: "content", body: "Concepts, content plans and media files shared during production." },
  { n: "05", title: "Meeting notes", icon: "meetings", view: "meetings", body: "A recap of each meeting with the decisions made and who does what next." },
  { n: "06", title: "Reviews", icon: "review", view: "review", body: "Work that needs your feedback, with the comment thread kept beside it." },
  { n: "07", title: "Brand vault", icon: "vault", view: "vault", body: "Approved logos, files and brand assets in one library." },
  { n: "08", title: "Your settings", icon: "workspace", view: "settings", body: "Your account details and which pages your workspace shows." },
];

export function FeatureGrid() {
  const show = (view: ViewId) => {
    window.dispatchEvent(new CustomEvent(SHOW_EVENT, { detail: view }));
    document.getElementById("showcase")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  };
  return (
    <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {FEATURES.map((f) => (
        <li key={f.n} className="lo-card group">
          <span className="section-no">{f.n}</span>
          <h3 className="mt-4 font-heading text-xl text-paper">{f.title}</h3>
          <p className="mt-3 text-paper/80">{f.body}</p>
          {f.view && (
            <button type="button" onClick={() => show(f.view!)} className="focus-ring lo-link mt-5">
              Show in preview<span className="vh">: {f.title}</span>
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

// ── 06 · Showcase (listens for feature-grid "Preview" clicks) ───────
export function Showcase() {
  const [view, setView] = useState<ViewId>("overview");
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    const on = (e: Event) => {
      setView((e as CustomEvent<ViewId>).detail);
      setNonce((n) => n + 1);
    };
    window.addEventListener(SHOW_EVENT, on);
    return () => window.removeEventListener(SHOW_EVENT, on);
  }, []);
  // A preview request from the grid counts as the visitor taking over.
  return <PortalPreview key={nonce} view={view} onViewChange={setView} autoplay={nonce === 0} />;
}

export function HeroPreview() {
  return <PortalPreview compact />;
}

// ── 05 · Client journey ─────────────────────────────────────────────
const STAGES = [
  { n: "01", title: "Discover", lead: "We learn about your business, audience and goals in a strategy session.", body: "" },
  { n: "02", title: "Define", lead: "We agree on your positioning, your main messages and what to make first.", body: "" },
  { n: "03", title: "Build", lead: "The website, films and brand assets get made and shared with you in rounds.", body: "" },
  { n: "04", title: "Evolve", lead: "The workspace keeps a record of decisions, files and finished work for the next phase.", body: "" },
];

export function Journey() {
  const [i, setI] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const onKey = (e: KeyboardEvent) => {
    let n = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % STAGES.length;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + STAGES.length) % STAGES.length;
    if (n < 0) return;
    e.preventDefault();
    setI(n);
    list.current?.querySelectorAll<HTMLButtonElement>("button")[n]?.focus();
  };
  const s = STAGES[i];
  return (
    <div className="mt-12">
      <div ref={list} role="tablist" aria-label="Client journey" className="lo-steps" onKeyDown={onKey} style={{ ["--p" as string]: i / (STAGES.length - 1) }}>
        {STAGES.map((st, k) => (
          <button
            key={st.n}
            type="button"
            role="tab"
            id={`stage-tab-${k}`}
            aria-selected={i === k}
            aria-controls="stage-panel"
            tabIndex={i === k ? 0 : -1}
            onClick={() => setI(k)}
            onMouseEnter={() => setI(k)}
            className={`focus-ring ${k <= i ? "reached" : ""} ${i === k ? "on" : ""}`}
          >
            <span className="n">{st.n}</span>
            <span className="t">{st.title}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id="stage-panel" aria-labelledby={`stage-tab-${i}`} className="lo-stage">
        <div key={i} className="lo-stage-in">
          <span className="font-heading text-5xl text-accent md:text-6xl">{s.n}</span>
          <div>
            <h3 className="font-heading text-2xl text-paper md:text-3xl">{s.title}</h3>
            <p className="mt-3 max-w-copy text-base leading-relaxed text-paper/85">{s.lead}</p>
            {s.body && <p className="mt-3 max-w-copy text-sm leading-relaxed text-muted md:text-base">{s.body}</p>}
          </div>
        </div>
      </div>
      <p className="mt-6 max-w-copy text-paper/80">
        The workspace supports the work. Calls and reviews with our team still drive it.
      </p>
    </div>
  );
}
