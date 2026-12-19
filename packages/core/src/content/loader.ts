/**
 * Content loader: reads every JSON file under data/, validates it, and serves typed copy.
 *
 * - data/<locale>/<name>.json: one file per locale and name (site, packages, photos, one per page).
 *   This is Sveltia CMS's "multiple folders" layout: file: .../data/{{locale}}/<name>.json.
 * - data/reviews.json: shared by all locales (verbatim reviews in their original language).
 * - data/<locale>/blog/<file>.json: blog posts (schema/blog.ts), one file per post and language.
 *
 * Validation runs once, on the first call to any getter, over ALL files of ALL locales.
 * Any problem throws a ContentError that lists every problem with its file and field, so a bad
 * edit (by hand or from the CMS) fails the build and the live site stays as it is.
 */
import type { z } from 'astro/zod';
import { DEFAULT_LOCALE } from '../config/site.ts';
import { ALL_LOCALES, LOCALES, type Locale } from '../i18n/locales.ts';
import { PHOTO_FILES, PHOTO_KEYS, type PhotoFile, type PhotoKey } from './photos.ts';
import type { PackageItem, Review } from './types.ts';
import {
  FILE_SCHEMAS, PAGE_SCHEMAS, SHARED_SCHEMAS, reviewsSchema, blogPostSchema, fill,
  type BlogPostCopy,
  type ContentFile, type PageKey, type PackagesFile, type SeoCopy, type SiteCopy, type HomeCopy, type PhotosFile,
  type InnerPageKey, type InnerPageCopy,
} from './schema/index.ts';

/** Where the files are, as shown in messages (relative to the repo root). */
export const CONTENT_DIR = 'packages/core/src/content/data';

const LOCALE_FILES = import.meta.glob('./data/*/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const SHARED_FILES = import.meta.glob('./data/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;
/** Blog posts: data/<locale>/blog/<file>.json (schema/blog.ts). */
const POST_FILES = import.meta.glob('./data/*/blog/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;

export class ContentError extends Error {
  readonly problems: string[];
  constructor(problems: string[]) {
    const n = problems.length;
    super(
      `FlyWed content check failed: ${n} problem${n === 1 ? '' : 's'}. The build stops so the live site stays as it is.\n` +
        problems.map((p) => `  - ${p}`).join('\n'),
    );
    this.name = 'ContentError';
    this.problems = problems;
  }
}

export type PageCopy<K extends PageKey> = z.output<(typeof PAGE_SCHEMAS)[K]>;
type Parsed = { [K in ContentFile]?: z.output<(typeof FILE_SCHEMAS)[K]> };
interface Store {
  locales: Map<Locale, Parsed>;
  reviews: z.output<typeof reviewsSchema>['reviews'];
  /** published posts (no drafts) per locale, newest first */
  posts: Map<Locale, BlogPostCopy[]>;
}

/** Keys starting with "_" are notes for people: dropped before validation. */
function stripNotes(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(stripNotes);
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.entries(v).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, stripNotes(x)]));
  }
  return v;
}

function fieldPath(path: readonly PropertyKey[]): string {
  let out = '';
  for (const p of path) out += typeof p === 'number' ? `[${p}]` : out ? `.${String(p)}` : String(p);
  return out;
}

function describe(file: string, error: z.ZodError): string[] {
  return error.issues.map((i) => {
    const at = fieldPath(i.path);
    const where = at ? `${file} → ${at}` : file;
    if (i.code === 'unrecognized_keys') {
      const keys = i.keys.map((k) => `"${k}"`).join(', ');
      return `${where}: unknown field ${keys} (a typo? notes for people must start with "_")`;
    }
    return `${where}: ${i.message}`;
  });
}

/** Shared package fields must be identical to the default locale's (they are copies, not translations). */
function sharedFieldProblems(base: PackagesFile, other: PackagesFile, file: string, baseFile: string): string[] {
  const out: string[] = [];
  const differs = (at: string, mine: unknown, theirs: unknown) =>
    out.push(
      `${file} → ${at}: is ${JSON.stringify(mine)} but ${baseFile} has ${JSON.stringify(theirs)}. ` +
        'Ids, prices, flags and item keys are shared: change them in the default locale, the CMS copies them to every language',
    );
  if (other.packages.length !== base.packages.length) differs('packages', `${other.packages.length} packages`, `${base.packages.length} packages`);
  base.packages.forEach((bp, i) => {
    const op = other.packages[i];
    if (!op) return;
    for (const k of ['id', 'priceEur', 'apostille', 'featured'] as const) if (op[k] !== bp[k]) differs(`packages[${i}].${k}`, op[k], bp[k]);
    const keys = (p: typeof bp) => p.items.map((it) => it.key).join(', ');
    if (keys(op) !== keys(bp)) differs(`packages[${i}].items (keys, in order)`, keys(op), keys(bp));
  });
  if (other.compare.length !== base.compare.length) differs('compare', `${other.compare.length} rows`, `${base.compare.length} rows`);
  base.compare.forEach((br, i) => {
    const or = other.compare[i];
    if (!or) return;
    if (or.id !== br.id) differs(`compare[${i}].id`, or.id, br.id);
    for (const [pkg, cell] of Object.entries(br.values)) {
      const mine = or.values[pkg];
      if (mine && mine.included !== cell.included) differs(`compare[${i}].values.${pkg}.included`, mine.included, cell.included);
    }
  });
  return out;
}

function validateAll(): Store {
  const problems: string[] = [];
  const locales = new Map<Locale, Parsed>();
  const fileOf = (locale: string, name: string) => `${CONTENT_DIR}/${locale}/${name}.json`;

  for (const [path, raw] of Object.entries(LOCALE_FILES)) {
    const m = /^\.\/data\/([^/]+)\/([^/]+)\.json$/.exec(path);
    if (!m) continue;
    const [, loc, name] = m;
    const file = fileOf(loc, name);
    if (!(ALL_LOCALES as string[]).includes(loc)) {
      problems.push(`${file}: "${loc}" is not a locale folder (use ${ALL_LOCALES.join(', ')})`);
      continue;
    }
    if (!(name in FILE_SCHEMAS)) {
      problems.push(`${file}: unknown content file "${name}". Register its schema in packages/core/src/content/schema/index.ts`);
      continue;
    }
    const res = FILE_SCHEMAS[name as ContentFile].safeParse(stripNotes(raw));
    if (!res.success) {
      problems.push(...describe(file, res.error));
      continue;
    }
    const bucket = locales.get(loc as Locale) ?? {};
    (bucket as Record<string, unknown>)[name] = res.data;
    locales.set(loc as Locale, bucket);
  }

  // Every locale that has files needs the shared ones and a homepage (its pages link to it).
  const present = new Set<Locale>([DEFAULT_LOCALE, ...locales.keys()]);
  for (const loc of present) {
    const have = locales.get(loc) ?? {};
    const required: ContentFile[] = [...(Object.keys(SHARED_SCHEMAS) as ContentFile[]), 'home'];
    for (const name of required) {
      if (!have[name] && !problems.some((p) => p.startsWith(fileOf(loc, name)))) {
        problems.push(`${fileOf(loc, name)} is missing (every language folder needs site.json, packages.json, photos.json and home.json)`);
      }
    }
  }

  // Inner pages: "choices" items may point at a package; the id must exist in packages.json.
  for (const [loc, files] of locales) {
    const pkgIds = files.packages?.packages.map((p) => p.id);
    if (!pkgIds) continue;
    for (const [name, data] of Object.entries(files)) {
      const sections = (data as { sections?: { type: string; items?: { package?: string }[] }[] }).sections;
      if (!Array.isArray(sections)) continue;
      sections.forEach((b, i) => {
        if (b.type !== 'choices') return;
        b.items?.forEach((it, j) => {
          if (it.package && !pkgIds.includes(it.package)) {
            problems.push(`${fileOf(loc, name)} → sections[${i}].items[${j}].package: no package has the id "${it.package}" (use ${pkgIds.join(', ')})`);
          }
        });
      });
    }
  }

  const base = locales.get(DEFAULT_LOCALE)?.packages;
  if (base) {
    for (const [loc, files] of locales) {
      if (loc !== DEFAULT_LOCALE && files.packages) {
        problems.push(...sharedFieldProblems(base, files.packages, fileOf(loc, 'packages'), fileOf(DEFAULT_LOCALE, 'packages')));
      }
    }
  }

  let reviews: Store['reviews'] = [];
  const sharedNames = Object.keys(SHARED_FILES).map((p) => p.replace(/^\.\/data\//, ''));
  for (const name of sharedNames) {
    if (name !== 'reviews.json') problems.push(`${CONTENT_DIR}/${name}: unknown content file (only reviews.json is shared by all locales)`);
  }
  const rawReviews = SHARED_FILES['./data/reviews.json'];
  if (rawReviews === undefined) {
    problems.push(`${CONTENT_DIR}/reviews.json is missing`);
  } else {
    const res = reviewsSchema.safeParse(stripNotes(rawReviews));
    if (res.success) reviews = res.data.reviews;
    else problems.push(...describe(`${CONTENT_DIR}/reviews.json`, res.error));
  }

  // Blog posts: one file per post and language; the "slug" field is the address, unique per language.
  const posts = new Map<Locale, BlogPostCopy[]>();
  const slugFiles = new Map<string, string>();
  for (const [path, raw] of Object.entries(POST_FILES)) {
    const m = /^\.\/data\/([^/]+)\/blog\/([^/]+)\.json$/.exec(path);
    if (!m) continue;
    const [, loc, name] = m;
    const file = `${CONTENT_DIR}/${loc}/blog/${name}.json`;
    if (!(ALL_LOCALES as string[]).includes(loc)) {
      problems.push(`${file}: "${loc}" is not a locale folder (use ${ALL_LOCALES.join(', ')})`);
      continue;
    }
    const res = blogPostSchema.safeParse(stripNotes(raw));
    if (!res.success) {
      problems.push(...describe(file, res.error));
      continue;
    }
    const post = res.data;
    const key = `${loc}/${post.slug}`;
    if (slugFiles.has(key)) {
      problems.push(`${file} → slug: "${post.slug}" is already the address of ${slugFiles.get(key)} (two posts in one language need different addresses)`);
      continue;
    }
    slugFiles.set(key, file);
    if (post.updated < post.published) problems.push(`${file} → updated: ${post.updated} is before the publication date ${post.published}`);
    const pkgIds = locales.get(loc as Locale)?.packages?.packages.map((p) => p.id) ?? [];
    post.sections.forEach((b, i) => {
      if (b.type !== 'choices') return;
      b.items.forEach((it, j) => {
        if (it.package && pkgIds.length && !pkgIds.includes(it.package)) {
          problems.push(`${file} → sections[${i}].items[${j}].package: no package has the id "${it.package}" (use ${pkgIds.join(', ')})`);
        }
      });
    });
    if (post.draft) continue;
    const list = posts.get(loc as Locale) ?? [];
    list.push(post);
    posts.set(loc as Locale, list);
  }
  for (const list of posts.values()) list.sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug));

  if (problems.length) throw new ContentError(problems);
  return { locales, reviews, posts };
}

let store: Store | undefined;
function load(): Store {
  store ??= validateAll();
  return store;
}

/** Validate every content file now (throws ContentError). Getters do this on first use anyway. */
export function validateContent(): void {
  load();
}

function need<K extends ContentFile>(name: K, locale: Locale): NonNullable<Parsed[K]> {
  const file = load().locales.get(locale)?.[name];
  if (!file) {
    throw new ContentError([
      `There is no ${LOCALES[locale].nativeName} (${locale}) version of "${name}" yet: create ${CONTENT_DIR}/${locale}/${name}.json. Untranslated pages are never published.`,
    ]);
  }
  return file as NonNullable<Parsed[K]>;
}

/** Does this locale have this file? (Use it to decide which locale versions of a page to build.) */
export function hasContent(name: ContentFile, locale: Locale): boolean {
  return Boolean(load().locales.get(locale)?.[name]);
}

/** Locales that have this file, in ALL_LOCALES order. */
export function contentLocales(name: ContentFile): Locale[] {
  return ALL_LOCALES.filter((l) => hasContent(name, l));
}

/** Global strings: header, footer, final CTA, a11y labels, language names, 404. */
export function getSite(locale: Locale): SiteCopy {
  return need('site', locale);
}

/** Copy of one page (its JSON file), validated against its schema. */
export function getPageCopy<K extends PageKey>(key: K, locale: Locale): PageCopy<K> {
  return need(key, locale) as PageCopy<K>;
}

/** Copy of an inner page (packages-page, guide, ...): the shared inner-page shape of schema/page.ts. */
export function getInnerPage(key: InnerPageKey, locale: Locale): InnerPageCopy {
  return getPageCopy(key, locale) as InnerPageCopy;
}

/** Homepage copy. Throws a clear error for a locale that has no home.json yet. */
export function getHome(locale: Locale): HomeCopy {
  return getPageCopy('home', locale);
}

/** "1,550" style number for a locale */
export function formatPrice(value: number, locale: Locale): string {
  return new Intl.NumberFormat(LOCALES[locale].intl, { maximumFractionDigits: 0 }).format(value);
}

/** A euro price split for display, in the locale's own order: the amount (formatPrice) and the
 *  sign, with `symbolFirst` true where the sign leads ("€500" in English) and false where it
 *  follows ("500 €" in Hebrew and Russian). The order comes from Intl, so every component that
 *  shows a price places the sign the same way. */
export function priceParts(value: number, locale: Locale): { amount: string; symbol: string; symbolFirst: boolean } {
  const parts = new Intl.NumberFormat(LOCALES[locale].intl, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, minimumFractionDigits: 0 }).formatToParts(value);
  const cur = parts.findIndex((p) => p.type === 'currency');
  const num = parts.findIndex((p) => p.type === 'integer');
  return { amount: formatPrice(value, locale), symbol: '€', symbolFirst: cur >= 0 && num >= 0 && cur < num };
}

/** A euro price as text: "500 €" (he, ru, with a no-break space) or "€500" (en). */
export function formatEur(value: number, locale: Locale): string {
  const p = priceParts(value, locale);
  return p.symbolFirst ? `${p.symbol}${p.amount}` : `${p.amount}\u00a0${p.symbol}`;
}

export interface LocalizedPackage {
  id: string;
  priceEur: number;
  apostille: boolean;
  featured: boolean;
  name: string;
  tagline: string;
  venue: string;
  items: Required<PackageItem>[];
  /** prefilled WhatsApp message (labels.whatsappMessage with {name} and {price} filled in) */
  whatsapp: string;
}
export type CompareRow = PackagesFile['compare'][number];
export type CompareCell = CompareRow['values'][string];
export type PackagesCopy = Omit<PackagesFile, 'packages'> & { packages: LocalizedPackage[] };

const packagesCache = new Map<Locale, PackagesCopy>();
/** Packages, comparison rows, labels and notes for a locale (prices are the same in every locale). */
export function getPackages(locale: Locale): PackagesCopy {
  let out = packagesCache.get(locale);
  if (!out) {
    const f = need('packages', locale);
    out = {
      ...f,
      packages: f.packages.map((p) => ({ ...p, whatsapp: fill(f.labels.whatsappMessage, { name: p.name, price: formatPrice(p.priceEur, locale) }) })),
    };
    packagesCache.set(locale, out);
  }
  return out;
}

export type Photo = Omit<PhotoFile, 'key'> & { key: PhotoKey; alt: string };

/** Alt texts of the photo library for a locale. */
export function getPhotoAlts(locale: Locale): PhotosFile['alt'] {
  return need('photos', locale).alt;
}

/** Alt text of one photo in a locale (every photo has one: checked at build time). */
export function photoAlt(key: PhotoKey, locale: Locale): string {
  return getPhotoAlts(locale)[key];
}

/** A library photo with its alt text in a locale (src goes to <Picture>). */
export function getPhoto(key: PhotoKey, locale: Locale): Photo {
  const f: PhotoFile = PHOTO_FILES[key];
  return { ...f, key, alt: photoAlt(key, locale) };
}

export const isPhotoKey = (v: string): v is PhotoKey => (PHOTO_KEYS as readonly string[]).includes(v);

/** Share image of a page: its seo.ogImage (photo key or "/path") or the site default image. */
export type OgImage =
  | { kind: 'default'; alt: string }
  | { kind: 'path'; src: string; alt: string }
  | { kind: 'photo'; photo: Photo; alt: string };

export function resolveOgImage(seo: SeoCopy, locale: Locale): OgImage {
  const fallbackAlt = getSite(locale).seo.ogImageAlt;
  if (!seo.ogImage) return { kind: 'default', alt: seo.ogImageAlt ?? fallbackAlt };
  if (isPhotoKey(seo.ogImage)) {
    const photo = getPhoto(seo.ogImage, locale);
    return { kind: 'photo', photo, alt: seo.ogImageAlt ?? photo.alt };
  }
  return { kind: 'path', src: seo.ogImage, alt: seo.ogImageAlt ?? fallbackAlt };
}

/**
 * Reviews written in this locale's language (verbatim; never translated). With
 * { fallback: true }, a locale that has none gets every review, each in its own language
 * (render them with lang/dir from review.lang).
 */
export function getReviews(locale: Locale, opts: { fallback?: boolean } = {}): Review[] {
  const all = load().reviews.map((r) => ({ ...r, author: r.author ?? '' }));
  const mine = all.filter((r) => r.lang === locale);
  return mine.length || !opts.fallback ? mine : all;
}

/** Published posts of a language (drafts excluded), newest first. */
export function getBlogPosts(locale: Locale): BlogPostCopy[] {
  return load().posts.get(locale) ?? [];
}

/** One published post by its address, or undefined. */
export function getBlogPost(locale: Locale, slug: string): BlogPostCopy | undefined {
  return getBlogPosts(locale).find((p) => p.slug === slug);
}

/** Languages in which a post (by its address) is published, in ALL_LOCALES order. */
export function blogPostLocales(slug: string): Locale[] {
  return ALL_LOCALES.filter((l) => Boolean(getBlogPost(l, slug)));
}
