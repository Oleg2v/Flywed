// @ts-check
import { defineConfig } from 'astro/config';

/** Canonical origin. Set SITE_URL per deployment (preview vs flywed.com). */
const SITE = (process.env.SITE_URL || 'https://flywed.com').replace(/\/+$/, '');

export default defineConfig({
  site: SITE,
  output: 'static',
  // Keep HTML whitespace semantics (Astro 7 defaults to JSX-style stripping,
  // which glues inline elements together — dangerous for Hebrew copy).
  compressHTML: true,
  build: {
    format: 'directory',
    // Inline all CSS: no render-blocking stylesheet requests on first paint.
    inlineStylesheets: 'always',
  },
  prefetch: false,
  devToolbar: { enabled: false },
});
