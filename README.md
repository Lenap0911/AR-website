# aileen roper — artist website

SvelteKit site for Aileen Roper (visual artist). Same stack as the pattern-soundsystem repo:
**SvelteKit 3 + Svelte 5 + TypeScript + Vite 8**, **three.js + Threlte** for 3D, **Tailwind 4 + shadcn-svelte**
for styling, **Neon** (Postgres) + **Resend** for inquiries, **Zod** for validation, deployed on **Vercel**.
Content is set up so it can move to **Sanity CMS** later.

## Run it

```bash
npm install
cp .env.example .env    # fill in what you have; the site runs without any of it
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
> A dev server that was already running keeps the old packages loaded and shows errors.

## Where things are

```
src/
├── routes/                    → one folder per page
│   ├── +page.svelte           → THE site: one horizontal story (intro → about → for sale →
│   │                            portfolio → commission → contact)
│   ├── for-sale/, portfolio/  → old links, redirect to /#for-sale and /#portfolio
│   ├── commission/            → form action (+ a plain backup page for browsers without JavaScript)
│   ├── inquire/               → "ask about this piece" form (/inquire?artwork=<slug>)
│   ├── lab/                   → 3D sandbox (not in the nav)
│   ├── +layout.svelte         → nav + footer around every page
│   └── layout.css             → ALL styling. Colours/fonts are the variables in :root
├── lib/
│   ├── content/               → artworks + contact info (swap for Sanity here, see its README)
│   ├── inquiry/               → form schema (Zod), email template, submit flow (+ tests)
│   ├── server/                → Neon + Resend code (never sent to the browser)
│   ├── story/                 → the horizontal scroll (HorizontalStory.svelte + the list of parts)
│   ├── three/                 → Threlte 3D components
│   └── components/            → Nav, SpikeHero, ArtworkCard, InquiryForm, ...
static/images/                 → logo (png1), spike graphic (png2), later the artwork photos
db/schema.sql                  → creates the inquiries table in Neon
```

## The horizontal story

The home page is one story told sideways. Visitors scroll normally (wheel, trackpad, keyboard)
and the parts slide left; sideways trackpad swipes work too. The nav jumps to each part and underlines
the one in view; a thin line along the bottom shows progress. Phones (640px wide or less) get the
parts stacked vertically instead.

- Add, remove or reorder parts: `<section class="panel" id="...">` in `src/routes/+page.svelte`, and the
  same id + nav label in `storyPanels` in `src/lib/story/story.svelte.ts`.
- Each part's width is set in `layout.css` (`.panel-about`, `.panel-commission`, ...).
- No library is used: a pinned stage + `translate3d`, driven by the page's own scroll position.

## Inquiries (commission + "ask about this piece")

Both forms post to the server, which validates with Zod, then:

1. saves the inquiry in Neon (`inquiries` table), **if** `DATABASE_URL` is set;
2. emails it to Aileen via Resend (reply-to = the visitor, reference images attached), **if** `RESEND_API_KEY` is set.

The visitor sees "thank you" when at least one of those worked, and a friendly "email me directly" message
when neither did. A hidden honeypot field drops most spam bots. No calendar/scheduling (on purpose).

**Setup:**

1. Resend: create an account, verify a domain (or use `onboarding@resend.dev` while testing, which only
   delivers to your own Resend email), put the key in `RESEND_API_KEY`, set `INQUIRY_TO` / `INQUIRY_FROM`.
2. Neon (optional): create a project, run `db/schema.sql` in its SQL editor, put the connection string in
   `DATABASE_URL`.
3. Add the same variables in Vercel → Project → Settings → Environment Variables.

## Code notes

- Import shared code with `#lib/...` and the file extension, e.g. `import { content } from '#lib/content/index.ts'`
  (SvelteKit 3 replaced the old `$lib` alias; it is defined under `"imports"` in `package.json`).
- Server settings are read from `$app/env/private` and declared, with checks, in `src/env.ts`.
- Analytics: Vercel Web Analytics via a plain `<script>` in `src/routes/+layout.svelte` (the
  `@vercel/analytics` npm package does not support SvelteKit 3 yet). Turn it on in Vercel → Analytics.

## Content and images

- Artworks, prices and contact details: `src/lib/content/local.ts`.
- Images: put files in `static/images/` and set `image: '/images/<file>'` on the artwork.
- Portrait (png3): add `static/images/portrait.jpg`, then set `portrait` in `local.ts`.
- Colours + fonts: change only the `:root` variables at the top of `src/routes/layout.css`.
  Tailwind classes such as `text-ink`, `text-ink-dim`, `border-line`, `font-display` follow them.
- UI components: `npx shadcn-svelte@latest add button` (etc.) works; they pick up the same colours.

## 3D

`/lab` shows a test scene: the png2 artwork as a floating, orbitable canvas (`src/lib/three/`).
Three.js is only downloaded on pages that show a scene. Use `<ArtworkCanvas image="/images/..." />` on any page.

## Still to do

1. Pick colours + fonts with Aileen.
2. Real artwork photos + titles/prices in `local.ts` (or Sanity).
3. Portrait photo, finished about text.
4. Resend (and optionally Neon) accounts + env vars; deploy to Vercel.
5. Decide where 3D goes on the real pages.
6. Sanity CMS: see `src/lib/content/README.md`.
