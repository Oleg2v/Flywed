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
 * Locales the site may be built in. A locale only produces the pages that have a content
 * file in it (data/<locale>/<page>.json, see i18n/routes.ts isPublished()), so listing a
 * language here never creates an empty or untranslated page. Remove a locale to switch it off.
 */
export const PUBLISHED_LOCALES: readonly Locale[] = ['he', 'ru', 'en'];

export const DEFAULT_LOCALE: Locale = 'he';

/** Set PREVIEW_NOINDEX=1 to add noindex (e.g. to hide previews from search). */
export const NOINDEX =
  typeof process !== 'undefined' && process.env && process.env.PREVIEW_NOINDEX === '1';
