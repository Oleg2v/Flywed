# FlyWed — flywed.com

Civil weddings in Cyprus for couples from Israel. Stage 1: two homepage design variants (Hebrew), SEO research.

## Structure

```
apps/variant-a      Astro site — Variant A (illustrated scroll story)
apps/variant-b      Astro site — Variant B
packages/core       Shared foundation used by both variants:
  src/config/contacts.ts   ← WhatsApp numbers + Instagram (the ONE place to change them)
  src/config/site.ts       ← SITE_URL, published locales, noindex switch
  src/i18n/                ← he (root, RTL) / ru (/ru/) / en (/en/), route registry, hreflang
  src/content/             ← packages, FAQ, reviews (verbatim), Hebrew copy
  src/seo/                 ← JSON-LD graph, robots.txt, sitemap.xml, llms.txt
  src/components/          ← SeoHead, JsonLd
brand/                     Logos (SVG) and brand sheets for each variant
docs/                      Research and SEO strategy
```

## Commands

```bash
pnpm install
pnpm dev:a          # variant A dev server
pnpm build:a        # static build -> apps/variant-a/dist
pnpm build:b
```

`SITE_URL` (env) sets the canonical origin: `https://flywed.com` by default, the `*.pages.dev` URL on previews.
`PREVIEW_NOINDEX=1` adds meta noindex to every page; robots.txt stays crawlable so the noindex is seen.

## Languages

Hebrew is the default locale at `/`. Russian and English pages go to `/ru/` and `/en/`.
To publish a locale: add it to `PUBLISHED_LOCALES` in `packages/core/src/config/site.ts`, fill its texts in
`packages/core/src/content/`, and add `src/pages/ru/index.astro` / `src/pages/en/index.astro` in each app.
hreflang, sitemap and the language switcher pick it up automatically.

## Photos (temporary)

Current photos are placeholders taken from the client's old site (paradise-wedding.co.il). The client will send
new ones. To swap them:

1. Put the new originals into `assets/source-photos/` and describe them in `assets/source-photos/manifest.json`
   (file, alt_he, setting, quality_score), or edit the registry directly.
2. Run `node tools/curate-photos.mjs` — it writes optimised masters to `packages/core/src/photos/` and regenerates
   `packages/core/src/content/photos.ts` (typed registry with Hebrew alt texts).
3. Both variants only reference photos by key from that registry; AVIF/WebP sizes are generated at build time.
