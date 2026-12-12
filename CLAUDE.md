# Linc Productions site

Next.js 14 (App Router), Tailwind, Framer Motion. Deploys to Vercel from `main`.

## Design & Copy Rules

These rules apply to every change on this site. They exist so the site never drifts back to a generic, template look.

### Type system
- All families are set in one place, `app/layout.tsx`, as CSS variables. Components use only these:
  - `--font-heading`: **Cabinet Grotesk** (Fontshare, ITF Free Font License), self-hosted from `public/fonts/`. Tailwind: `font-heading`.
  - `--font-body`: **Switzer** (Fontshare), self-hosted. Tailwind: `font-sans` (the default).
  - `--font-logo`: Cinzel, **only** for the "Linc Productions" wordmark beside the logo mark. Nothing else.
  - Fallbacks if a family can't be used: Schibsted Grotesk (headings) and Hanken Grotesk (body).
- Headings: weight 700 (500 for small headings), tracking −0.02 to −0.035em, leading 0.95–1.05, sentence case. `.font-heading` sets these defaults.
- Body: 16–18px, leading 1.55–1.65.
- Labels and metadata: body family, uppercase, 11–12px, moderate tracking (about 0.08–0.12em). Use the `.label` class, or `.section-no` for a section number.
- Never: monospace labels, a serif or italic face anywhere outside the logotype, or a headline with one word in a different font or in italics.
- Fonts load with `display: swap` and size-adjusted fallbacks (next/font does this), so text never shifts on load.

### Headings and sections
- No "dot + small label" eyebrow above headings. Show a label only when it carries information (a number, category or date), as a small section number like `02` at the left.
- Every heading is one clear sentence. No chopped slogans or fragments ("Systems. Story. Culture. Growth.", "Six systems. One studio.").
- Use the word "systems" at most twice on the home page.
- No two consecutive sections use the same layout. Pick from:
  1. an editorial numbered list with hairline dividers;
  2. a two-column asymmetric split with a sticky heading;
  3. full-bleed media with text over it;
  4. one large single-statement section.
- A card grid only where content is truly parallel, and at most one card grid per page.
- Cards: a title, one specific sentence and a plain text link. No rounded icon squares, no keyword chips, no "Learn more →".

### Shape
- Two radii only: 6px (`rounded-md`) for buttons, inputs and small controls; 12px (`rounded-xl`) for panels and cards. No pills (`rounded-full` is only for true circles: dots, the round close button, the Play cursor).
- The "Book a strategy session" button is the single high-contrast (filled) call to action. Other actions are outlined buttons or plain text links.

### Color
- Accent: the sun's warm amber, `#F2A65A` (Tailwind `accent`), for links, active states and key numbers. One accent only.
- UI highlights and hairlines that need presence: the logo's silver, `#C8CCD2` (Tailwind `chrome`).
- Cyan (`#35B7FF`, Tailwind `cyan`) only for small functional uses and the existing backdrop and iris artwork.
- Text contrast is at least 4.5:1 (3:1 for large text), including text over video, WebGL and images. Add a scrim rather than lighten text.

### Copy
- No em dashes. Use a period, comma or colon.
- Banned words and patterns: "Introducing", "seamless", "elevate", "unlock", "tailored", "craft/crafted", "leverage", "end-to-end", "world-class", "cutting-edge", "in today's…", "not just X but Y", and "X, Y and Z" lists used as filler.
- Write short, plain, confident sentences about what we make, for whom, and what happens next.
- If a claim has no specific fact behind it, shorten it or cut it. Never invent clients, numbers or testimonials.
- Client visibility rules stay as they are: the documentary's client shows only through the `showClient` flag in `components/studioData.ts`, and the commercial's client is never named anywhere.

### Accessibility (keep)
- Skip link, visible focus outline, Pause motion control for ambient animation, reduced-motion support, captions on studio films, labelled forms, 24px minimum targets (44px for the Studio filter on phones). See `/accessibility`.
