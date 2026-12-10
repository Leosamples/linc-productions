import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { isAuthorized, unauthorized } from "@/lib/archive-auth";

export const dynamic = "force-dynamic";

// GET /api/portfolio/admin-ui
//
// Serves the portfolio editor (lib/portfolio-admin/editor.js) as JavaScript,
// only to requests carrying the admin key in x-admin-key. The file isn't in
// public/, so there is no other way to download it. The file is bundled into
// this function via outputFileTracingIncludes in next.config.mjs.
export async function GET(request: Request) {
  if (!isAuthorized(request)) return unauthorized();
  const source = await readFile(path.join(process.cwd(), "lib", "portfolio-admin", "editor.js"), "utf8");
  return new NextResponse(source, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
