/**
 * Helpers of the inner-page template: numbered sections, table of contents, reading time, dates.
 */
import { getPackages, type Block, type InnerPageCopy } from '@flywed/core/content';
import { LOCALES, type Locale } from '@flywed/core/i18n';

/** Blocks with an id and a title are numbered sections (§01 ...) listed in the table of contents. */
export type HeadBlock = Extract<Block, { id: string; title: string }>;
export const hasHead = (b: Block): b is HeadBlock => 'id' in b && 'title' in b;

export interface TocItem { id: string; n: string; title: string }

/** "§01"-style number of each headed section, in page order. */
export function sectionNumbers(sections: readonly Block[]): Map<string, string> {
  const out = new Map<string, string>();
  sections.filter(hasHead).forEach((b, i) => out.set(b.id, String(i + 1).padStart(2, '0')));
  return out;
}

/** Table of contents: the numbered sections, then the FAQ. */
export function tocItems(c: InnerPageCopy): TocItem[] {
  const nums = sectionNumbers(c.sections);
  const items: TocItem[] = c.sections.filter(hasHead).map((b) => ({ id: b.id, n: nums.get(b.id)!, title: b.title }));
  if (c.faq) items.push({ id: 'faq', n: String(items.length + 1).padStart(2, '0'), title: c.faq.title });
  return items;
}

function strings(v: unknown, out: string[]): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => strings(x, out));
  return out;
}

/** Minutes to read the page's visible copy (about 180 words a minute), at least 1. */
export function readingMinutes(c: InnerPageCopy, locale: Locale): number {
  const parts = strings([c.hero.lead, c.summary, c.facts, c.sections, c.faq], []);
  if (c.sections.some((b) => b.type === 'packages')) {
    getPackages(locale).packages.forEach((p) => parts.push(p.tagline, ...p.items.map((i) => i.text)));
  }
  const words = parts.join(' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return Math.max(1, Math.round(words / 180));
}

/** Day-month-year in every language: "18 בדצמבר 2026" / "18 декабря 2026" / "18 December 2026".
 *  English uses the international (en-GB) order, not the US "December 18, 2026": the readers are
 *  in Israel and Europe, and 12/18 vs 18/12 never has to be guessed. Russian drops Intl's trailing
 *  "г." (the short form used in running text), so the hero's date line fits a 360px phone. */
const DATE_LOCALE: Partial<Record<Locale, string>> = { en: 'en-GB' };
export function formatDate(iso: string, locale: Locale): string {
  const parts = new Intl.DateTimeFormat(DATE_LOCALE[locale] ?? LOCALES[locale].intl, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).formatToParts(new Date(`${iso}T00:00:00Z`));
  const year = parts.findIndex((p) => p.type === 'year');
  return parts.slice(0, year + 1).map((p) => p.value).join('');
}
