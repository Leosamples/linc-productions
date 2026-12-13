/**
 * Executive Discovery (v2). Question wording, options and order are NOT stored
 * here: they come from the Linc OS discovery API, which is seeded word for
 * word from the content handoff. Only the screen chrome lives here.
 *
 * INSIGHTS: the three deterministic completion insights belong to the content
 * handoff (REVIEW-ITEMS.md #1), so this map is empty until it arrives. Keys
 * are "<questionKey>.<optionKey>". The completion screen shows the first three
 * matches in INSIGHT_ORDER, and nothing when none are defined.
 */
export const API_BASE = (process.env.NEXT_PUBLIC_LINCOS_API_URL ?? "").replace(/\/$/, "");
export const VERSION_PREFIX = "v2";

export const LEAD_FIELDS = [
  { name: "fullName", label: "Full name", type: "text", autoComplete: "name", required: true },
  { name: "email", label: "Email", type: "email", autoComplete: "email", required: true },
  { name: "company", label: "Company", type: "text", autoComplete: "organization", required: true },
  { name: "jobTitle", label: "Title", type: "text", autoComplete: "organization-title", required: false },
  { name: "website", label: "Website or profile", type: "text", autoComplete: "url", required: false },
] as const;

export const FINAL_CTA = "Let's Explore What's Possible";

export const INSIGHT_ORDER = ["executive_ambition", "brand_disconnect", "strategic_advantage", "current_position", "partnership_preference", "investment_readiness"] as const;
export const INSIGHTS: Record<string, { title: string; body: string }> = {};
