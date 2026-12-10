"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import PortalPreview, { type ViewId } from "./PortalPreview";
import { Icon, type IconName } from "./icons";

const SHOW_EVENT = "lincos:show";

// ── 04 · Feature grid ───────────────────────────────────────────────
const FEATURES: { n: string; title: string; icon: IconName; body: string; view?: ViewId }[] = [
  { n: "01", title: "Executive Overview", icon: "overview", view: "overview", body: "Your workspace begins with a clear view of your engagement—current priorities, recent updates, active projects, and what requires your attention." },
  { n: "02", title: "Strategic Roadmap", icon: "roadmap", view: "roadmap", body: "Understand the direction behind the work. Explore your engagement phases, objectives, milestones, and the strategic initiatives guiding your brand's development." },
  { n: "03", title: "Brand & Strategy", icon: "brand", body: "A dedicated home for your brand's identity, positioning, messaging, and strategic foundations as they're developed and refined." },
  { n: "04", title: "Content & Creative Studio", icon: "studio", view: "content", body: "Stay connected to creative production. Review shared concepts, content plans, media, and assets throughout the creative process." },
  { n: "05", title: "Meetings & Notes", icon: "meetings", view: "meetings", body: "Important conversations deserve a permanent home. Revisit shared meeting recaps, documented decisions, action items, and next steps." },
  { n: "06", title: "Reviews & Approvals", icon: "review", view: "review", body: "Review selected work, communicate feedback, request adjustments, and participate in key decisions without losing track of the conversation." },
  { n: "07", title: "Brand Vault", icon: "vault", view: "vault", body: "A centralized library for approved brand resources, creative assets, and important files associated with your engagement." },
  { n: "08", title: "Your Personal Workspace", icon: "workspace", view: "settings", body: "A portal organized around your engagement, with relevant pages, clear navigation, and available account and workspace preferences." },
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
          <div className="flex items-center justify-between">
            <span className="lo-icon"><Icon name={f.icon} /></span>
            <span className="font-serif text-sm text-signal/80">{f.n}</span>
          </div>
          <h3 className="mt-6 font-serif text-lg text-paper">{f.title}</h3>
          <p className="mt-3 text-sm leading-relaxed text-muted">{f.body}</p>
          {f.view && (
            <button type="button" onClick={() => show(f.view!)} className="focus-ring lo-link mt-5">
              Preview <Icon name="arrow" />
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
  { n: "01", title: "Discover", lead: "We begin by understanding your vision, business, audience, challenges, and ambitions.", body: "Through discovery and strategic conversations, we establish the foundations for meaningful work." },
  { n: "02", title: "Define", lead: "Your direction begins to take shape.", body: "We clarify positioning, messaging, creative priorities, and the objectives that will guide your engagement." },
  { n: "03", title: "Build", lead: "Strategy becomes execution.", body: "Your website, content, brand assets, campaigns, and other agreed deliverables move through a connected creative workflow." },
  { n: "04", title: "Evolve", lead: "As work progresses, your workspace becomes a growing record of your brand's development, decisions, assets, and accomplishments.", body: "" },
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
          <span className="font-serif text-5xl text-signal/70 md:text-6xl">{s.n}</span>
          <div>
            <h3 className="font-serif text-2xl text-paper md:text-3xl">{s.title}</h3>
            <p className="mt-3 max-w-copy text-base leading-relaxed text-paper/85">{s.lead}</p>
            {s.body && <p className="mt-3 max-w-copy text-sm leading-relaxed text-muted md:text-base">{s.body}</p>}
          </div>
        </div>
      </div>
      <p className="mt-6 max-w-copy text-sm leading-relaxed text-muted">
        The workspace supports the relationship. It never replaces the conversations, reviews and personal
        collaboration that move the work forward.
      </p>
    </div>
  );
}
