import Link from "next/link";
import Reveal from "@/components/Reveal";
import Plate from "@/components/Plate";

export const metadata = { title: { absolute: "Client portal preview | Linc Productions" } };

const PROJECTS = [
  { name: "Brand System Refresh", stage: "In Production" },
  { name: "Website Redesign", stage: "Review" },
  { name: "Q1 Campaign Film", stage: "Discovery" },
];

const FILES = [
  { name: "Brand Guidelines v3.pdf", size: "4.2 MB" },
  { name: "Homepage final.fig", size: "18 MB" },
  { name: "Site Map.pdf", size: "220 KB" },
];

const MESSAGES = [
  { from: "Ava (Brand)", time: "2h ago", text: "Round 2 of the homepage hero concepts is up. Tell us which direction to take." },
  { from: "Linc Productions", time: "1d ago", text: "Next week's shoot schedule is locked. Call time is Thursday at 9am." },
];

const APPROVALS = [
  { name: "Homepage design" },
  { name: "Hero film cut" },
];

const INVOICES = [
  { name: "Phase 1: deposit", amount: "$12,500" },
  { name: "Phase 2: production", amount: "$18,000" },
];

export default function PortalPage() {
  return (
    <section className="relative isolate">
<Plate variant="hero" bloom="left" />
<div className="container-edit py-20 md:py-28">
      <Reveal>
        <h1 className="max-w-3xl font-heading text-4xl text-paper md:text-6xl">
          Your projects, files and approvals sit together in one client portal.
        </h1>
        <p className="mt-6 max-w-copy text-lg leading-relaxed text-paper/80">
          This page is a preview with sample content. Real client portals are private and open when a project starts.
        </p>
      </Reveal>

      <div className="mt-14 grid gap-6 lg:grid-cols-2">
        <Reveal className="rounded-xl border border-line p-7">
          <h2 className="text-sm text-paper">Projects</h2>
          <ul className="mt-5 space-y-4">
            {PROJECTS.map((p) => (
              <li key={p.name} className="flex items-center justify-between text-sm">
                <span className="text-paper">{p.name}</span>
                <span className="text-xs text-muted">{p.stage}</span>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="rounded-xl border border-line p-7">
          <h2 className="text-sm text-paper">Files</h2>
          <ul className="mt-5 space-y-4">
            {FILES.map((f) => (
              <li key={f.name} className="flex items-center justify-between text-sm">
                <span className="text-paper">{f.name}</span>
                <span className="text-xs text-muted">{f.size}</span>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="rounded-xl border border-line p-7">
          <h2 className="text-sm text-paper">Messages</h2>
          <ul className="mt-5 space-y-4">
            {MESSAGES.map((m) => (
              <li key={m.from} className="text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-paper">{m.from}</span>
                  <span className="text-xs text-muted">{m.time}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted">{m.text}</p>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="rounded-xl border border-line p-7">
          <h2 className="text-sm text-paper">Approvals</h2>
          <ul className="mt-5 space-y-4">
            {APPROVALS.map((a) => (
              <li key={a.name} className="flex items-center justify-between text-sm">
                <span className="text-paper">{a.name}</span>
                <span className="text-xs text-accent">Approve</span>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="rounded-xl border border-line p-7">
          <h2 className="text-sm text-paper">Invoices</h2>
          <ul className="mt-5 space-y-4">
            {INVOICES.map((i) => (
              <li key={i.name} className="flex items-center justify-between text-sm">
                <span className="text-paper">{i.name}</span>
                <span className="text-xs text-muted">{i.amount}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>

      <div className="mt-14 text-center">
        <Link
          href="/strategy"
          className="tap focus-ring rounded-sm text-sm text-paper transition-colors hover:text-accent"
        >
          Book a strategy session
        </Link>
      </div>
    </div>
</section>
  );
}
