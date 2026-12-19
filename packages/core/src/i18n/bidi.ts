/**
 * Number ranges in right-to-left text.
 *
 * An en dash between two numbers ("10–15", "500–2,000", "13.65–15", "8:00–14:30") is bidi-neutral,
 * so in Hebrew (RTL) the Unicode bidi algorithm lays the two numbers out right to left and the range
 * shows as "15–10". The site prints ranges low-to-high, left to right, in every language. Editors keep
 * typing a plain en dash; nothing changes in the content files. Two outputs:
 *
 * - HTML: the Nb component splits text with NUMBER_RANGE_SOURCE and wraps each range in
 *   <span dir="ltr"> (an LTR isolate), which also keeps it on one line.
 * - Plain text (<title>, meta description, Open Graph / Twitter, JSON-LD, llms.txt): ltrRanges() puts a
 *   LEFT-TO-RIGHT MARK (U+200E) on both sides of each range. The marks are invisible and keep the range
 *   left to right in an RTL line, and keep it in one piece in an LTR line that shows Hebrew. Left-to-right
 *   locales are returned unchanged.
 *
 * Only an en dash counts: hyphens are left alone (phone numbers "050-714-0187", dates "2026-12-18").
 */
import { LOCALES, type Locale } from './locales.ts';

/** One number: digits with inner separators ("2,000", "2 000" with a no-break space, "13.65", "8:00"). */
const NUMBER = String.raw`\d+(?:[.,:\u00a0]\d+)*`;

/**
 * A number range with an en dash, as a RegExp source (flag "u"). Not part of a longer number or word, and
 * not already marked with U+200E (so ltrRanges() can run twice without adding marks).
 */
export const NUMBER_RANGE_SOURCE = String.raw`(?<![\p{L}\p{N}.,:\u200e])${NUMBER}\u2013${NUMBER}(?![\p{N}\u200e])`;

const RANGE_G = new RegExp(NUMBER_RANGE_SOURCE, 'gu');
const RANGE_WHOLE = new RegExp(`^${NUMBER_RANGE_SOURCE}$`, 'u');

const LRM = '\u200e';

/** Is this string exactly one number range ("10–15")? */
export function isNumberRange(s: string): boolean {
  return RANGE_WHOLE.test(s);
}

/** Plain text of a right-to-left locale with every number range kept left to right (see above). */
export function ltrRanges(text: string, locale: Locale): string {
  if (LOCALES[locale].dir !== 'rtl' || !text) return text;
  return text.replace(RANGE_G, (m) => `${LRM}${m}${LRM}`);
}

/** ltrRanges() on every string inside a JSON value (JSON-LD graphs); other values are kept as they are. */
export function ltrRangesDeep<T>(value: T, locale: Locale): T {
  if (LOCALES[locale].dir !== 'rtl') return value;
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return ltrRanges(v, locale);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(value) as T;
}
