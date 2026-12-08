// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

/** Canonical origin. Set SITE_URL per deployment (preview vs flywed.com). */
const SITE = (process.env.SITE_URL || 'https://flywed.com').replace(/\/+$/, '');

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
  devToolbar: { enabled: false },
  // Variant A type: Bona Nova (display, storybook serif with real Hebrew,
  // Cyrillic and Latin) + Rubik (UI/body, variable, same three scripts).
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Bona Nova',
      cssVariable: '--font-display',
      weights: [400, 700],
      styles: ['normal'],
      subsets: ['hebrew', 'latin', 'cyrillic'],
      display: 'swap',
      fallbacks: ['Georgia', 'serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Rubik',
      cssVariable: '--font-ui',
      weights: ['300 800'],
      styles: ['normal'],
      subsets: ['hebrew', 'latin', 'cyrillic'],
      display: 'swap',
      fallbacks: ['Arial', 'sans-serif'],
    },
  ],
});
