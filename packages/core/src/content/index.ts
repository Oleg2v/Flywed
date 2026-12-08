import type { Locale } from '../i18n/locales.ts';
import { HOME_HE, type HomeCopy } from './home.he.ts';
import { PACKAGES, COMPARE_ROWS, EXTRA_SERVICES } from './packages.ts';
import { REVIEWS_HE } from './reviews.ts';
import type { Review } from './types.ts';

export * from './types.ts';
export { PACKAGES, COMPARE_ROWS, EXTRA_SERVICES } from './packages.ts';
export { PHOTOS, type Photo, type PhotoKey } from './photos.ts';

const HOME: Partial<Record<Locale, HomeCopy>> = { he: HOME_HE };
const REVIEWS: Partial<Record<Locale, Review[]>> = { he: REVIEWS_HE };

export function getHome(locale: Locale): HomeCopy {
  const h = HOME[locale];
  if (!h) throw new Error(`Homepage copy for "${locale}" is not written yet`);
  return h;
}

export function getReviews(locale: Locale): Review[] {
  return REVIEWS[locale] ?? [];
}

/** "1,550" style number for a locale */
export function formatPrice(value: number, locale: Locale): string {
  const intl = locale === 'he' ? 'he-IL' : locale === 'ru' ? 'ru-RU' : 'en-US';
  return new Intl.NumberFormat(intl, { maximumFractionDigits: 0 }).format(value);
}

export { HOME_HE };
export type { HomeCopy };
