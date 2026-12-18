/**
 * FROZEN adapter for apps/variant-a (the rejected design): the pre-CMS content shapes
 * (getHome() with meta/a11y/nav/footer, PACKAGES with { he } values, PHOTOS with alt.he ...),
 * rebuilt from the JSON content so variant A keeps building and shows the same copy.
 * Do not use in new code: use @flywed/core/content (getSite, getHome, getPackages, getPhoto).
 */
import type { Locale } from '../i18n/locales.ts';
import {
  getSite, getHome as getHomePage, getPackages, getPhoto, HOME_SECTIONS, PHOTO_FILES, PHOTO_KEYS,
  type PhotoKey, type PackageDef, type FaqItem, type PhotoFile,
} from './index.ts';

export { getReviews, formatPrice, t, type L10n, type PackageDef, type PackageItem, type Review, type FaqItem, type PhotoKey } from './index.ts';

/** Strings only variant A shows (not in the CMS: no live page uses them). */
const A_ONLY_HE = {
  currency: '€',
  compareTitle: 'השוואה בין החבילות',
  featured: 'מהמבוקשות',
  whatsIncluded: 'מה כלול',
  routeHint: 'עברו בין החבילות על המסלול וראו מה משתנה',
  showAll: 'כל הפרטים',
  quoteLabel: 'ציטוט',
};

/** Variant A's one-page menu (homepage anchors). site.json's nav now links to pages, which A does not build. */
const A_NAV_HE = [
  { label: 'למה קפריסין', href: `#${HOME_SECTIONS.why}` },
  { label: 'איך זה עובד', href: `#${HOME_SECTIONS.how}` },
  { label: 'חבילות ומחירים', href: `#${HOME_SECTIONS.packages}` },
  { label: 'גלריה', href: `#${HOME_SECTIONS.gallery}` },
  { label: 'המלצות', href: `#${HOME_SECTIONS.reviews}` },
  { label: 'שאלות נפוצות', href: `#${HOME_SECTIONS.faq}` },
];

export function getHome(locale: Locale) {
  const s = getSite(locale);
  const h = getHomePage(locale);
  const p = getPackages(locale);
  const A = A_ONLY_HE;
  return {
    meta: { title: h.seo.title, description: h.seo.description, ogAlt: h.seo.ogImageAlt ?? s.seo.ogImageAlt },
    summary: h.summary,
    a11y: s.a11y,
    nav: A_NAV_HE,
    hero: {
      eyebrow: h.hero.eyebrow,
      h1: h.hero.h1,
      lead: h.hero.lead,
      ctaPrimary: h.hero.ctaPrimary,
      ctaSecondary: h.hero.ctaSecondary,
      whatsappMessage: s.contact.whatsappMessage,
    },
    facts: h.facts,
    stats: h.stats,
    why: { id: HOME_SECTIONS.why, h2: h.why.h2, intro: h.why.intro, points: h.why.points },
    how: { id: HOME_SECTIONS.how, h2: h.how.h2, intro: h.how.intro, steps: h.how.steps, after: { title: h.how.after.title, text: h.how.after.text } },
    packages: {
      id: HOME_SECTIONS.packages,
      h2: h.packages.h2,
      intro: h.packages.intro,
      note: p.note,
      updated: p.updated,
      labels: {
        currency: A.currency,
        perCouple: p.labels.perCouple,
        ask: p.labels.ask,
        included: p.labels.included,
        notIncluded: p.labels.notIncluded,
        compareTitle: A.compareTitle,
        compareCaption: p.labels.compareCaption,
        featured: A.featured,
        whatsIncluded: A.whatsIncluded,
        routeHint: A.routeHint,
        showAll: A.showAll,
      },
    },
    chuppah: {
      id: HOME_SECTIONS.chuppah,
      kicker: h.chuppah.kicker,
      h2: h.chuppah.h2,
      lead: h.chuppah.lead,
      points: h.chuppah.points,
      note: h.chuppah.note,
      button: h.chuppah.button,
      whatsappMessage: h.chuppah.whatsappMessage,
      photo: h.chuppah.photo,
    },
    gallery: { id: HOME_SECTIONS.gallery, h2: h.gallery.h2, intro: h.gallery.intro },
    reviews: { id: HOME_SECTIONS.reviews, h2: h.reviews.h2, intro: h.reviews.intro, quoteLabel: A.quoteLabel },
    faq: { id: HOME_SECTIONS.faq, h2: h.faq.h2, items: h.faq.items as FaqItem[] },
    cta: {
      id: HOME_SECTIONS.contact,
      h2: s.cta.h2,
      text: s.cta.text,
      button: s.cta.button,
      russian: s.contact.russianButton,
      russianMessage: s.contact.russianMessage,
      instagram: s.cta.instagram,
    },
    footer: {
      tagline: s.footer.tagline,
      navTitle: s.footer.navTitle,
      contactTitle: s.footer.contactTitle,
      whatsappHe: s.footer.whatsappHe,
      whatsappRu: s.footer.whatsappRu,
      instagram: s.footer.instagram,
      disclaimer: s.footer.disclaimer,
      copyright: s.footer.copyright,
      languages: s.languages.label,
    },
  };
}
export type HomeCopy = ReturnType<typeof getHome>;

export const HOME_HE = getHome('he');

const he = getPackages('he');

export const PACKAGES: PackageDef[] = he.packages.map((p) => ({
  id: p.id,
  priceEur: p.priceEur,
  name: { he: p.name },
  tagline: { he: p.tagline },
  venue: { he: p.venue },
  items: { he: p.items },
  apostille: p.apostille,
  ...(p.featured ? { featured: true } : {}),
  whatsapp: { he: p.whatsapp },
}));

/** value per package id: true | false | { he: detail } */
export interface CompareRow {
  id: string;
  label: { he: string };
  values: Record<string, boolean | { he: string }>;
}

export const COMPARE_ROWS: CompareRow[] = he.compare.map((r) => ({
  id: r.id,
  label: { he: r.label },
  values: Object.fromEntries(Object.entries(r.values).map(([id, c]) => [id, c.detail ? { he: c.detail } : c.included])),
}));

export const EXTRA_SERVICES = { title: { he: he.extras.title }, items: { he: he.extras.items } };

export interface Photo extends Omit<PhotoFile, 'key'> {
  key: PhotoKey;
  alt: { he: string };
}

export const PHOTOS = Object.fromEntries(
  PHOTO_KEYS.map((k) => {
    const ph = getPhoto(k, 'he');
    return [k, { ...PHOTO_FILES[k], key: k, alt: { he: ph.alt } }];
  }),
) as Record<PhotoKey, Photo>;
