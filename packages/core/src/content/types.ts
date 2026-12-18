import type { Locale } from '../i18n/locales.ts';

/** Localized value. Hebrew is mandatory (primary); ru/en are filled later. */
export type L10n<T> = { he: T } & Partial<Record<Exclude<Locale, 'he'>, T>>;

export function t<T>(value: L10n<T>, locale: Locale): T {
  const v = value[locale];
  if (v === undefined) {
    throw new Error(`Missing ${locale} translation`);
  }
  return v as T;
}

/** What a package item is about (used to group items in comparisons). Same in every locale. */
export const PACKAGE_ITEM_KEYS = [
  'apostille', 'registration', 'translation', 'ceremony', 'photo', 'video', 'flowers', 'transfer', 'venue',
  'music', 'coordinator', 'documents', 'witnesses', 'decor', 'cake', 'champagne', 'makeup', 'other',
] as const;
export type PackageItemKey = (typeof PACKAGE_ITEM_KEYS)[number];

export interface PackageItem {
  /** visible text */
  text: string;
  /** marks inclusions worth emphasising in comparisons (e.g. apostille) */
  key?: PackageItemKey;
}

/** Legacy (variant A) package shape with per-locale values; new code uses getPackages(locale). */
export interface PackageDef {
  id: string;
  priceEur: number;
  /** short name shown in comparison */
  name: L10n<string>;
  /** one-line positioning */
  tagline: L10n<string>;
  /** where the ceremony happens */
  venue: L10n<string>;
  items: L10n<PackageItem[]>;
  /** apostille included in price */
  apostille: boolean;
  /** recommended / most chosen package (only if the client confirms) */
  featured?: boolean;
  /** prefilled WhatsApp message for this package */
  whatsapp: L10n<string>;
}

export interface Review {
  id: string;
  /** author exactly as shown on the source (never invented); empty when the source shows none */
  author: string;
  /** verbatim text, original language */
  text: string;
  lang: Locale | 'other';
  /** ISO date if the source has one */
  date?: string;
  /** 1..5 only if the source shows a rating */
  rating?: number;
  /** where the review comes from, e.g. 'Google', 'Facebook', 'WhatsApp' */
  source?: string;
  sourceUrl?: string;
  /** optional photo key from the photo library */
  photo?: string;
}

export interface FaqItem {
  id: string;
  q: string;
  /** plain-text answer (also used in FAQPage JSON-LD) */
  a: string;
}
