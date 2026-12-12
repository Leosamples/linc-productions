"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon, type IconName } from "./icons";
import { isMotionPaused, onMotionChange } from "@/lib/motion";

// Illustrative preview of the Linc OS Executive Client Portal. Layout and
// navigation mirror the real portal (sidebar + workspace tiles); every
// record shown is sample content, and the frame says so. No client data,
// metrics or notifications are taken from the application.

export type ViewId = "overview" | "roadmap" | "meetings" | "content" | "vault" | "review" | "settings";

export const VIEWS: { id: ViewId; label: string; icon: IconName }[] = [
  { id: "overview", label: "Executive Overview", icon: "overview" },
  { id: "roadmap", label: "Roadmap", icon: "roadmap" },
  { id: "meetings", label: "Meeting Notes", icon: "meetings" },
  { id: "content", label: "Content & Media", icon: "studio" },
  { id: "vault", label: "Brand Vault", icon: "vault" },
  { id: "review", label: "Deliverable Review", icon: "review" },
  { id: "settings", label: "Settings", icon: "settings" },
];

export default function PortalPreview({
  compact = false,
  view: controlled,
  onViewChange,
  autoplay = true,
}: {
  compact?: boolean;
  view?: ViewId;
  onViewChange?: (v: ViewId) => void;
  autoplay?: boolean;
}) {
  const [inner, setInner] = useState<ViewId>("overview");
  const view = controlled ?? inner;
  const setView = useCallback(
    (v: ViewId) => {
      setInner(v);
      onViewChange?.(v);
    },
    [onViewChange]
  );
  const [paused, setPaused] = useState(false);
  const [touched, setTouched] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [held, setHeld] = useState(false); // site-wide "Pause motion"

  useEffect(() => {
    setHeld(isMotionPaused());
    return onMotionChange(setHeld);
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Gentle auto-advance until the visitor takes over (never with reduced motion).
  useEffect(() => {
    if (!autoplay || paused || held || touched || !inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => {
      const i = VIEWS.findIndex((v) => v.id === view);
      setView(VIEWS[(i + 1) % VIEWS.length].id);
    }, 5200);
    return () => window.clearTimeout(id);
  }, [autoplay, paused, held, touched, inView, view, setView]);

  const pick = (v: ViewId) => {
    setTouched(true);
    setView(v);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = VIEWS.findIndex((v) => v.id === view);
    let n = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") n = (i + 1) % VIEWS.length;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") n = (i - 1 + VIEWS.length) % VIEWS.length;
    if (e.key === "Home") n = 0;
    if (e.key === "End") n = VIEWS.length - 1;
    if (n < 0) return;
    e.preventDefault();
    pick(VIEWS[n].id);
    const btn = rootRef.current?.querySelector<HTMLButtonElement>(`[data-view="${VIEWS[n].id}"]`);
    btn?.focus();
  };

  const uid = compact ? "pp-hero" : "pp-show";

  return (
    <div
      ref={rootRef}
      className={`lp-frame ${compact ? "lp-compact" : ""}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="lp-chrome" aria-hidden>
        <span />
        <span />
        <span />
        <em>Linc OS · Executive Client Portal</em>
      </div>
      <div className="lp-body">
        <div className="lp-side" role="tablist" aria-label="Portal areas" aria-orientation="vertical" onKeyDown={onKey}>
          <div className="lp-who" aria-hidden>
            <b>Your Brand</b>
            <span>Executive workspace</span>
          </div>
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              data-view={v.id}
              id={`${uid}-tab-${v.id}`}
              aria-selected={view === v.id}
              aria-controls={`${uid}-panel`}
              tabIndex={view === v.id ? 0 : -1}
              className={view === v.id ? "on" : ""}
              onClick={() => pick(v.id)}
            >
              <Icon name={v.icon} />
              <span>{v.label}</span>
            </button>
          ))}
        </div>
        <div className="lp-main" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${view}`}>
          <div key={view} className="lp-view">
            <ViewBody id={view} />
          </div>
        </div>
      </div>
      <div className="lp-note">Illustrative preview · sample content</div>
    </div>
  );
}

function Tile({ title, tone, children }: { title: string; tone?: "warn" | "next"; children: React.ReactNode }) {
  return (
    <div className={`lp-tile ${tone ?? ""}`}>
      <p className="lp-tt">
        <i />
        {title}
      </p>
      {children}
    </div>
  );
}

function ViewBody({ id }: { id: ViewId }) {
  switch (id) {
    case "overview":
      return (
        <>
          <Head kicker="Executive Overview" title="Welcome back." />
          <div className="lp-grid2">
            <Tile title="Current focus">
              <p>Brand foundations: positioning and messaging direction.</p>
            </Tile>
            <Tile title="Needs your attention" tone="warn">
              <ul className="lp-list">
                <li>Review homepage concept</li>
                <li>Confirm shoot location</li>
              </ul>
            </Tile>
            <Tile title="Active projects" tone="next">
              <ul className="lp-list">
                <li>Website</li>
                <li>Brand film</li>
              </ul>
            </Tile>
            <Tile title="Recent updates">
              <ul className="lp-feed">
                <li><span className="dot" />Meeting recap shared</li>
                <li><span className="dot" />New concept ready to review</li>
              </ul>
            </Tile>
          </div>
        </>
      );
    case "roadmap":
      return (
        <>
          <Head kicker="Strategic Roadmap" title="Where we're going." />
          <ol className="lp-phases">
            {[
              ["Discover", "Vision, audience and goals", "done"],
              ["Define", "Positioning, messaging, priorities", "on"],
              ["Build", "Website, content and brand assets", ""],
              ["Evolve", "Refine, extend and grow", ""],
            ].map(([t, d, s], i) => (
              <li key={t} className={s}>
                <span className="n">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <b>{t}</b>
                  <small>{d}</small>
                </div>
              </li>
            ))}
          </ol>
          <Tile title="Objective · Define">
            <p className="lp-sm"><strong>Why it matters:</strong> a clear position makes every later decision faster.</p>
            <p className="lp-sm"><strong>What we&rsquo;ll build:</strong> a messaging framework and brand narrative.</p>
          </Tile>
        </>
      );
    case "meetings":
      return (
        <>
          <Head kicker="Meetings & Notes" title="Strategy session recap" />
          <div className="lp-grid2">
            <Tile title="Decisions">
              <ul className="lp-list">
                <li>Lead with the founder story</li>
                <li>Keep the palette restrained</li>
              </ul>
            </Tile>
            <Tile title="Action items" tone="next">
              <ul className="lp-check">
                <li className="done">Share brand references</li>
                <li>Approve shoot date</li>
                <li>Send team bios</li>
              </ul>
            </Tile>
          </div>
          <Tile title="Next steps">
            <p>Concept presentation follows once references are in.</p>
          </Tile>
        </>
      );
    case "content":
      return (
        <>
          <Head kicker="Content & Creative Studio" title="Concepts in progress" />
          <div className="lp-media">
            {["Hero film · storyboard", "Campaign stills", "Social cut-downs", "Website imagery", "Brand portraits", "Motion study"].map((m, i) => (
              <figure key={m} style={{ ["--h" as string]: `${195 + i * 9}` }}>
                <div className="sw" />
                <figcaption>{m}</figcaption>
              </figure>
            ))}
          </div>
        </>
      );
    case "vault":
      return (
        <>
          <Head kicker="Brand Vault" title="Approved resources" />
          <ul className="lp-files">
            {[
              ["Logo suite", "Approved"],
              ["Brand guidelines", "Approved"],
              ["Colour & typography", "Approved"],
              ["Photography selects", "Shared"],
              ["Brand narrative", "Draft"],
            ].map(([f, s]) => (
              <li key={f}>
                <Icon name="file" />
                <span>{f}</span>
                <em className={s === "Draft" ? "draft" : ""}>{s}</em>
              </li>
            ))}
          </ul>
        </>
      );
    case "review":
      return (
        <>
          <Head kicker="Reviews & Approvals" title="Homepage concept · Round 2" />
          <div className="lp-review">
            <div className="lp-shot" aria-hidden>
              <div className="bar" />
              <div className="h" />
              <div className="p" />
              <div className="p s" />
              <div className="cta" />
            </div>
            <div className="lp-thread">
              <div className="c"><b>Linc Productions</b><p>Round 2 tightens the hero and opens with the founder story.</p></div>
              <div className="c you"><b>You</b><p>Love the direction. Can we try a warmer headline?</p></div>
              <div className="lp-actions" aria-hidden>
                <span className="ok">Approve</span>
                <span>Request changes</span>
              </div>
            </div>
          </div>
        </>
      );
    case "settings":
      return (
        <>
          <Head kicker="Your Workspace" title="Preferences" />
          <ul className="lp-settings">
            {[
              ["Profile", "Your name and photo", true],
              ["Workspace pages", "The pages organised around your engagement", true],
              ["Account", "Sign-in and account preferences", false],
            ].map(([t, d, on]) => (
              <li key={t as string}>
                <div>
                  <b>{t}</b>
                  <small>{d}</small>
                </div>
                <span className={`tg ${on ? "on" : ""}`} aria-hidden />
              </li>
            ))}
          </ul>
        </>
      );
  }
}

function Head({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="lp-head">
      <span>{kicker}</span>
      <p className="lp-ht">{title}</p>
    </div>
  );
}
