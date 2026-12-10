# Portfolio archive: media and content

The `/portfolio` page is a standalone 3D archive (`public/archive/index.html`),
served through a rewrite in `next.config.mjs`. Everything it shows (photos,
captions, copy, menu, intro film and avatar) comes from a manifest.

Where the page reads the manifest from, in order:

1. **The saved manifest in Vercel Blob**, via `GET /api/portfolio/manifest`.
   Each save writes `portfolio/manifest.json` (the latest copy) plus a
   snapshot in `portfolio/history/`. The page reads the newest snapshot,
   because Blob's CDN can serve the overwritten `manifest.json` up to 60
   seconds stale. The last 20 snapshots are kept as an undo history.
2. **`public/archive/manifest.json`**, the default shipped with the site. Used
   only when nothing has been saved to Blob yet, or the API is unreachable.

> Once anything has been saved from edit mode, the Blob copy takes priority.
> Editing `public/archive/manifest.json` will **no longer change the live site**
> until the saved copies are removed (see "Reset to the default" below).

## Edit mode (admin)

Nothing about editing is visible to the public: no button, no dropzone, and
no admin code in the page. Visitors never download any of it.

### Opening it

1. Visit `/portfolio?admin=1` (or `/portfolio/photos?admin=1`), or press
   **Shift+M** anywhere on the portfolio page.
2. Enter the admin key (`PORTFOLIO_ADMIN_KEY`). It's checked by the server,
   then kept in this browser tab only (sessionStorage) and cleared when you
   click **Done** or close the tab.
3. Only after the key is verified does the page fetch the editor, from
   `GET /api/portfolio/admin-ui` (which also requires the key). The editor's
   source lives in `lib/portfolio-admin/editor.js`, not in `public/`, so it
   can't be downloaded any other way. The small key prompt is
   `public/archive/admin.js`, loaded only by the URL flag or Shift+M.
4. While unlocked, the sphere stops auto-rotating, gets a blue outline, and a
   toolbar appears at the bottom.
5. Until it's unlocked, the page still catches file drops (so the browser
   never opens the file and leaves the page): the overlay shows, the key prompt
   reopens with "N files waiting", and those files upload as soon as the key is
   accepted. If the prompt is closed, an "Admin locked · Unlock" chip stays at
   the bottom. Visitors without `?admin` never load any of this.
6. If the server is missing `PORTFOLIO_ADMIN_KEY` or `BLOB_READ_WRITE_TOKEN`,
   the page says exactly which one, with the Vercel dashboard steps to fix it,
   instead of failing silently.

Any portfolio URL with `?admin` is sent with `X-Robots-Tag: noindex, nofollow`
(set in `next.config.mjs`) and also gets a robots `noindex` meta tag, so it is
never indexed.

### Controls

- **Drop files anywhere** on the page to add them as new frames (several at
  once is fine), or click **+ Add project** to browse. Each file appears on the
  sphere immediately with a progress ring while it uploads.
- **Drop a file onto an existing frame**, or onto the preview image in its side
  panel, to replace that frame's media, keeping its details. The frame lights up and the overlay says "Drop to replace…".
- **Click a frame** to open its side panel: title, client, category, year,
  description, Replace media, ← Move / Move → (order on the sphere, grid and
  lightbox), and Delete (click twice to confirm).
- Every change saves automatically (debounced). The toolbar shows "Saving…",
  "Uploading…" or "All changes saved". Leaving with work in flight asks first.
- **Index** opens the grid (click a tile to select it). **Intro & avatar**
  replaces the intro film and avatar. **Done** locks edit mode again.

### What happens to uploaded files

- **Photos** are resized in the browser before upload: up to 2400px wide,
  WebP at quality 0.85 (lightbox), plus a 1200px thumbnail (sphere and grid).
  Smaller photos are never enlarged. Browsers that can't encode WebP upload JPEG.
- **Videos** upload as-is, straight from the browser to Blob (so large files
  bypass the 4.5 MB function limit). The browser makes a poster still from the
  first frame that isn't black. If it can't decode the video (e.g. an HEVC
  MOV in Chrome), the frame gets a plain titled poster and a warning: MP4
  (H.264) is the safest format. Video frames show a small play badge on the
  sphere and play in the lightbox.
- Files go to `portfolio/photos/`, `portfolio/posters/` and `portfolio/video/`
  with a random suffix. Replaced or deleted files are removed from Blob after
  the save that dropped them succeeds.

### Size limits

| Kind | Allowed types | Max size |
|---|---|---|
| Photos and avatar | JPEG, PNG, WebP | 15 MB per file (checked by the browser and the server) |
| Videos and intro film | MP4, MOV, WebM | 150 MB (checked by the browser and the server) |

Videos over 40 MB upload, but with a warning: visitors have to download the
intro before it plays, so compress it first, for example:

```bash
ffmpeg -i input.mp4 -c:v libx264 -crf 23 -preset slow -pix_fmt yuv420p -an -movflags +faststart intro.mp4
```

### Deleting files

Only files in this project's Blob store (`*.public.blob.vercel-storage.com`)
are ever deleted, both in the browser and again on the server. Files in
`public/` (like the starting film stills) are never touched.

### Reset to the default

Delete **`portfolio/manifest.json`** and everything under **`portfolio/history/`**:
Vercel dashboard → Storage → your Blob store (`linc-portfolio`) → Browser.
To roll back one step instead, delete only the newest file in `portfolio/history/`. The page then
falls back to `public/archive/manifest.json`. Uploaded photos and videos stay
in the store until you delete them there too.

## Rotating Earth video (space backdrop)

The archive floats in a deep-space backdrop: stars, a faint Milky Way band,
occasional shooting stars, and a small Earth with its Moon on the right. By
default the Earth and Moon are drawn by the page itself. You can replace them
with a rotating-Earth video.

**What the video should look like**

- 16:9, about 10 seconds
- Pure black background (no stars; the page draws its own)
- Earth and Moon small, on the right side of the frame
- Locked-off camera (no pans or zooms), so it loops cleanly

The page blends the video with `screen`, so the black disappears and only the
planets show over the page's own stars.

**Steps**

```bash
npm run space-video -- ~/Downloads/my-earth.mp4
```

This needs ffmpeg (`brew install ffmpeg`). It turns the clip into a seamless
loop (a 10-second clip becomes 8.5 seconds), strips audio, compresses it to
`public/archive/media/video/earth-space.mp4`, warns if it's over 6 MB, and
prints the line to paste. Clips shorter than 4 seconds are rejected.

Then set it in the manifest:

```json
"space": { "earthVideo": "/archive/media/video/earth-space.mp4" }
```

Leave `earthVideo` empty (`""`) to use the built-in Earth and Moon. If the
video fails to load, the page falls back to them automatically.

The video pauses while the index grid is open, dims with the rest of the
backdrop when a photo is open, and stays on its first frame for visitors who
have reduced motion turned on.

> If you've saved changes from edit mode, the live site reads the manifest
> from Blob, so set `space.earthVideo` there too (or reset to the default, see
> above).

## Setup

These environment variables must exist in Vercel (Project → Settings →
Environment Variables) and, for local development, in `.env.local`:

| Variable | Where it comes from |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | Added automatically when a Blob store is connected to the project (Storage → Create → Blob → Connect). |
| `PORTFOLIO_ADMIN_KEY` | The admin key for edit mode (`?admin=1` or Shift+M). Production only; keep a copy in `.env.local` for local work. (`ADMIN_PASSWORD` still works as a fallback.) |

Pull them for local development with:

```bash
npx vercel env pull .env.local
```

`.env.local` is git-ignored. Never commit it.

## Editing offline (without edit mode)

You can still edit `public/archive/manifest.json` directly and commit it. That
file only drives the live site while no saved manifest exists in Blob (see
"Reset to the default").

Its shape:

```json
{
  "site": { "title": "…", "description": "…", "nameParts": ["Linc", "Productions"], "headline": "…",
            "splashTag": "…", "colophon": "…", "bio": "…", "address": ["…"],
            "menu": [{ "label": "The Archive", "action": "grid" }, { "label": "Studio", "action": "link", "href": "/studio" }] },
  "intro": { "video": "/archive/media/video/intro.mp4", "playbackRate": 1 },
  "avatar": "/images/logo-mark.png",
  "shots": [{ "src": "/archive/media/night-orbit.jpg", "thumb": "", "video": "", "title": "…", "client": "…",
              "place": "…", "year": "2026", "note": "…", "tall": false }]
}
```

- `place` is the category and `note` the description. For a video frame,
  `video` is the film and `src` is its poster still.
- `src`, `thumb`, `video` and `avatar` can be a site path starting with `/` or
  a full `https://` URL. If `thumb` is empty, `src` is used.
- Leave `tall` out to decide from the photo's shape.
- Menu `action`: `"grid"` opens the index, `"link"` goes to `href`, `"close"`
  just closes the menu.

## API

All writes need the admin key in the `x-admin-key` header (401 without it).
`/api/archive/*` are older aliases of the same routes.

| Route | Does |
|---|---|
| `GET /api/portfolio/manifest` | The live manifest (Blob, else the bundled default). |
| `POST /api/portfolio/manifest` | Validates and saves a manifest. |
| `POST /api/portfolio/upload` | Issues a Blob client-upload token (type and size checked). |
| `POST /api/portfolio/delete` | Removes files from this project's Blob store only. |
| `POST /api/portfolio/auth` | Checks a key (used by the key prompt). |
| `GET /api/portfolio/admin-ui` | The editor script, only with a valid key. |

## Rebuilding the upload library

Edit mode loads a browser build of `@vercel/blob/client` from
`public/archive/vendor/blob-client.js`. After upgrading `@vercel/blob`, rebuild it:

```bash
npm run archive:vendor
```
