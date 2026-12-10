import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

// Shared helpers for the /api/portfolio/* routes (and the older /api/archive/*
// aliases). The admin key is a server-only environment variable; it is never
// sent to the browser bundle. If it isn't set, every write is refused.
//
// PORTFOLIO_ADMIN_KEY is the current name; ADMIN_PASSWORD is still honoured
// as a fallback so older setups keep working.

export const KEY_HEADER = "x-admin-key";
const LEGACY_HEADER = "x-admin-password";

function expectedKey(): string | undefined {
  return process.env.PORTFOLIO_ADMIN_KEY || process.env.ADMIN_PASSWORD || undefined;
}

export function keyMatches(candidate: string | null | undefined): boolean {
  const expected = expectedKey();
  if (!expected || !candidate) return false;
  // Hash both sides so the buffers are always the same length, which
  // timingSafeEqual requires, without leaking the key length.
  const a = createHash("sha256").update(candidate).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export function keyFromRequest(request: Request): string | null {
  return request.headers.get(KEY_HEADER) || request.headers.get(LEGACY_HEADER);
}

export function isAuthorized(request: Request): boolean {
  return keyMatches(keyFromRequest(request));
}

export function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
}

// Only files in this app's Vercel Blob store may ever be deleted.
export function isBlobStoreUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}
