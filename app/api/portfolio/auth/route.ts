import { NextResponse } from "next/server";
import { isAuthorized, unauthorized } from "@/lib/archive-auth";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

// POST /api/portfolio/auth: lets the admin key prompt check a key before
// anything is loaded or changed.
//
// - 503 { missing: ["PORTFOLIO_ADMIN_KEY"] } when the server has no key set,
//   so the page can say exactly what's missing instead of "wrong key".
// - 401 for a wrong or absent key.
// - 200 { ok, missing } for a valid key; missing lists any other env var the
//   uploader needs (BLOB_READ_WRITE_TOKEN). Only names, never values, and only
//   to someone who already holds the key.
export async function POST(request: Request) {
  if (!process.env.PORTFOLIO_ADMIN_KEY && !process.env.ADMIN_PASSWORD) {
    return NextResponse.json(
      { error: "The server has no admin key configured.", missing: ["PORTFOLIO_ADMIN_KEY"] },
      { status: 503, headers: NO_STORE }
    );
  }
  if (!isAuthorized(request)) return unauthorized();
  const missing = process.env.BLOB_READ_WRITE_TOKEN ? [] : ["BLOB_READ_WRITE_TOKEN"];
  return NextResponse.json({ ok: true, missing }, { headers: NO_STORE });
}
