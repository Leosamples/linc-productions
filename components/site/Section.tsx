import type { ReactNode } from "react";

type Tone = "dark" | "raised" | "light";

const TONES: Record<Tone, string> = {
  dark: "bg-ink text-paper",
  raised: "bg-raised text-paper",
  // Selective light for pacing (directive §15). Text and focus colours flip via .tone-light in globals.css.
  light: "tone-light bg-paper text-ink",
};

/** A full-width page section with the shared vertical rhythm and content width. */
export function Section({
  tone = "dark",
  id,
  className = "",
  innerClassName = "",
  labelledBy,
  children,
}: {
  tone?: Tone;
  id?: string;
  className?: string;
  innerClassName?: string;
  labelledBy?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`${TONES[tone]} ${className}`}>
      <div className={`container-edit py-24 md:py-32 ${innerClassName}`}>{children}</div>
    </section>
  );
}

/** Section heading with an optional small section number at the left ("02"). One sentence, sentence case. */
export function SectionHeading({
  id,
  number,
  children,
  className = "",
  as: Tag = "h2",
}: {
  id?: string;
  number?: string;
  children: ReactNode;
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={`flex items-baseline gap-5 ${className}`}>
      {number && <span className="section-no shrink-0">{number}</span>}
      <Tag id={id} className={`max-w-3xl font-heading ${Tag === "h1" ? "text-[2.6rem] md:text-6xl" : "text-4xl md:text-5xl"}`}>
        {children}
      </Tag>
    </div>
  );
}
