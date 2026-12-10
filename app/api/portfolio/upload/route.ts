import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { isAuthorized, unauthorized } from "@/lib/archive-auth";

export const dynamic = "force-dynamic";

// POST /api/portfolio/upload
//
// Issues short-lived Vercel Blob client-upload tokens for edit mode. The file
// itself goes straight from the browser to Blob, so large videos bypass the
// 4.5 MB function body limit. Requires the admin key in the x-admin-key header.
//
// Blob calls back here only when onUploadCompleted is set, which it isn't, so
// every request this route sees comes from the edit-mode browser.

const MB = 1024 * 1024;
const IMAGE = { types: ["image/jpeg", "image/png", "image/webp"], max: 15 * MB };
const VIDEO = { types: ["video/mp4", "video/quicktime", "video/webm"], max: 150 * MB };
const IMAGE_PREFIXES = ["portfolio/photos/", "portfolio/posters/"];
const VIDEO_PREFIXES = ["portfolio/video/"];

class BadPathError extends Error {}

export async function POST(request: Request) {
  if (!isAuthorized(request)) return unauthorized();

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: "Blob storage isn't connected to this project yet, so files can't be uploaded." },
      { status: 503 }
    );
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const isVideo = VIDEO_PREFIXES.some((p) => pathname.startsWith(p));
        const isImage = IMAGE_PREFIXES.some((p) => pathname.startsWith(p));
        if (!isVideo && !isImage) throw new BadPathError();
        const rule = isVideo ? VIDEO : IMAGE;
        return {
          allowedContentTypes: rule.types,
          maximumSizeInBytes: rule.max,
          // Every upload gets a unique name, so replacements never collide.
          addRandomSuffix: true,
        };
      },
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof BadPathError) {
      return NextResponse.json(
        { error: "Uploads must go to portfolio/photos/, portfolio/posters/ or portfolio/video/." },
        { status: 400 }
      );
    }
    console.error("Portfolio upload token failed.", err);
    return NextResponse.json({ error: "Upload could not be started." }, { status: 400 });
  }
}
