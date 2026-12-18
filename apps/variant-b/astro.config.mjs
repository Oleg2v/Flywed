// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

/** Canonical origin. Set SITE_URL per deployment (preview vs flywed.com). */
const SITE = (process.env.SITE_URL || 'https://flywed.com').replace(/\/+$/, '');

/** @type {[string, ...string[]]} */
const HEBREW = ['U+0590-05FF', 'U+200C-200F', 'U+20AA', 'U+25CC', 'U+FB1D-FB4F'];
/** @type {[string, ...string[]]} */
const CYRILLIC = ['U+0400-045F', 'U+0490-0491', 'U+04B0-04B1', 'U+2116'];
/** Russian quotation marks « », not in the Latin file */
/** @type {[string, ...string[]]} */
const QUOTES = ['U+00AB', 'U+00BB'];
/** @type {[string, ...string[]]} */
const LATIN = ['U+0020-007E', 'U+00A0', 'U+00A9', 'U+00B7', 'U+00D7', 'U+2010-2014', 'U+2018-201F', 'U+2022', 'U+2026', 'U+20AC', 'U+2190-2193', 'U+2212'];

export default defineConfig({
  site: SITE,
  output: 'static',
  compressHTML: true,
  build: {
    format: 'directory',
    // Inline all CSS: no render-blocking stylesheet requests on first paint.
    inlineStylesheets: 'always',
  },
  prefetch: false,
  // Every page URL ends with "/" (strategy §4.3); Cloudflare Pages serves /x/ from x/index.html.
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  // Variant B type: one grotesque in two voices. Noto Sans Hebrew variable
  // (wght 100-900, wdth 62.5-100): condensed black for display, normal width
  // for text. Cyrillic is Noto Sans variable (same design family, same axes).
  // One family, three unicode-range files: a page downloads only the scripts it
  // shows, and Base.astro preloads the ones its language needs above the fold.
  // Self-hosted and subset (see src/assets/fonts/README.md). Labels: IBM Plex Mono.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'FW Sans',
      cssVariable: '--font-sans',
      fallbacks: ['Arial', 'sans-serif'],
      options: {
        // Order matters: Base.astro picks the preload files by index (0 Hebrew, 1 Latin, 2 Cyrillic;
        // 3 is the tiny « » file, never preloaded, fetched only by pages that show those marks).
        variants: [
          { src: ['./src/assets/fonts/fw-sans-hebrew.woff2'], weight: '100 900', style: 'normal', stretch: '62.5% 100%', unicodeRange: HEBREW, display: 'swap' },
          { src: ['./src/assets/fonts/fw-sans-latin.woff2'], weight: '100 900', style: 'normal', stretch: '62.5% 100%', unicodeRange: LATIN, display: 'swap' },
          { src: ['./src/assets/fonts/fw-sans-cyrillic.woff2'], weight: '100 900', style: 'normal', stretch: '62.5% 100%', unicodeRange: CYRILLIC, display: 'swap' },
          { src: ['./src/assets/fonts/fw-sans-quotes.woff2'], weight: '100 900', style: 'normal', stretch: '62.5% 100%', unicodeRange: QUOTES, display: 'swap' },
        ],
      },
    },
    {
      provider: fontProviders.fontsource(),
      name: 'IBM Plex Mono',
      cssVariable: '--font-mono',
      weights: [500],
      styles: ['normal'],
      subsets: ['latin'],
      display: 'swap',
      fallbacks: ['ui-monospace', 'monospace'],
    },
  ],
});
