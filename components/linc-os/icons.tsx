// Thin-line icons for the Linc OS page (24px grid, currentColor).
export type IconName =
  | "overview" | "roadmap" | "brand" | "studio" | "meetings" | "review" | "vault" | "workspace"
  | "settings" | "file" | "arrow";

const P: Record<IconName, string> = {
  overview: "M4 5h7v6H4zM13 5h7v4h-7zM13 11h7v8h-7zM4 13h7v6H4z",
  roadmap: "M5 19V5M5 6h10l-2 3 2 3H5M17 19h2M5 19h8",
  brand: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z",
  studio: "M4 6h12v12H4zM16 10l4-2v8l-4-2M7 10h4",
  meetings: "M5 5h14v10H9l-4 4zM8 9h8M8 12h5",
  review: "M4 12l5 5L20 6",
  vault: "M4 7h16v12H4zM4 7l2-3h12l2 3M10 12h4",
  workspace: "M12 4a4 4 0 110 8 4 4 0 010-8zM5 20c1-4 4-6 7-6s6 2 7 6",
  settings: "M12 9a3 3 0 110 6 3 3 0 010-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1",
  file: "M7 3h7l4 4v14H7zM14 3v4h4",
  arrow: "M5 12h14M13 6l6 6-6 6",
};

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d={P[name]} />
    </svg>
  );
}
