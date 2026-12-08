/**
 * Route registry: every page of the site with its path per locale.
 * Paths are locale-relative and always end with "/" (trailing-slash policy).
 * Only the homepage exists in stage 1; future pages are added here first so
 * hreflang, sitemap and internal links stay consistent.
 */
import { PUBLISHED_LOCALES, SITE_URL, DEFAULT_LOCALE } from '../config/site.ts';
import { LOCALES, type Locale } from './locales.ts';

export type RouteKey = 'home';

export interface RouteDef {
  /** locale-relative path, e.g. '/' or '/packages/' */
  path: Record<Locale, string>;
  /** sitemap priority hint (0..1) */
  priority: number;
  changefreq: 'weekly' | 'monthly' | 'yearly';
  /** locales where this page is built; defaults to PUBLISHED_LOCALES */
  locales?: readonly Locale[];
}

export const ROUTES: Record<RouteKey, RouteDef> = {
  home: { path: { he: '/', ru: '/', en: '/' }, priority: 1, changefreq: 'weekly' },
};

export function routeLocales(key: RouteKey): Locale[] {
  const allowed = ROUTES[key].locales ?? PUBLISHED_LOCALES;
  return PUBLISHED_LOCALES.filter((l) => allowed.includes(l));
}

/** Root-relative URL for a route in a locale, e.g. '/ru/' */
export function localePath(key: RouteKey, locale: Locale): string {
  const p = ROUTES[key].path[locale];
  return `${LOCALES[locale].prefix}${p}`;
}

/** Absolute URL (canonical form) */
export function absoluteUrl(pathname: string): string {
  return `${SITE_URL}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
}

export interface Alternate {
  hreflang: string;
  href: string;
}

/** hreflang alternates for published locales + x-default (default locale). */
export function alternates(key: RouteKey): Alternate[] {
  const locales = routeLocales(key);
  const list: Alternate[] = locales.map((l) => ({
    hreflang: LOCALES[l].hreflang,
    href: absoluteUrl(localePath(key, l)),
  }));
  if (locales.includes(DEFAULT_LOCALE)) {
    list.push({ hreflang: 'x-default', href: absoluteUrl(localePath(key, DEFAULT_LOCALE)) });
  }
  return list;
}
