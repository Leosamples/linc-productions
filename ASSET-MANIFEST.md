# Asset manifest

Every image the site uses that isn't already part of the portfolio data.
`npm run check:placeholders` (also the `prebuild` step) fails any build that references
`public/placeholders/` unless `ALLOW_PLACEHOLDERS=true` is set on purpose.

## Placeholders (AI-generated)

None ship. Before the V2 launch (2026-12-13) the one placeholder in use
(PLACEHOLDER-02, Production chapter) was replaced with a real podcast frame, and
public/placeholders/ was removed from the repo. The originals and their manifest
stay in ~/Downloads/linc-mockup-assets for future staging work. To use one again in
staging, put it back under public/placeholders/ and render it with
components/media/PlaceholderImage.tsx (tagged, "Illustrative image:" alt); the
prebuild check then blocks production builds until it is replaced.

## Real Linc work (approved, already public)

| File | What it is | Used on | Status |
|---|---|---|---|
| public/video/studio/podcast-v2-wide.jpg | Frame at 0:55 of Linc's video podcast (wide two-shot; no show or client name visible) | Home hero, scene 03 match cut | real |
| public/video/studio/podcast-v2-host.jpg | Frame at 0:30 of Linc's video podcast (host on set; no show or client name visible) | Home, Production chapter | real |
| public/video/studio/commercial-v2-table.jpg | Frame at 0:05.5 of Linc's commercial (client never named) | Home, Production chapter | real |
| public/video/studio/*-poster.jpg, *.mp4, *.vtt | Existing portfolio films, posters and captions | Featured work | real |

## NASA imagery (public domain, see public/globe/SOURCE.md)

| File | Source | Status |
|---|---|---|
| public/globe/earth-night-4096.jpg, -2048.jpg | NASA Earth Observatory, "Earth at Night" 2012 composite (record 79765, 13500×6750 original), resized | licensed (public domain) |
| public/globe/earth-day-2048.jpg, -1024.jpg | NASA GIBS, Blue Marble Next Generation layer, resized | licensed (public domain) |
| public/globe/earth-clouds-2048.jpg, -1024.jpg | Derived from NASA GIBS VIIRS (Suomi NPP) true color, 2024-06-15, minus the Blue Marble base, as a greyscale cloud mask | licensed (public domain), derived |
| public/globe/horizon-desktop.jpg, horizon-mobile.jpg | Renders of the site's own 3D Earth scene (the NASA textures above) at scroll 0; used as first paint, reduced-motion and no-WebGL still | own render |
