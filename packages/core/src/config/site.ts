/**
 * Site-wide configuration shared by both design variants.
 *
 * SITE_URL decides canonical URLs, hreflang, sitemap, Open Graph and JSON-LD
 * ids. It is read from the SITE_URL environment variable at build time so the
 * same code serves a preview (https://<project>.pages.dev) and production
 * (https://flywed.com) without edits. Default: production.
 */
import type { Locale } from '../i18n/locales.ts';

const envUrl =
  (typeof process !== 'undefined' && process.env && process.env.SITE_URL) || '';

export const SITE_URL = (envUrl || 'https://flywed.com').replace(/\/+$/, '');

export const BRAND = {
  name: 'FlyWed',
  legalName: 'FlyWed',
  /** Future production domain, used in copy (not for URLs — use SITE_URL). */
  domain: 'flywed.com',
} as const;

/**
 * Locales that are actually built and published. hreflang, sitemap and the
 * language switcher only ever point at published locales, so we never link
 * to a page that does not exist yet. Stage 1: Hebrew only.
 * To publish Russian/English later: add 'ru' / 'en' here and create
 * src/pages/ru/index.astro and src/pages/en/index.astro in each app.
 */
export const PUBLISHED_LOCALES: readonly Locale[] = ['he'];

export const DEFAULT_LOCALE: Locale = 'he';

/** Set PREVIEW_NOINDEX=1 to add noindex (e.g. to hide previews from search). */
export const NOINDEX =
  typeof process !== 'undefined' && process.env && process.env.PREVIEW_NOINDEX === '1';
