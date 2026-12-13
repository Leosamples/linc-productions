#!/usr/bin/env node
// Fails (exit 1) if any source file references public/placeholders, so
// AI-generated stand-ins cannot reach a production build by accident.
// Override only on purpose: ALLOW_PLACEHOLDERS=true npm run build
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const DIRS = ["app", "components", "content", "lib", "public"];
const EXTRA = ["next.config.mjs", "tailwind.config.ts"];
const SKIP = new Set(["node_modules", ".next", "placeholders"]);
const TEXT = /\.(tsx?|jsx?|mjs|cjs|css|json|md|html|svg|txt|webmanifest|xml)$/i;
const PATTERN = /\/?placeholders\/|PLACEHOLDER-\d/;

const hits = [];
function walk(dir) {
  let entries = [];
  try { entries = readdirSync(dir); } catch { return; }
  for (const name of entries) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (TEXT.test(name)) scan(p);
  }
}
function scan(file) {
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => { if (PATTERN.test(line)) hits.push(`${relative(ROOT, file)}:${i + 1}`); });
}
DIRS.forEach((d) => walk(join(ROOT, d)));
EXTRA.forEach((f) => { try { scan(join(ROOT, f)); } catch {} });

if (!hits.length) {
  console.log("check:placeholders OK: nothing references public/placeholders.");
  process.exit(0);
}
const allowed = process.env.ALLOW_PLACEHOLDERS === "true";
console[allowed ? "warn" : "error"](
  `${allowed ? "WARNING" : "ERROR"}: ${hits.length} reference(s) to AI-generated placeholder images:\n  ${hits.join("\n  ")}\n` +
    (allowed ? "Continuing because ALLOW_PLACEHOLDERS=true." : "Replace them with real, approved imagery, or set ALLOW_PLACEHOLDERS=true on purpose."),
);
process.exit(allowed ? 0 : 1);
