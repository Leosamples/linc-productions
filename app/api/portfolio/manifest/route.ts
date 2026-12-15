import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { del, list, put } from "@vercel/blob";
import { isAuthorized, unauthorized } from "@/lib/archive-auth";

export const dynamic = "force-dynamic";

// Where the live manifest lives in Vercel Blob:
//
// - portfolio/manifest.json: the latest copy, overwritten on every save.
// - portfolio/history/<ms timestamp>-<random>.json: one snapshot per save.
//
// Reads use the newest snapshot. Blob's CDN caches public files for up to 60
// seconds and ignores query strings, so reading the overwritten file right
// after a save can return the previous version. Each snapshot has its own
// URL and is never overwritten, so it can't be stale. The last KEEP_HISTORY
// snapshots are kept, which doubles as an undo history.
//
// Until anything is saved, GET serves the bundled public/archive/manifest.json.
const MANIFEST_PATH = "portfolio/manifest.json";
const HISTORY_PREFIX = "portfolio/history/";
const KEEP_HISTORY = 20;
const MAX_MANIFEST_BYTES = 1_000_000;
const NO_STORE = { "Cache-Control": "no-store" };
const JSON_HEADERS = { ...NO_STORE, "Content-Type": "application/json; charset=utf-8" };

async function snapshots() {
  const { blobs } = await list({ prefix: HISTORY_PREFIX, limit: 1000 });
  // Pathnames start with a zero-padded ms timestamp, so they sort by save time.
  return blobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1));
}

async function readText(url: string): Promise<string | null> {
  const res = await fetch(url, { cache: "no-store" });
  return res.ok ? res.text() : null;
}

export async function GET() {
  try {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const [newest] = await snapshots();
      let text = newest ? await readText(newest.url) : null;
      if (text === null) {
        const { blobs } = await list({ prefix: MANIFEST_PATH, limit: 10 });
        const saved = blobs.find((b) => b.pathname === MANIFEST_PATH);
        if (saved) text = await readText(saved.url);
      }
      if (text !== null) return new NextResponse(text, { headers: JSON_HEADERS });
    }
  } catch (err) {
    console.error("Reading the saved portfolio manifest failed; using the default.", err);
  }

  const fallback = await readFile(path.join(process.cwd(), "public", "archive", "manifest.json"), "utf8");
  return new NextResponse(fallback, { headers: JSON_HEADERS });
}

// POST: save a new manifest. Requires the admin key (x-admin-key).
export async function POST(request: Request) {
  if (!isAuthorized(request)) return unauthorized();

  const raw = await request.text();
  if (raw.length > MAX_MANIFEST_BYTES) {
    return NextResponse.json({ error: "Manifest is too large." }, { status: 400, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Body is not valid JSON." }, { status: 400, headers: NO_STORE });
  }

  const problem = validateManifest(body);
  if (problem) return NextResponse.json({ error: problem }, { status: 400, headers: NO_STORE });

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: "Blob storage isn't connected to this project yet, so changes can't be saved." },
      { status: 503, headers: NO_STORE }
    );
  }

  const json = JSON.stringify(body);
  try {
    const stamp = String(Date.now()).padStart(15, "0");
    await put(`${HISTORY_PREFIX}${stamp}.json`, json, {
      access: "public",
      addRandomSuffix: true,
      contentType: "application/json",
    });
    await put(MANIFEST_PATH, json, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
  } catch (err) {
    console.error("Saving the portfolio manifest failed.", err);
    return NextResponse.json({ error: "Could not save the manifest." }, { status: 500, headers: NO_STORE });
  }

  // Best effort: trim old snapshots.
  try {
    const old = (await snapshots()).slice(KEEP_HISTORY).map((b) => b.url);
    if (old.length) await del(old);
  } catch (err) {
    console.error("Pruning manifest history failed (ignored).", err);
  }
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}

// Project types for /portfolio: it groups its flight path by these, in this order.
const SHOT_TYPES = ["Commercial", "Podcast", "Documentary", "Film", "Photo"];

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

// Media and links must be site paths or https URLs (no javascript: etc.).
function isSafeUrl(v: unknown): boolean {
  return typeof v === "string" && (v === "" || v.startsWith("/") || v.startsWith("https://"));
}

function validateManifest(body: unknown): string | null {
  if (!isObject(body)) return "Body must be an object.";
  if (!isObject(body.site)) return "site must be an object.";
  if (!isObject(body.intro)) return "intro must be an object.";
  if (!Array.isArray(body.shots)) return "shots must be an array.";
  // Set by the editor on its first save: the bundled seed projects are now part of this list.
  if (body.seedsMerged !== undefined && typeof body.seedsMerged !== "boolean") return "seedsMerged must be true or false.";

  if (body.intro.video !== undefined && !isSafeUrl(body.intro.video)) return "intro.video must be a path or https URL.";
  if (body.intro.playbackRate !== undefined && typeof body.intro.playbackRate !== "number") return "intro.playbackRate must be a number.";
  if (body.avatar !== undefined && !isSafeUrl(body.avatar)) return "avatar must be a path or https URL.";
  if (body.space !== undefined) {
    if (!isObject(body.space)) return "space must be an object.";
    if (body.space.earthVideo !== undefined && !isSafeUrl(body.space.earthVideo)) return "space.earthVideo must be a path or https URL.";
  }

  const menu = body.site.menu;
  if (menu !== undefined) {
    if (!Array.isArray(menu)) return "site.menu must be an array.";
    for (const item of menu) {
      if (!isObject(item)) return "Each menu item must be an object.";
      if (item.href !== undefined && !isSafeUrl(item.href)) return "Menu links must be paths or https URLs.";
    }
  }

  for (let i = 0; i < body.shots.length; i++) {
    const shot = body.shots[i];
    if (!isObject(shot)) return `shots[${i}] must be an object.`;
    if (typeof shot.src !== "string" || !shot.src || !isSafeUrl(shot.src)) return `shots[${i}].src must be a path or https URL.`;
    for (const key of ["thumb", "title", "place", "note"] as const) {
      if (shot[key] !== undefined && typeof shot[key] !== "string") return `shots[${i}].${key} must be a string.`;
    }
    for (const key of ["thumb", "video", "preview", "captions"] as const) {
      if (shot[key] !== undefined && !isSafeUrl(shot[key])) return `shots[${i}].${key} must be a path or https URL.`;
    }
    for (const key of ["client", "year"] as const) {
      if (shot[key] !== undefined && typeof shot[key] !== "string") return `shots[${i}].${key} must be a string.`;
    }
    if (shot.tall !== undefined && typeof shot.tall !== "boolean") return `shots[${i}].tall must be true or false.`;
    if (shot.hideClient !== undefined && typeof shot.hideClient !== "boolean") return `shots[${i}].hideClient must be true or false.`;
    if (shot.type !== undefined && !SHOT_TYPES.includes(shot.type as string)) return `shots[${i}].type must be one of ${SHOT_TYPES.join(", ")}.`;
    // place = subtitle, note = description, type = project type, captions = a .vtt URL.
    // For a video, src is its poster still. hideClient: the client is never shown.
    const allowed = new Set(["src", "thumb", "video", "preview", "title", "client", "place", "year", "note", "tall", "type", "hideClient", "captions"]);
    const extra = Object.keys(shot).find((k) => !allowed.has(k));
    if (extra) return `shots[${i}] has an unknown field "${extra}".`;
  }
  return null;
}
