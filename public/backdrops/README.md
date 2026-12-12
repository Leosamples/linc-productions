# Section backdrop plates

Drop photo plates here and redeploy; `components/Plate.tsx` picks them up at build time.

- `backdrop-hero.jpg` (or `.webp`): first screens of inner pages
- `backdrop-mid.jpg`: services, studio, work sections
- `backdrop-cta.jpg`: final call to action and the footer

Optional optimized versions (used through `<picture>` when present):
`backdrop-<name>-2400.avif`, `backdrop-<name>-2400.webp`, `backdrop-<name>-1200.webp`.
For example, with ffmpeg:

    ffmpeg -i backdrop-mid.jpg -vf scale=2400:-2 -c:v libwebp -quality 80 backdrop-mid-2400.webp
    ffmpeg -i backdrop-mid.jpg -vf scale=1200:-2 -c:v libwebp -quality 80 backdrop-mid-1200.webp

Until a file exists, that plate is drawn in CSS (deep-blue field, off-center bloom,
light arc, faint stars, vignette, grain).
