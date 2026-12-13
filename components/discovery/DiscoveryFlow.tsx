"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { API_BASE, FINAL_CTA, INSIGHTS, INSIGHT_ORDER, LEAD_FIELDS, VERSION_PREFIX } from "@/content/discovery";

type Option = { key: string; label: string; order: number };
type Question = { key: string; order: number; prompt: string; supportingText: string | null; options: Option[] };
type Version = { version: string; questions: Question[]; honeypot: string };
type Phase = "loading" | "unavailable" | "questions" | "lead" | "sending" | "done";

const newSessionId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/**
 * Executive Discovery: one question per screen, back navigation, a progress
 * indicator, keyboard-accessible option groups (arrow keys move and choose,
 * Enter continues), lead capture, and a real submission to the Linc OS API.
 * If the API is not configured or does not answer, it says so and offers
 * email instead. It never pretends a submission or a booking happened.
 */
export default function DiscoveryFlow() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [v, setV] = useState<Version | null>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [lead, setLead] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const sessionId = useRef("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const firstScreen = useRef(true);

  const post = (path: string, body: unknown) =>
    fetch(`${API_BASE}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const track = (event: string, extra: Record<string, unknown> = {}) => {
    if (!sessionId.current) return;
    post("/api/discovery/events", { sessionId: sessionId.current, event, ...extra }).catch(() => {});
  };

  useEffect(() => {
    if (!API_BASE) {
      setPhase("unavailable");
      return;
    }
    sessionId.current = newSessionId();
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 10000);
    fetch(`${API_BASE}/api/discovery/questions`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        if (!d?.ok || typeof d.version !== "string" || !d.version.startsWith(VERSION_PREFIX) || !Array.isArray(d.questions) || !d.questions.length)
          throw new Error("version");
        setV({ version: d.version, questions: [...d.questions].sort((a, b) => a.order - b.order), honeypot: d.lead?.honeypotField ?? "hpToken" });
        setPhase("questions");
        track("started");
      })
      .catch(() => setPhase("unavailable"))
      .finally(() => clearTimeout(t));
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Move focus to each new screen's heading (not on first load) so screen readers announce it.
  useEffect(() => {
    if (phase === "loading" || phase === "sending") return;
    if (firstScreen.current) {
      firstScreen.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [phase, step]);

  const total = v?.questions.length ?? 0;
  const q = v?.questions[step];

  const choose = (key: string) => q && setAnswers((a) => ({ ...a, [q.key]: key }));
  function next() {
    if (!q || !answers[q.key]) return;
    track("step_completed", { step: step + 1, questionKey: q.key });
    if (step + 1 < total) setStep(step + 1);
    else setPhase("lead");
  }
  function back() {
    if (phase === "lead") setPhase("questions");
    else if (step > 0) setStep(step - 1);
  }

  function onOptionKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (!q) return;
    const n = q.options.length;
    const go = (j: number) => {
      const k = (j + n) % n;
      optionRefs.current[k]?.focus();
      choose(q.options[k].key);
    };
    if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); go(i + 1); }
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); }
    else if (e.key === "Enter" && answers[q.key]) { e.preventDefault(); next(); }
  }

  function validateLead() {
    const e: Record<string, string> = {};
    for (const f of LEAD_FIELDS) if (f.required && !lead[f.name]?.trim()) e[f.name] = "This field is required.";
    if (lead.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email.trim())) e.email = "Enter a valid email address.";
    return e;
  }

  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!v) return;
    const e = validateLead();
    setErrors(e);
    setFormError("");
    if (Object.keys(e).length) {
      document.getElementById(`f-${Object.keys(e)[0]}`)?.focus();
      return;
    }
    const hp = (ev.currentTarget.elements.namedItem(v.honeypot) as HTMLInputElement | null)?.value ?? "";
    setPhase("sending");
    const params = new URLSearchParams(window.location.search);
    try {
      const r = await post("/api/discovery/submissions", {
        versionKey: v.version,
        answers,
        ...Object.fromEntries(LEAD_FIELDS.map((f) => [f.name, lead[f.name]?.trim() || undefined])),
        sessionId: sessionId.current,
        source: {
          page: window.location.pathname,
          referrer: document.referrer || undefined,
          utm_source: params.get("utm_source") ?? undefined,
          utm_medium: params.get("utm_medium") ?? undefined,
          utm_campaign: params.get("utm_campaign") ?? undefined,
        },
        [v.honeypot]: hp,
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 201 && d.ok) {
        setPhase("done");
        return;
      }
      if (r.status === 422 && d.fieldErrors) {
        const fe: Record<string, string> = {};
        for (const [k, m] of Object.entries(d.fieldErrors as Record<string, string>)) if (!k.startsWith("answers.") && k !== "versionKey") fe[k] = m;
        setErrors(fe);
        setFormError(
          Object.keys(d.fieldErrors).some((k) => k.startsWith("answers.") || k === "versionKey")
            ? "The questions have changed since this page loaded. Please reload and try again."
            : "Please check the highlighted fields.",
        );
      } else if (r.status === 429) setFormError("Too many attempts. Please wait a minute and try again.");
      else setFormError("We could not send this just now. Please try again, or email info@lincproductions.com.");
    } catch {
      setFormError("We could not reach our server. Please try again, or email info@lincproductions.com.");
    }
    setPhase("lead");
  }

  const insights = useMemo(() => INSIGHT_ORDER.map((k) => INSIGHTS[`${k}.${answers[k]}`]).filter(Boolean).slice(0, 3), [answers]);

  const h = "font-heading text-3xl text-paper outline-none md:text-4xl";

  if (phase === "loading") return <p role="status" className="text-paper/75">Loading the questions…</p>;

  if (phase === "unavailable")
    return (
      <div>
        <h2 ref={headingRef} tabIndex={-1} className={h}>Executive Discovery is not available right now.</h2>
        <p className="mt-5 max-w-copy text-paper/80">
          Please email{" "}
          <a className="tap focus-ring rounded-sm text-link underline underline-offset-4" href="mailto:info@lincproductions.com?subject=Executive%20Discovery">
            info@lincproductions.com
          </a>{" "}
          and tell us a little about what you are building. We reply personally.
        </p>
      </div>
    );

  if (phase === "done")
    return (
      <div>
        <h2 ref={headingRef} tabIndex={-1} className={h}>Thank you. Your answers are with us.</h2>
        <p className="mt-5 max-w-copy text-paper/80">
          We read every Executive Discovery ourselves and will reply by email to arrange a conversation. Nothing is booked yet; we
          will suggest times when we write.
        </p>
        {insights.length > 0 && (
          <ul className="mt-10 grid gap-4 md:grid-cols-3">
            {insights.map((i) => (
              <li key={i.title} className="rounded-xl border border-line bg-raised p-6">
                <h3 className="font-heading text-xl text-paper">{i.title}</h3>
                <p className="mt-2 text-sm text-paper/80">{i.body}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    );

  const progressNow = phase === "questions" ? step + 1 : total + 1;
  const progressMax = total + 1;

  return (
    <div>
      <div className="flex items-center justify-between gap-4 text-sm text-paper/75">
        <span aria-live="polite">{phase === "questions" ? `Question ${step + 1} of ${total}` : "Your details"}</span>
        {(step > 0 || phase !== "questions") && (
          <button type="button" onClick={back} className="tap focus-ring rounded-sm underline underline-offset-4 hover:text-paper">
            Back
          </button>
        )}
      </div>
      <div role="progressbar" aria-label="Progress" aria-valuemin={1} aria-valuemax={progressMax} aria-valuenow={progressNow} className="mt-3 h-1 w-full overflow-hidden rounded-full bg-line">
        <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${(progressNow / progressMax) * 100}%` }} />
      </div>

      {phase === "questions" && q && (
        <div className="mt-10">
          <h2 ref={headingRef} tabIndex={-1} id={`q-${q.key}`} className={h}>{q.prompt}</h2>
          {q.supportingText && <p className="mt-4 max-w-copy text-paper/75">{q.supportingText}</p>}
          <div role="radiogroup" aria-labelledby={`q-${q.key}`} className="mt-8 grid gap-3">
            {q.options.map((o, i) => {
              const selected = answers[q.key] === o.key;
              const tabbable = selected || (!answers[q.key] && i === 0);
              return (
                <button
                  key={o.key}
                  ref={(el) => {
                    optionRefs.current[i] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={tabbable ? 0 : -1}
                  onClick={() => choose(o.key)}
                  onKeyDown={(e) => onOptionKey(e, i)}
                  className={`focus-ring flex items-start gap-4 rounded-lg border px-5 py-4 text-left transition-colors ${
                    selected ? "border-accent bg-raised text-paper" : "border-line text-paper/85 hover:border-chrome/50"
                  }`}
                >
                  <span aria-hidden className={`mt-1 size-4 shrink-0 rounded-full border ${selected ? "border-accent bg-accent" : "border-chrome/50"}`} />
                  <span>{o.label}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-8">
            <button
              type="button"
              onClick={next}
              disabled={!answers[q.key]}
              className="focus-ring rounded-md bg-paper px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-chrome disabled:cursor-not-allowed disabled:opacity-40"
            >
              {step + 1 < total ? "Next question" : "Continue"}
            </button>
          </div>
        </div>
      )}

      {(phase === "lead" || phase === "sending") && v && (
        <form onSubmit={submit} noValidate className="relative mt-10">
          <h2 ref={headingRef} tabIndex={-1} className={h}>Where should we reply?</h2>
          {formError && (
            <p role="alert" className="mt-5 rounded-md border border-accent/60 px-4 py-3 text-sm text-paper">
              {formError}
            </p>
          )}
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {LEAD_FIELDS.map((f) => (
              <div key={f.name} className={f.name === "website" ? "md:col-span-2" : ""}>
                <label htmlFor={`f-${f.name}`} className="block text-sm text-paper">
                  {f.label} {!f.required && <span className="text-muted">(optional)</span>}
                </label>
                <input
                  id={`f-${f.name}`}
                  name={f.name}
                  type={f.type}
                  autoComplete={f.autoComplete}
                  required={f.required}
                  aria-invalid={!!errors[f.name]}
                  aria-describedby={errors[f.name] ? `e-${f.name}` : undefined}
                  value={lead[f.name] ?? ""}
                  onChange={(e) => setLead((l) => ({ ...l, [f.name]: e.target.value }))}
                  className="focus-ring mt-2 w-full rounded-md border border-line bg-raised px-4 py-3 text-paper"
                />
                {errors[f.name] && (
                  <p id={`e-${f.name}`} className="mt-2 text-sm text-accent">
                    {errors[f.name]}
                  </p>
                )}
              </div>
            ))}
          </div>
          {/* Honeypot: hidden from people and assistive tech. */}
          <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="f-hp">Leave this empty</label>
            <input id="f-hp" name={v.honeypot} type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <button
            type="submit"
            disabled={phase === "sending"}
            className="focus-ring mt-8 rounded-md bg-paper px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-chrome disabled:opacity-60"
          >
            {phase === "sending" ? "Sending…" : FINAL_CTA}
          </button>
          <p className="mt-4 text-xs text-muted">We use your details only to reply to you about this request.</p>
        </form>
      )}
    </div>
  );
}
