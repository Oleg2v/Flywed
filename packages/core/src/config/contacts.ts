/**
 * CONTACTS — the ONE place to change WhatsApp numbers and Instagram.
 *
 * The numbers below are temporary (stage 1). Replace them here and every
 * button, link, JSON-LD block and llms.txt on both variants updates on the
 * next build. Numbers are stored in international format without "+" or
 * spaces, exactly as wa.me expects them.
 */
import type { Locale } from '../i18n/locales.ts';

export const WHATSAPP_NUMBERS = {
  /** Hebrew-speaking line (Israel) */
  he: '972507140187',
  /** Russian-speaking line (Cyprus) */
  ru: '35796622842',
  /** English pages use the Israeli line until a dedicated one exists */
  en: '972507140187',
} as const satisfies Record<Locale, string>;

export const INSTAGRAM = {
  handle: 'paradise_cyprus_wedding',
  url: 'https://www.instagram.com/paradise_cyprus_wedding/',
} as const;

/** Languages spoken on each WhatsApp line (used in JSON-LD contactPoint). */
export const WHATSAPP_LANGUAGES = {
  he: ['he', 'en'],
  ru: ['ru', 'en'],
  en: ['en', 'he'],
} as const satisfies Record<Locale, readonly string[]>;

/** "+972 50-714-0187" style label for humans. */
export function formatPhone(number: string): string {
  if (number.startsWith('972')) {
    const rest = number.slice(3);
    return `+972 ${rest.slice(0, 2)}-${rest.slice(2, 5)}-${rest.slice(5)}`;
  }
  if (number.startsWith('357')) {
    const rest = number.slice(3);
    return `+357 ${rest.slice(0, 2)} ${rest.slice(2, 5)} ${rest.slice(5)}`;
  }
  return `+${number}`;
}

/**
 * wa.me link with a prefilled message. Use this helper everywhere instead of
 * hand-writing wa.me URLs.
 */
export function whatsappUrl(locale: Locale, message?: string): string {
  const base = `https://wa.me/${WHATSAPP_NUMBERS[locale]}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
