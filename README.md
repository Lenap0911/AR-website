# Aileen Roper — Artist Website (Skeleton / Work in Progress)

This is a bare-bones, working skeleton for Aileen's site. It is not final —
colors, fonts, and real images still need to be added together with Aileen.
Everything below explains what exists, what's a placeholder, and what's left
to do, so you can hand this over to her (or an AI) as a shared brief.

---

## 1. Design direction (pulled from Aileen's inspiration PDF)

- Simple, clean layout. No decoration for its own sake.
- Lowercase text throughout (nav, headings, labels).
- A small logo/name in the corner of the nav — but a **large, off-centre
  heading** on the homepage itself (like the "kunal sharad" example).
- Portfolio/for-sale pages: a grid of simple cards, each labeled with just a
  title + a couple of details (medium, size) — like the "Ugnė Becker" example.
  A subtle hover effect (image nudges outward) nods to that same reference.
- About/home text sits next to a photo, plain and unstyled (no boxes, no
  shadows) — like the "Ugnė Becker" about page.
- No color palette or custom fonts have been chosen yet — this is intentional,
  see `css/style.css` for where to add them once decided with Aileen.

## 2. Folder structure

```
artist-website/
├── index.html          → Home page (about + intro + contact)
├── for-sale.html        → Available/for-sale artworks
├── portfolio.html        → Full past-work portfolio
├── commission.html       → "Commission me" page + form
├── css/
│   └── style.css        → All styling. Colors/fonts are CSS variables at the top.
├── js/
│   └── main.js           → Small bits of interactivity (nav toggle, hover effect)
├── images/
│   └── (empty — see below)
└── README.md             → This file
```

Every page is a plain `.html` file — no build tools, no frameworks. Open
`index.html` directly in a browser to preview, or deploy the whole folder
to Vercel as a static site.

## 3. Images you need to drop in `/images`

Rename your files to match exactly (or update the `src=` in the HTML if you'd
rather keep your own filenames):

| Expected filename       | What it is                                  |
|--------------------------|----------------------------------------------|
| `logo.png`               | png1 — small logo, used in the navbar        |
| `background.jpg`         | png2 — background image, used site-wide      |
| `portrait.jpg`           | png3 — photo of Aileen, used on the homepage |
| `artwork-1.jpg` … `artwork-5.jpg` | Placeholder artwork photos for the "for sale" page |
| `portfolio-1.jpg` … `portfolio-5.jpg` | Placeholder artwork photos for the portfolio page |

Until real files are added, the placeholders show a simple gray box with a
label, so you can see the layout without broken image icons.

## 4. What's already filled in

- Homepage bio text — copied directly from Aileen's draft in the PDF
  (marked "(not finished)" — replace once she finishes it).
- Contact info — `aileenroper02@gmail.com` / `@dextail_` (Instagram), used on
  both the homepage and commission page.
- 5 example cards on `for-sale.html` and `portfolio.html` with made-up names,
  mediums, and measurements — just so you can see the grid. Swap in real
  work whenever it's ready.
- Commission form fields, inspired by the Winkworth Art commission form:
  name, email, preferred medium, size, budget range, deadline, description,
  and a reference-image upload. The form doesn't submit anywhere yet — see
  the note in `commission.html`.

## 5. What's left to do (in order)

1. Pick colors + fonts with Aileen, add them to the `:root` variables at the
   top of `css/style.css`.
2. Drop in `logo.png`, `background.jpg`, `portrait.jpg` from Aileen.
3. Replace the 5 placeholder cards on `for-sale.html` with real artworks
   (photo, title, medium, size, price).
4. Replace the placeholder cards on `portfolio.html` with her actual past
   work.
5. Wire up the commission form to actually send somewhere — easiest options
   for a static site: [Formspree](https://formspree.io) or
   [Getform](https://getform.io) (both work by just changing the form's
   `action` attribute, no backend needed).
6. Finish the About text with Aileen once she's happy with it.

That's the whole skeleton — everything else is filling in the blanks above.
