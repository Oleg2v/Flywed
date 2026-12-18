/**
 * Building blocks for the content schemas (zod 4 via astro/zod).
 *
 * Rules every content file follows (the CMS writes files this way):
 * - Visible text is a non-empty string. Whitespace-only counts as empty.
 * - Optional fields: missing, null and "" all mean "not set" (Sveltia drops empty optional fields).
 * - Objects are strict: an unknown key fails the build (catches typos like "noIndex").
 *   Keys starting with "_" are notes for people and are ignored everywhere.
 * - Error messages are plain words: they are shown to whoever broke the build.
 */
import { z } from 'astro/zod';
import { PHOTO_KEYS } from '../photos.ts';
import { ROUTE_KEYS } from '../../i18n/route-keys.ts';

const shown = (v: unknown) => {
  const s = JSON.stringify(v);
  return s === undefined ? String(v) : s.length > 60 ? `${s.slice(0, 57)}...` : s;
};
const isMissing = (v: unknown) => v === undefined || v === null;
const kind = (what: string) => (i: { input: unknown }) =>
  isMissing(i.input) ? `required ${what} is missing` : `expected ${what}, got ${shown(i.input)}`;

/** Visible text (required). Never trimmed or otherwise changed: what the file says is what the page shows. */
export const text = () =>
  z.string({ error: kind('text') }).refine((v) => v.trim().length > 0, { error: 'must not be empty' });

/** Optional value: missing, null and "" all become undefined. */
export const opt = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === null || v === '' ? undefined : v), schema.optional());

/** Boolean that defaults to false when missing or null. */
export const flag = () =>
  z.preprocess((v) => (v === null || v === '' ? undefined : v), z.boolean({ error: kind('true or false') }).optional()).transform((v) => v ?? false);

export const bool = () => z.boolean({ error: kind('true or false') });

export const int = () =>
  z.number({ error: kind('a number') }).int({ error: 'must be a whole number' });

/** List of items (required, at least `min` items). */
export const list = <T extends z.ZodType>(item: T, min = 1) =>
  z.array(item, { error: kind('a list') }).min(min, { error: min === 1 ? 'must have at least one item' : `must have at least ${min} items` });

/** Optional list: missing or null becomes []. */
export const optList = <T extends z.ZodType>(item: T) =>
  z.preprocess((v) => (v === null || v === undefined ? [] : v), z.array(item, { error: kind('a list') }));

/** Exactly `n` items. */
export const listOf = <T extends z.ZodType>(item: T, n: number) =>
  z.array(item, { error: kind('a list') }).length(n, { error: `must have exactly ${n} items` });

/** lowercase-latin-with-dashes id (anchors, package ids). Same in every locale. */
export const slug = () =>
  z.string({ error: kind('an id') }).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { error: 'must be lowercase latin letters, digits and dashes, e.g. "town-hall"' });

/** A key of the photo library (packages/core/src/content/photos.ts). */
export const photoKey = () =>
  z.enum(PHOTO_KEYS, { error: (i) => `unknown photo ${shown(i.input)}: use a key from packages/core/src/content/photos.ts` });

/** Link target: "#section", "/path/", "https://...", "mailto:" or "tel:". Never a bare "#" or an empty link. */
export const href = () =>
  text().refine((v) => /^(#[A-Za-z][\w-]*|\/\S*|https:\/\/\S+|mailto:\S+|tel:\S+)$/.test(v), {
    error: 'must be "#section", "/path/" or a full https:// address (a bare "#" is not a link)',
  });

export const link = () => z.strictObject({ label: text(), href: href() });

/** In-page anchor: "#section-id". */
export const anchor = () =>
  text().refine((v) => /^#[A-Za-z][\w-]*$/.test(v), { error: 'must be an anchor like "#faq" (a "#" and the section id)' });

/** Full https:// address (official sources, external links). */
export const httpsUrl = () =>
  text().refine((v) => /^https:\/\/\S+$/.test(v), { error: 'must be a full https:// address' });

/** Calendar date YYYY-MM-DD (e.g. when a page was last updated or a source was checked). */
export const isoDate = () =>
  z
    .string({ error: kind('a date like 2026-12-31') })
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'must be a date like 2026-12-31' })
    .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v), { error: 'is not a real date' });

/** A page of the site by its route key (packages, guide, ...); see i18n/route-keys.ts. */
export const routeKey = () =>
  z.enum(ROUTE_KEYS, { error: (i) => `unknown page ${shown(i.input)}: use one of ${ROUTE_KEYS.join(', ')}` });

/**
 * Link to a page of the site, resolved per language at build time:
 * - page published in this language: links to it (plus `hash`, e.g. page "home" + "#faq");
 * - not published yet: links to the homepage section in `fallback` (e.g. "#how"), or is hidden.
 */
export const pageLink = () =>
  z.strictObject({ label: text(), page: routeKey(), hash: opt(anchor()), fallback: opt(anchor()) });

/**
 * Text with {placeholders}. `allowed` lists the placeholders the code fills in;
 * `required` must appear. Unknown placeholders fail (a typo would show up on the page).
 */
export const template = (allowed: readonly string[], required: readonly string[] = []) =>
  text().superRefine((v, ctx) => {
    for (const m of v.matchAll(/\{([^{}]*)\}/g)) {
      if (!allowed.includes(m[1])) ctx.addIssue({ code: 'custom', message: `unknown placeholder {${m[1]}}: use ${allowed.map((a) => `{${a}}`).join(', ')}` });
    }
    for (const r of required) {
      if (!v.includes(`{${r}}`)) ctx.addIssue({ code: 'custom', message: `must contain {${r}}` });
    }
  });

/** Fill {placeholders} in a template string. */
export function fill(tpl: string, values: Record<string, string | number>): string {
  return tpl.replace(/\{([^{}]+)\}/g, (all, k: string) => (k in values ? String(values[k]) : all));
}

/** Adds an issue for every duplicate `key` value in a list. */
export function uniqueBy<T>(items: T[], key: (item: T) => string, ctx: z.RefinementCtx, what: string, at: PropertyKey[] = []) {
  const seen = new Map<string, number>();
  items.forEach((item, i) => {
    const k = key(item);
    if (seen.has(k)) ctx.addIssue({ code: 'custom', path: [...at, i], message: `duplicate ${what} "${k}" (already used at [${seen.get(k)}])` });
    else seen.set(k, i);
  });
}

/**
 * SEO block of every page file. title/description go to <title>, meta description, Open Graph and
 * JSON-LD; focusKeyword/keywords drive the SEO panel checks (they are not emitted as meta keywords,
 * which search engines ignore). ogImage: a photo key or a root path ("/og.jpg"); default: the site image.
 */
export const seoSchema = z.strictObject({
  title: text(),
  description: text(),
  focusKeyword: text(),
  keywords: optList(text()),
  ogImage: opt(
    text().refine((v) => v.startsWith('/') || (PHOTO_KEYS as readonly string[]).includes(v), {
      error: 'must be a photo key from photos.ts or a path that starts with "/"',
    }),
  ),
  ogImageAlt: opt(text()),
  noindex: flag(),
});
export type SeoCopy = z.output<typeof seoSchema>;

/**
 * Base for every page file: extend it with the page's own sections.
 * updated: date of the last substantive change (sitemap lastmod, JSON-LD dateModified, "updated" line).
 */
export const pageBase = { seo: seoSchema, updated: opt(isoDate()) };

/** Section header used across pages: small kicker label, H2 and intro paragraph. */
export const sectionHead = { kicker: text(), h2: text(), intro: text() };

export const titleText = () => z.strictObject({ title: text(), text: text() });
export const valueLabel = () => z.strictObject({ value: text(), label: text() });
