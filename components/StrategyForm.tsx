"use client";

import { useEffect, useId, useRef, useState } from "react";

const REVENUE_OPTIONS = ["Pre-revenue", "$0–500K", "$500K–2M", "$2M–10M", "$10M+"];
const TEAM_OPTIONS = ["Solo", "2–10", "11–50", "50+"];

type FormData = {
  goals: string;
  challenges: string;
  revenue: string;
  teamSize: string;
};

const STEPS = ["Goals", "Challenges", "Revenue", "Team Size", "Review"] as const;

export default function StrategyForm() {
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [leadId, setLeadId] = useState("");
  const [data, setData] = useState<FormData>({
    goals: "",
    challenges: "",
    revenue: "",
    teamSize: "",
  });

  const [error, setError] = useState<string | null>(null);
  const fieldRef = useRef<HTMLElement | null>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false); // don't steal focus on first load

  const update = (patch: Partial<FormData>) => {
    setError(null);
    setData((d) => ({ ...d, ...patch }));
  };

  // Move keyboard / screen-reader focus to each new step's question.
  useEffect(() => {
    if (!moved.current) return;
    fieldRef.current?.focus();
  }, [step]);
  useEffect(() => {
    if (submitted) doneRef.current?.focus();
  }, [submitted]);

  const next = () => {
    if (!canAdvance()) {
      setError(step <= 1 ? "Please answer this question to continue." : "Please choose an option to continue.");
      fieldRef.current?.focus();
      return;
    }
    setError(null);
    moved.current = true;
    setStep((s) => s + 1);
  };

  const canAdvance = () => {
    if (step === 0) return data.goals.trim().length > 0;
    if (step === 1) return data.challenges.trim().length > 0;
    if (step === 2) return data.revenue !== "";
    if (step === 3) return data.teamSize !== "";
    return true;
  };

  const submit = () => {
    // NOTE: wire this up to your Linc OS lead-intake API / Gmail notification
    // before launch. This currently just simulates a created lead.
    const id = `LP-${Math.floor(1000 + Math.random() * 9000)}`;
    setLeadId(id);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="rounded-sm border border-line p-8 text-center md:p-12">
        <span className="kicker mx-auto justify-center">Lead created</span>
        <h2 ref={doneRef} tabIndex={-1} className="mt-4 font-serif text-3xl text-paper outline-none">You&rsquo;re in the system.</h2>
        <p className="mt-4 text-sm text-muted">
          Lead <span className="text-paper">{leadId}</span> has been created
          inside Linc OS. A strategist will reach out within one business
          day.
        </p>
        <a
          href="/"
          className="mt-8 inline-block focus-ring rounded-full bg-paper px-6 py-3 text-sm font-medium text-ink"
        >
          Back to Home
        </a>
      </div>
    );
  }

  return (
    <div className="rounded-sm border border-line p-6 md:p-10">
      <ol aria-label="Progress" className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className={i === step ? "text-paper underline underline-offset-4" : ""}>
            {i + 1}. {s}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-muted">All questions are required.</p>

      <div className="mt-8 min-h-[220px]">
        {step === 0 && (
          <Field label="What are your business goals for the next 12 months?" error={error}>
            {(ids) => (<textarea
              ref={(el) => { fieldRef.current = el; }}
              id={ids.control}
              required
              aria-required="true"
              aria-invalid={!!error}
              aria-describedby={error ? ids.error : undefined}
              value={data.goals}
              onChange={(e) => update({ goals: e.target.value })}
              rows={5}
              className="w-full resize-none rounded-sm border border-line bg-transparent p-4 text-sm text-paper outline-none focus-ring placeholder:text-muted"
              placeholder="e.g. Launch our new brand and hit $1M in pipeline"
            />)}
          </Field>
        )}

        {step === 1 && (
          <Field label="What&rsquo;s broken, slow, or missing right now?" error={error}>
            {(ids) => (<textarea
              ref={(el) => { fieldRef.current = el; }}
              id={ids.control}
              required
              aria-required="true"
              aria-invalid={!!error}
              aria-describedby={error ? ids.error : undefined}
              value={data.challenges}
              onChange={(e) => update({ challenges: e.target.value })}
              rows={5}
              className="w-full resize-none rounded-sm border border-line bg-transparent p-4 text-sm text-paper outline-none focus-ring placeholder:text-muted"
              placeholder="e.g. Our website doesn't reflect where we are now"
            />)}
          </Field>
        )}

        {step === 2 && (
          <Field label="Annual revenue" error={error} group>
            {(ids) => (<div
              role="group"
              aria-labelledby={ids.label}
              aria-describedby={error ? ids.error : undefined}
              tabIndex={-1}
              ref={(el) => { fieldRef.current = el; }}
              className="flex flex-wrap gap-3 outline-none"
            >
              {REVENUE_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={data.revenue === opt}
                  onClick={() => update({ revenue: opt })}
                  className={`focus-ring rounded-sm border px-4 py-2 text-sm transition-colors ${
                    data.revenue === opt
                      ? "border-signal text-signal"
                      : "border-line text-muted hover:text-paper"
                  }`}
                >
                  {data.revenue === opt && <span aria-hidden="true">✓ </span>}
                  {opt}
                </button>
              ))}
            </div>)}
          </Field>
        )}

        {step === 3 && (
          <Field label="Team size" error={error} group>
            {(ids) => (<div
              role="group"
              aria-labelledby={ids.label}
              aria-describedby={error ? ids.error : undefined}
              tabIndex={-1}
              ref={(el) => { fieldRef.current = el; }}
              className="flex flex-wrap gap-3 outline-none"
            >
              {TEAM_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={data.teamSize === opt}
                  onClick={() => update({ teamSize: opt })}
                  className={`focus-ring rounded-sm border px-4 py-2 text-sm transition-colors ${
                    data.teamSize === opt
                      ? "border-signal text-signal"
                      : "border-line text-muted hover:text-paper"
                  }`}
                >
                  {data.teamSize === opt && <span aria-hidden="true">✓ </span>}
                  {opt}
                </button>
              ))}
            </div>)}
          </Field>
        )}

        {step === 4 && (
          <div>
            <p className="text-xs text-muted">
              Review before we create your lead in Linc OS
            </p>
            <dl className="mt-5 space-y-4 text-sm">
              <Row label="Goals" value={data.goals} />
              <Row label="Challenges" value={data.challenges} />
              <Row label="Revenue" value={data.revenue} />
              <Row label="Team Size" value={data.teamSize} />
            </dl>
          </div>
        )}
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-line pt-6">
        <button
          type="button"
          onClick={() => {
            setError(null);
            moved.current = true;
            setStep((s) => Math.max(0, s - 1));
          }}
          className={`focus-ring rounded-sm text-sm text-muted transition-colors hover:text-paper ${
            step === 0 ? "invisible" : ""
          }`}
        >
          Back
        </button>

        {step < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={next}
            aria-disabled={!canAdvance()}
            className={`focus-ring rounded-full bg-paper px-6 py-2.5 text-sm font-medium text-ink transition-opacity ${canAdvance() ? "" : "opacity-60"}`}
          >
            Continue
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            className="focus-ring rounded-full bg-paper px-6 py-2.5 text-sm font-medium text-ink"
          >
            Submit to Linc OS
          </button>
        )}
      </div>
    </div>
  );
}

type FieldIds = { control: string; label: string; error: string };

function Field({
  label,
  error,
  group,
  children,
}: {
  label: string;
  error?: string | null;
  group?: boolean;
  children: (ids: FieldIds) => React.ReactNode;
}) {
  const base = useId();
  const ids = { control: `${base}-c`, label: `${base}-l`, error: `${base}-e` };
  return (
    <div>
      {group ? (
        <p id={ids.label} className="text-sm text-paper">{label}</p>
      ) : (
        <label id={ids.label} htmlFor={ids.control} className="text-sm text-paper">{label}</label>
      )}
      <div className="mt-4">{children(ids)}</div>
      <p id={ids.error} role="alert" className="mt-3 min-h-5 text-sm text-[#ff8a80]">
        {error ? <><span aria-hidden="true">⚠ </span>{error}</> : null}
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line pb-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-paper">{value || "—"}</dd>
    </div>
  );
}
