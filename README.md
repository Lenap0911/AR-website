# Aileen Roper — artist website

Portfolio site for Aileen Roper, a visual artist based in the North-West of Ireland.

**Stack:** SvelteKit 3 + Svelte 5 + TypeScript + Vite, three.js + Threlte for the 3D gallery,
Tailwind 4 + shadcn-svelte, Sanity CMS for content, Resend (+ optional Neon Postgres) for inquiries,
Zod for validation, deployed on Vercel.

## Run it

Needs Node 24.15 or newer (Node 26 is what's used locally; the Sanity CLI requires it).

```bash
npm install
cp .env.example .env    # fill in what you have; the site runs without most of it
                        # (values that ARE set are checked at startup, see src/env.ts)
npm run dev             # http://localhost:5173
```

| Command          | What it does                                  |
| ---------------- | --------------------------------------------- |
| `npm run dev`    | dev server with hot reload                    |
| `npm test`       | unit tests (Vitest)                           |
| `npm run check`  | Svelte + TypeScript type check                |
| `npm run format` | Prettier                                      |
| `npm run build`  | production build (see the Windows note below) |

> **Windows:** `npm run build` ends with an `EPERM ... symlink` error from the Vercel adapter unless
> Windows Developer Mode is on. The site itself has built fine at that point; Vercel builds on Linux and is
> not affected.

> **After pulling changes that touch `package.json`:** stop `npm run dev`, run `npm install`, start it again.

## The site

The home page is one story told sideways: visitors scroll normally and the parts slide left. The nav
jumps to each part; phones (640px wide or less) get the parts stacked vertically.

1. **Intro** — opens close up on the eyes of graphic 2, the figure builds itself up around them and the
   view pulls back. Then the "studio": graphic 1 (ink) grows out from one patch, with Aileen's portrait,
   a black-and-white light rising from her hands, and her intro text typed in word by word.
2. **Gallery** — a 3D wall (Threlte). Scrolling walks the camera along it; the piece in front of you is in
   the spotlight, the others fall back into the dark. Clicking a piece flies it into a full-screen,
   zoomable view (View Transitions API) and back.
3. **Available now** — only shown (on the page and in the nav) when at least one piece is for sale.
4. **Commission me** — the commission form.
5. **Contact**

Add, remove or reorder parts: the `<section class="panel" id="...">` in `src/routes/+page.svelte`, plus
the same id and nav label in `storyPanels` in `src/lib/story/story.svelte.ts`.

## Where things are

```
src/
├── routes/
│   ├── +page.svelte           → THE site: the horizontal story
│   ├── layout.css             → all global styling; colours and fonts are the :root variables
│   ├── commission/            → form action (+ a plain backup page for browsers without JavaScript)
│   ├── inquire/               → "Ask about this piece" form (/inquire?artwork=<slug>)
│   ├── for-sale/, portfolio/  → old links, redirect to /#available and /#gallery
│   └── lab/                   → 3D sandbox (not in the nav)
├── lib/
│   ├── components/            → Hero (intro + studio), InkGrow (WebGL ink growth), Nav, InquiryForm, ...
│   ├── gallery/               → 3D gallery: scene, paintings, spotlight, full-screen viewer, morph.ts
│   ├── story/                 → the horizontal scroll (HorizontalStory.svelte + the list of parts)
│   ├── content/               → content layer: Sanity, or local data as a fallback (see its README)
│   ├── inquiry/               → form schema (Zod), email template, submit flow
│   └── server/                → Neon + Resend code (never sent to the browser)
static/
├── fonts/                     → Patchwork (headings) + Aileen's handwriting (everything else)
└── images/graphics/           → graphics 1–4, intro frames, studio assets (all generated, see below)
studio/                        → the Sanity Studio (its own package.json)
scripts/                       → asset build scripts (see below)
references/                    → source files: Aileen's photo and font, design references
db/schema.sql                  → creates the inquiries table in Neon
```

## Content (Sanity)

Aileen edits everything in the Sanity Studio: **https://aileen-roper.sanity.studio**
(project `koqk0zco`, dataset `production`, code in `/studio`, deploy with `cd studio && npx sanity deploy`).

- Artworks, gallery order, contact details and the intro text come from Sanity when
  `PUBLIC_SANITY_PROJECT_ID` is set; without it the local data in `src/lib/content/local.ts` is used.
- **Available now:** pieces with status "for sale" and a price. To sell a piece that should stay in the
  gallery, duplicate it in the Studio and give the copy the status and price.
- Pages are prerendered, so a change published in the Studio shows on the site **after the next build**
  (planned: a Sanity webhook that triggers a Vercel deploy).
- Sanity's image CDN checks CORS: every origin the site runs on (localhost, Vercel previews, her domain)
  must be added with `npx sanity cors add <origin>`, or images fail to load.

More detail: `src/lib/content/README.md`.

## Inquiries (commission + "Ask about this piece")

Both forms post to the server, which validates with Zod, then:

1. saves the inquiry in Neon (`inquiries` table), **if** `DATABASE_URL` is set;
2. emails it to Aileen via Resend (reply-to = the visitor, reference images attached), **if** `RESEND_API_KEY` is set.

The visitor sees "thank you" when at least one of those worked, and an "email me directly" message when
neither did. A hidden honeypot field drops most spam bots.

**Setup:**

1. Resend: create an account, verify a domain (or use `onboarding@resend.dev` while testing, which only
   delivers to your own Resend email), put the key in `RESEND_API_KEY`, set `INQUIRY_TO` / `INQUIRY_FROM`.
2. Neon (optional): create a project, run `db/schema.sql` in its SQL editor, put the connection string in
   `DATABASE_URL`.
3. Add the same variables in Vercel → Project → Settings → Environment Variables.

## Fonts

- **Patchwork** (SIL Open Font License, `static/fonts/OFL.txt`) for headings, the nav and the logo, always
  lowercase.
- **Aileen's Handwriting**, her own font, for all other text, with normal capitalisation. The web file is
  built from her original (`references/fonts/AileensHandwriting-Regular.otf`) by `scripts/build-font.py`,
  which evens it out for typesetting: over-tall lowercase letters are scaled down, p/g/y/j drop below the
  line, and the quotes are lowered.

  ```bash
  pip install fonttools brotli
  python scripts/build-font.py
  ```

  After rebuilding, bump the `?v=` number on the font's url in `src/routes/layout.css`, or browsers keep
  showing their saved copy of the old font.

## Generated images

The images under `static/images/graphics/` are made by scripts (sharp), from the sources in
`references/` and the original graphics. Re-run a script after changing its settings or its source:

| Script                            | Makes                                                           |
| --------------------------------- | --------------------------------------------------------------- |
| `scripts/optimize-graphics.mjs`   | graphics 1–4 (from her SVG exports) in webp/avif, several sizes |
| `scripts/build-hero-intro.mjs`    | the eyes + build-up frames of the intro                         |
| `scripts/build-ink-intro.mjs`     | `ink-arrival.png`, the map the ink grows along                  |
| `scripts/build-studio-assets.mjs` | Aileen's portrait (cropped, toned, faded edges) + the glow      |
| `scripts/build-magic-light.mjs`   | the light rising from her hands                                 |

Run them with `node scripts/<name>.mjs`. `build-studio-assets.mjs` works from
`references/IMG_1358.PNG`, Aileen's original photo.

## Code notes

- Import shared code with `#lib/...` and the file extension, e.g. `import { content } from '#lib/content/index.ts'`
  (SvelteKit 3 replaced the old `$lib` alias; it is defined under `"imports"` in `package.json`).
- Server settings are read from `$app/env/private` and declared, with checks, in `src/env.ts`.
- The intro animations only run on screens wider than 640px and are skipped for `prefers-reduced-motion`.
- Analytics: Vercel Web Analytics via a plain `<script>` in `src/routes/+layout.svelte` (the
  `@vercel/analytics` npm package does not support SvelteKit 3 yet). Turn it on in Vercel → Analytics.

## Still to do

1. Deploy to Vercel on Aileen's domain (add the domain and preview URLs to Sanity CORS).
2. Sanity webhook → Vercel deploy hook, so published changes go live on their own.
3. Resend (and optionally Neon) accounts + env vars, so the forms send email.
