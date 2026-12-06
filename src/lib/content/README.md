# Content layer

Pages read artworks and contact details only through `content()` in `index.ts`.
Today that returns `localSource` (hard-coded data in `local.ts`).

## Adding Sanity later

1. `npm i @sanity/client @sanity/image-url` and create a Sanity project (studio can live in its own repo or `/studio`).
2. Create document types matching `types.ts`: `artwork` (slug, title, medium, size, year, priceEur, image, forSale: boolean, portfolio: boolean) and a singleton `siteSettings` (email, instagram).
3. Write `sanity.ts` exporting a `ContentSource` that runs GROQ queries, e.g.
   `*[_type == "artwork" && forSale] | order(_createdAt desc)`.
4. Return it from `content()` when `PUBLIC_SANITY_PROJECT_ID` is set.
5. Pages are prerendered, so add a Sanity webhook that triggers a Vercel redeploy when content is published
   (or switch the artwork pages to `prerender = false` + `isr` for live updates).
