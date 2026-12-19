/**
 * Shared helpers for the admin scripts (cms-config.mjs, admin-panels.mjs).
 *
 * The content schemas and the locale list are TypeScript in packages/core. Node runs them directly
 * (type stripping, Node >= 22.18); photo imports (*.jpg, *.webp) are replaced by a small stub, as
 * only their keys and metadata matter here. The content loader (content/index.ts) uses a Vite-only API
 * (import.meta.glob): it is replaced by a stub that reads the files from disk, so routes.ts (paths,
 * isPublished) works here exactly as in the site build.
 */
import { registerHooks } from 'node:module';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const REPO = resolve(APP, '../..');
export const CORE = join(REPO, 'packages/core/src');
export const CONTENT = join(CORE, 'content/data');
/** As written in config.yml: repository-relative, forward slashes. */
export const CONTENT_REPO_PATH = relative(REPO, CONTENT).split(sep).join('/');
export const PUBLIC_ADMIN = join(APP, 'public/admin');
export const DIST = join(APP, 'dist');

/**
 * content/index.ts reads the data files with import.meta.glob (Vite only). routes.ts needs two of
 * its functions; the admin scripts get them from the files on disk instead.
 */
const CONTENT_INDEX_STUB = `
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const file = (name, locale) => ${JSON.stringify(CONTENT)} + '/' + locale + '/' + name + '.json';
export const hasContent = (name, locale) => existsSync(file(name, locale));
export const getPageCopy = (name, locale) => JSON.parse(readFileSync(file(name, locale), 'utf8'));
const blogDir = (locale) => ${JSON.stringify(CONTENT)} + '/' + locale + '/blog';
export const getBlogPosts = (locale) => existsSync(blogDir(locale))
  ? readdirSync(blogDir(locale)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(blogDir(locale) + '/' + f, 'utf8'))).filter((p) => !p.draft)
  : [];
export const getBlogPost = (locale, slug) => getBlogPosts(locale).find((p) => p.slug === slug);
export const blogPostLocales = (slug) => ['he', 'ru', 'en'].filter((l) => getBlogPost(l, slug));
`;

let hooked = false;
function stubAssets() {
  if (hooked) return;
  hooked = true;
  const contentIndex = pathToFileURL(join(CORE, 'content/index.ts')).href;
  registerHooks({
    load(url, context, nextLoad) {
      if (url === contentIndex) return { format: 'module', shortCircuit: true, source: CONTENT_INDEX_STUB };
      if (/\.(jpe?g|png|webp|avif|gif|svg)$/i.test(url)) {
        const file = fileURLToPath(url);
        return { format: 'module', shortCircuit: true, source: `export default ${JSON.stringify({ src: file, width: 0, height: 0, format: file.split('.').pop() })};` };
      }
      return nextLoad(url, context);
    },
  });
}

/** The parts of packages/core the admin scripts need (schemas, photo keys, locales). */
export async function loadCore() {
  stubAssets();
  const imp = (p) => import(pathToFileURL(join(CORE, p)).href);
  const [schema, photos, locales, site, types, routes] = await Promise.all([
    imp('content/schema/index.ts'),
    imp('content/photos.ts'),
    imp('i18n/locales.ts'),
    imp('config/site.ts'),
    imp('content/types.ts'),
    imp('i18n/routes.ts'),
  ]);
  return {
    PAGE_SCHEMAS: schema.PAGE_SCHEMAS,
    SHARED_SCHEMAS: schema.SHARED_SCHEMAS,
    reviewsSchema: schema.reviewsSchema,
    blogPostSchema: schema.blogPostSchema,
    PHOTO_FILES: photos.PHOTO_FILES,
    PHOTO_KEYS: photos.PHOTO_KEYS,
    LOCALES: locales.LOCALES,
    ALL_LOCALES: locales.ALL_LOCALES,
    DEFAULT_LOCALE: site.DEFAULT_LOCALE,
    PACKAGE_ITEM_KEYS: types.PACKAGE_ITEM_KEYS,
    SITE_URL: site.SITE_URL,
    BRAND: site.BRAND,
    PUBLISHED_LOCALES: site.PUBLISHED_LOCALES,
    /** route key -> page file name (home -> home, packages -> packages-page ...) */
    ROUTE_FILES: routes.ROUTE_FILES,
    ROUTES: routes.ROUTES,
    /** (routeKey, locale) -> '/ru/packages/' */
    localePath: routes.localePath,
    isPublished: routes.isPublished,
  };
}

/** data/<locale>/<name>.json, or null when that file does not exist. */
export function readContent(locale, name) {
  const file = join(CONTENT, locale, `${name}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
}

// ── Built HTML ─────────────────────────────────────────────────────────────────────────────────────

const ENTITIES = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
export function decode(s) {
  return String(s ?? '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
    return ENTITIES[e.toLowerCase()] ?? all;
  });
}

/** Visible text of an HTML fragment (scripts, styles, templates and tags removed). */
export function textOf(html) {
  return decode(
    String(html ?? '')
      .replace(/<(script|style|template|svg|noscript)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ').trim();
}

/** Attributes of one tag as an object (names lowercased). */
export function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
    if (m.index === 0) continue; // the tag name
    out[m[1].toLowerCase()] = m[2] !== undefined || m[3] !== undefined || m[4] !== undefined ? decode(m[2] ?? m[3] ?? m[4]) : '';
  }
  return out;
}

export const tags = (html, name) => [...String(html).matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map((m) => m[0]);

/**
 * Every built page of the site: dist/**\/index.html (directory URLs) and dist/404.html.
 * /admin/ is the CMS and its panels, not a page of the site.
 */
export function builtPages(dist = DIST) {
  const out = [];
  const walk = (dir, base) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (base === '' && (entry.name === 'admin' || entry.name === '_astro')) continue;
        walk(p, `${base}/${entry.name}`);
      } else if (entry.name === 'index.html') {
        out.push({ url: `${base}/`, file: p });
      } else if (base === '' && entry.name === '404.html') {
        out.push({ url: '/404.html', file: p, notFound: true });
      }
    }
  };
  if (existsSync(dist)) walk(dist, '');
  return out.sort((a, b) => a.url.localeCompare(b.url));
}

/** <loc> paths of dist/sitemap.xml (and of sitemap index children, if any). */
export function sitemapPaths(dist = DIST) {
  const read = (name) => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), 'utf8') : '');
  const xml = read('sitemap.xml') || read('sitemap-index.xml');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1]).trim());
  const out = [];
  for (const loc of locs) {
    const path = safePath(loc);
    if (/\.xml$/.test(path)) out.push(...[...read(path.slice(1)).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => safePath(decode(m[1]).trim())));
    else out.push(path);
  }
  return { exists: Boolean(xml), paths: out };
}

/** Pathname of an absolute or root-relative URL, percent-decoded ("" when it is not a URL). */
export function safePath(href) {
  try {
    const u = new URL(href, 'https://x.invalid');
    try { return decodeURI(u.pathname); } catch { return u.pathname; }
  } catch { return ''; }
}

export function originOf(href) {
  try { return new URL(href).origin; } catch { return ''; }
}
