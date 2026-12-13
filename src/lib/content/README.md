# Content layer

Pages read artworks, contact details and the intro text only through `content()` in `index.ts`.

- `PUBLIC_SANITY_PROJECT_ID` set (see `.env.example` and `src/env.ts`): content comes from Sanity
  (`sanity.ts`, field mapping in `sanity-map.ts`).
- Not set: the local data in `local.ts` is used (handy offline and in tests).

The values are read at build time, and the home page and layout use server loads, so the
prerendered HTML already contains the content: visitors' browsers never query Sanity, they only
load images from `cdn.sanity.io`. **That image CDN checks CORS**, so every origin the site runs
on (localhost, Vercel previews, her domain) must be added with `npx sanity cors add <origin>`.

## Sanity

- Project `koqk0zco`, dataset `production`. Studio code in `/studio`, hosted at
  https://aileen-roper.sanity.studio (`cd studio && npx sanity deploy`).
- Document types: `artwork`, and the singletons `galleryOrder`, `siteSettings`, `storyText`
  (fixed ids equal to the type name).
- Gallery order: the pieces in the `galleryOrder` list first, then any other piece with
  "show in the 3D gallery" ticked, newest first.
- "Available now" lists pieces with status "for sale" and a price.
- Because pages are prerendered, publishing in the Studio only shows on the site after a new
  build (planned: a Sanity webhook that calls the host's deploy hook).

`scripts/import-to-sanity.mjs` did the one-time move of `artworks.generated.json` and
`static/images/art/*` into Sanity. New pieces are now added in the Studio, so
`scripts/optimize-artworks.mjs` is no longer needed.
