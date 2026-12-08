export type Locale = 'he' | 'ru' | 'en';

export interface LocaleInfo {
  code: Locale;
  /** <html lang> */
  htmlLang: string;
  /** hreflang attribute value */
  hreflang: string;
  dir: 'rtl' | 'ltr';
  /** URL prefix without trailing slash; '' for the root (default) locale */
  prefix: '' | `/${string}`;
  ogLocale: string;
  /** Self-name for the language switcher */
  nativeName: string;
  /** BCP-47 for Intl formatting */
  intl: string;
}

export const LOCALES: Record<Locale, LocaleInfo> = {
  he: { code: 'he', htmlLang: 'he', hreflang: 'he', dir: 'rtl', prefix: '', ogLocale: 'he_IL', nativeName: 'עברית', intl: 'he-IL' },
  ru: { code: 'ru', htmlLang: 'ru', hreflang: 'ru', dir: 'ltr', prefix: '/ru', ogLocale: 'ru_RU', nativeName: 'Русский', intl: 'ru-RU' },
  en: { code: 'en', htmlLang: 'en', hreflang: 'en', dir: 'ltr', prefix: '/en', ogLocale: 'en_US', nativeName: 'English', intl: 'en-US' },
};

export const ALL_LOCALES = Object.keys(LOCALES) as Locale[];
