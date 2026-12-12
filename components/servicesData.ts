export type Stop = {
  id: string;
  title: string;
  short: string;
  desc: string;
  includes: string[];
  lat: number;
  lon: number;
  size: number;
};

export const STOPS: Stop[] = [
  { id: "brand", title: "Brand and website", short: "Brand & web", desc: "A brand identity, its guidelines and a website built to match.", includes: ["Logo, type and color", "Voice and messaging guide", "Website design and build"], lat: 14, lon: 0, size: 0.075 },
  { id: "content", title: "Content", short: "Content", desc: "A monthly plan for photo, video and social posts, shot so each asset gets reused.", includes: ["Content calendar", "Photo and video library", "Social post templates"], lat: -22, lon: 62, size: 0.06 },
  { id: "funnels", title: "Lead generation", short: "Leads", desc: "Landing pages and booking flows, with tracking that shows which channel sent each lead.", includes: ["Landing pages", "Booking and contact forms", "Tracking and reporting"], lat: 28, lon: 125, size: 0.07 },
  { id: "cinematic", title: "Film and commercials", short: "Film", desc: "Brand films, commercials and documentary pieces, from script to final color.", includes: ["Brand films and commercials", "Photography and art direction", "Short cut-downs for launch"], lat: -12, lon: 188, size: 0.085 },
  { id: "ai", title: "AI-assisted production", short: "AI-assisted", desc: "AI tools speed up editing and design. A person directs and approves every piece.", includes: ["Faster edit and design rounds", "Drafts and variations to choose from", "Human review on every output"], lat: 20, lon: 251, size: 0.065 },
  { id: "executive", title: "Client reporting", short: "Reporting", desc: "Your Linc OS workspace plus regular reports on the work in progress.", includes: ["Client workspace (Linc OS)", "Progress reports", "Ongoing support"], lat: -26, lon: 314, size: 0.07 },
];
