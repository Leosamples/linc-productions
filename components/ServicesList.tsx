"use client";
import { useState } from "react";
import Link from "next/link";
import type { Stop } from "@/components/servicesData";

export default function ServicesList({ stops }: { stops: Stop[] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul className="mt-14 border-t border-line md:mt-20">
      {stops.map((s, n) => {
        const isOpen = open === s.id;
        return (
          <li key={s.id} className="border-b border-line">
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`svc-${s.id}`}
              onClick={() => setOpen(isOpen ? null : s.id)}
              className="focus-ring group grid w-full grid-cols-[2rem_minmax(0,1fr)_1.2rem] items-baseline gap-x-3 py-6 text-left md:grid-cols-[2.4rem_minmax(0,1fr)_auto_1.6rem] md:py-9"
            >
              <span className={`self-start pt-[0.7em] text-[0.68rem] tracking-[0.1em] transition-colors ${isOpen ? "text-accent" : "text-paper/50 group-hover:text-accent"}`}>
                {String(n + 1).padStart(2, "0")}
              </span>
              <span className={`font-heading text-[clamp(1.9rem,5.4vw,4rem)] uppercase leading-[1.02] tracking-[-0.01em] text-paper transition-transform duration-500 ${isOpen ? "translate-x-2.5" : "group-hover:translate-x-2.5"}`}>
                {s.title}
              </span>
              {s.id === "cinematic" ? (
                <span className="hidden self-end text-[0.66rem] uppercase tracking-[0.14em] text-accent md:row-span-2 md:block">In the portfolio</span>
              ) : (
                <span className="hidden md:block" />
              )}
              <span aria-hidden className="relative row-span-2 h-3.5 w-3.5 self-center justify-self-end">
                <span className="absolute left-0 right-0 top-[6px] h-px bg-paper" />
                <span className={`absolute left-0 right-0 top-[6px] h-px bg-paper transition-transform ${isOpen ? "rotate-0" : "rotate-90"}`} />
              </span>
              <span className="col-start-2 mt-2.5 text-[0.66rem] uppercase tracking-[0.14em] text-paper/50">{s.short}</span>
            </button>
            <div id={`svc-${s.id}`} role="region" className={`grid transition-[grid-template-rows] duration-500 motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <div className="min-h-0 overflow-hidden pl-[2.75rem] md:pl-[3.4rem]">
                <p className="max-w-[46ch] leading-relaxed text-paper/80">{s.desc}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {s.includes.map((x) => (
                    <li key={x} className="rounded-full border border-line px-3.5 py-1.5 text-sm text-paper/80">{x}</li>
                  ))}
                </ul>
                {s.id === "cinematic" && (
                  <Link href="/portfolio" className="focus-ring mt-5 inline-block border-b border-accent/40 text-sm text-accent">See the work</Link>
                )}
                <div className="h-8" />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
