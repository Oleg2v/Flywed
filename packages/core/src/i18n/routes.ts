/**
 * Route registry: every page of the site with its path per locale.
 * Paths are locale-relative and always end with "/" (trailing-slash policy, strategy §4.3).
 *
 * A page is PUBLISHED in a locale only when its content file exists there
 * (data/<locale>/<file>.json, see route-keys.ts) and that locale also has a homepage.
 * Nothing is listed by hand: menus, footer, language switcher, hreflang, sitemap and
 * llms.txt all ask isPublished(), so no link ever points at a page that was not built.
 */
import { PUBLISHED_LOCALES, SITE_URL, DEFAULT_LOCALE } from '../config/site.ts';
import { LOCALES, ALL_LOCALES, type Locale } from './locales.ts';
import { ROUTE_FILES, ROUTE_KEYS, type RouteKey } from './route-keys.ts';
import { hasContent, getPageCopy, getBlogPosts, getBlogPost, blogPostLocales } from '../content/index.ts';

export { ROUTE_FILES, ROUTE_KEYS, type RouteKey, type RouteFile } from './route-keys.ts';

export interface RouteDef {
  /** locale-relative path, e.g. '/' or '/packages/' */
  path: Record<Locale, string>;
  /** sitemap priority hint (0..1) */
  priority: number;
  changefreq: 'weekly' | 'monthly' | 'yearly';
  /** what the page's JSON-LD describes: offers = Service with prices; article = reference guide */
  kind: 'home' | 'offers' | 'article' | 'service' | 'blog';
  /** built, but kept out of the sitemap and hreflang (page content can also set seo.noindex) */
  noindex?: boolean;
  /** limit the locales this page may be built in (default: every locale that has its file) */
  locales?: readonly Locale[];
  /** lastmod per locale when the content file has no "updated" date (strategy §4.6) */
  lastmod?: Partial<Record<Locale, string>>;
}

const same = (p: string): Record<Locale, string> => ({ he: p, ru: p, en: p });

export const ROUTES: Record<RouteKey, RouteDef> = {
  home: { path: same('/'), priority: 1, changefreq: 'weekly', kind: 'home' },
  packages: { path: same('/packages/'), priority: 0.9, changefreq: 'monthly', kind: 'offers' },
  guide: { path: same('/guide/'), priority: 0.8, changefreq: 'monthly', kind: 'article' },
  documents: { path: same('/documents/'), priority: 0.8, changefreq: 'monthly', kind: 'article' },
  registration: { path: same('/registration-in-israel/'), priority: 0.8, changefreq: 'monthly', kind: 'article' },
  mixedCouples: { path: same('/mixed-couples/'), priority: 0.8, changefreq: 'monthly', kind: 'article' },
  jewishWedding: { path: same('/jewish-wedding/'), priority: 0.8, changefreq: 'monthly', kind: 'service' },
  blog: { path: same('/blog/'), priority: 0.6, changefreq: 'weekly', kind: 'blog' },
};

const fileOf = (key: RouteKey) => ROUTE_FILES[key];

/** Is this page built in this locale? (its content file exists, and the locale has a homepage) */
export function isPublished(key: RouteKey, locale: Locale): boolean {
  const def = ROUTES[key];
  if (!PUBLISHED_LOCALES.includes(locale)) return false;
  if (def.locales && !def.locales.includes(locale)) return false;
  if (key === 'blog' && !getBlogPosts(locale).length) return false;
  return hasContent(fileOf(key), locale) && (key === 'home' || hasContent(fileOf('home'), locale));
}

/** Locales this page is built in, in ALL_LOCALES order (he, ru, en). */
export function routeLocales(key: RouteKey): Locale[] {
  return ALL_LOCALES.filter((l) => isPublished(key, l));
}

/** Locales that have a homepage (= the site exists in that language). */
export function siteLocales(): Locale[] {
  return routeLocales('home');
}

/** Route keys published in a locale, in registry order. */
export function publishedRoutes(locale: Locale): RouteKey[] {
  return ROUTE_KEYS.filter((k) => isPublished(k, locale));
}

/** noindex from the route (code) or from the page's own seo.noindex (content). */
export function pageNoindex(key: RouteKey, locale: Locale): boolean {
  if (ROUTES[key].noindex) return true;
  if (!hasContent(fileOf(key), locale)) return false;
  return getPageCopy(fileOf(key), locale).seo.noindex;
}

/** Published and indexable: goes to the sitemap, hreflang and llms.txt. */
export function isIndexable(key: RouteKey, locale: Locale): boolean {
  return isPublished(key, locale) && !pageNoindex(key, locale);
}

/** Last substantive change: the page's "updated" date, else ROUTES lastmod, else undefined.
    The blog list changes with its newest post. */
export function routeLastmod(key: RouteKey, locale: Locale): string | undefined {
  if (key === 'blog' && isPublished('blog', locale)) {
    const own = (getPageCopy('blog', locale) as { updated?: string }).updated ?? '';
    const newest = getBlogPosts(locale).map((p) => p.updated).sort().at(-1) ?? '';
    return (own > newest ? own : newest) || undefined;
  }
  if (hasContent(fileOf(key), locale)) {
    const updated = (getPageCopy(fileOf(key), locale) as { updated?: string }).updated;
    if (updated) return updated;
  }
  return ROUTES[key].lastmod?.[locale] || undefined;
}

/** Root-relative URL for a route in a locale, e.g. '/ru/packages/' */
export function localePath(key: RouteKey, locale: Locale): string {
  return `${LOCALES[locale].prefix}${ROUTES[key].path[locale]}`;
}

/** Link to a page (with an optional "#section"), or null when that page is not built in this locale. */
export function pageHref(key: RouteKey, locale: Locale, hash = ''): string | null {
  return isPublished(key, locale) ? `${localePath(key, locale)}${hash}` : null;
}

/** A menu or footer link of site.json: a page, an optional "#section" on it, and a homepage
    section to use while the page is not built yet (see schema/common.ts pageLink). */
export interface PageLinkInput {
  page: RouteKey;
  hash?: string;
  fallback?: string;
}

export interface ResolvedLink {
  href: string;
  /** the page the link opens (the homepage when the fallback is used) */
  route: RouteKey;
  /** true when it points at the page being rendered (no section): aria-current="page" */
  current: boolean;
}

/**
 * Resolve a site.json link for the page being rendered (`here`). Returns null when the page is
 * not built in this locale and the link has no fallback (the item is hidden). Links to a section
 * of the current page are plain "#id" (smooth in-page scrolling, no reload).
 */
export function resolvePageLink(link: PageLinkInput, locale: Locale, here: RouteKey): ResolvedLink | null {
  let route = link.page;
  let hash = link.hash ?? '';
  if (!isPublished(route, locale)) {
    if (!link.fallback || !isPublished('home', locale)) return null;
    route = 'home';
    hash = link.fallback;
  }
  if (route === here) {
    return { href: hash || localePath(route, locale), route, current: !hash };
  }
  return { href: `${localePath(route, locale)}${hash}`, route, current: false };
}

/** Absolute URL (canonical form) */
export function absoluteUrl(pathname: string): string {
  return `${SITE_URL}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
}

export interface Alternate {
  hreflang: string;
  href: string;
}

/**
 * hreflang alternates: every indexable language version of the page, plus x-default
 * (the default locale's version, or the first one when the page has no default-locale version).
 */
export function alternates(key: RouteKey): Alternate[] {
  const locales = ALL_LOCALES.filter((l) => isIndexable(key, l));
  if (!locales.length) return [];
  const list: Alternate[] = locales.map((l) => ({ hreflang: LOCALES[l].hreflang, href: absoluteUrl(localePath(key, l)) }));
  const xDefault = locales.includes(DEFAULT_LOCALE) ? DEFAULT_LOCALE : locales[0];
  list.push({ hreflang: 'x-default', href: absoluteUrl(localePath(key, xDefault)) });
  return list;
}

export interface LanguageLink {
  locale: Locale;
  href: string;
  /** the same page in that language (false: that language's homepage) */
  samePage: boolean;
  current: boolean;
}

/** Language switcher: the same page in each site language if it exists there, else that language's home. */
export function languageLinks(key: RouteKey, locale: Locale): LanguageLink[] {
  return siteLocales().map((l) => {
    const samePage = isPublished(key, l);
    return { locale: l, href: localePath(samePage ? key : 'home', l), samePage, current: l === locale };
  });
}

/**
 * getStaticPaths() for a page file at src/pages/[...lang]/<page>.astro: one entry per
 * published locale; `lang` is undefined for the default locale (served at the root).
 */
export function staticPaths(key: RouteKey) {
  return routeLocales(key).map((locale) => ({
    params: { lang: LOCALES[locale].prefix.slice(1) || undefined },
    props: { locale },
  }));
}

// ── Blog posts (not route keys: one address per post, /blog/<slug>/) ─────────────────────────────

/** Is this post built in this locale? (it exists, is not a draft, and the blog is published there) */
export function isPostPublished(slug: string, locale: Locale): boolean {
  return isPublished('blog', locale) && Boolean(getBlogPost(locale, slug));
}

/** Root-relative URL of a post, e.g. '/ru/blog/when-to-marry/' */
export function postPath(slug: string, locale: Locale): string {
  return `${localePath('blog', locale)}${slug}/`;
}

/** Locales a post is built in. */
export function postLocales(slug: string): Locale[] {
  return blogPostLocales(slug).filter((l) => isPostPublished(slug, l));
}

/** Published and indexable post (sitemap, hreflang, llms.txt). */
export function isPostIndexable(slug: string, locale: Locale): boolean {
  return isPostPublished(slug, locale) && !getBlogPost(locale, slug)!.seo.noindex;
}

/** hreflang alternates of a post: its indexable language versions plus x-default. */
export function postAlternates(slug: string): Alternate[] {
  const locales = ALL_LOCALES.filter((l) => isPostIndexable(slug, l));
  if (!locales.length) return [];
  const list: Alternate[] = locales.map((l) => ({ hreflang: LOCALES[l].hreflang, href: absoluteUrl(postPath(slug, l)) }));
  const xDefault = locales.includes(DEFAULT_LOCALE) ? DEFAULT_LOCALE : locales[0];
  list.push({ hreflang: 'x-default', href: absoluteUrl(postPath(slug, xDefault)) });
  return list;
}

/** Language switcher on a post: the same post where it is translated, else that language's blog, else its home. */
export function postLanguageLinks(slug: string, locale: Locale): LanguageLink[] {
  return siteLocales().map((l) => {
    const samePage = isPostPublished(slug, l);
    const href = samePage ? postPath(slug, l) : localePath(isPublished('blog', l) ? 'blog' : 'home', l);
    return { locale: l, href, samePage, current: l === locale };
  });
}

