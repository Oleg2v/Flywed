/** data/<locale>/site.json: strings shared by every page (header, footer, final CTA, a11y, 404). */
import { z } from 'astro/zod';
import { text, opt, optList, list, pageLink, template } from './common.ts';

export const siteSchema = z.strictObject({
  seo: z.strictObject({
    /** alt text of the default share image (/og.jpg), used when a page sets no ogImage */
    ogImageAlt: text(),
  }),
  a11y: z.strictObject({
    skip: text(),
    navLabel: text(),
    menuOpen: text(),
    menuClose: text(),
    /** appended (visually hidden) to links that open in a new tab */
    newTab: text(),
    whatsappLabel: text(),
    /** accessible name of the logo link */
    home: text(),
  }),
  /** main menu: pages of the site; an unpublished page shows its homepage `fallback` section or is hidden */
  nav: list(pageLink()),
  contact: z.strictObject({
    /** default prefilled WhatsApp message (header, hero, FAQ, final CTA) */
    whatsappMessage: text(),
    /** button to the Russian-speaking WhatsApp line and its prefilled message (not shown on Russian pages,
        where the main button already opens the Russian line) */
    russianButton: text(),
    russianMessage: text(),
  }),
  /** final call-to-action band at the bottom of pages */
  cta: z.strictObject({
    h2: text(),
    /** large display lines (decorative, hidden from screen readers; the last one is highlighted) */
    lines: list(text()),
    text: text(),
    button: text(),
    instagram: text(),
  }),
  footer: z.strictObject({
    tagline: text(),
    navTitle: text(),
    /** extra footer links after the main navigation (e.g. page "home" + "#faq") */
    links: optList(pageLink()),
    contactTitle: text(),
    whatsappHe: text(),
    whatsappRu: text(),
    instagram: text(),
    disclaimer: text(),
    copyright: text(),
    /** decorative airmail route label */
    route: opt(text()),
    /** studio credit label before the Kikkey wordmark */
    credit: text(),
  }),
  languages: z.strictObject({
    /** accessible name of the language switcher */
    label: text(),
    /** language names as shown in this locale's switcher */
    names: z.strictObject({ he: text(), ru: text(), en: text() }),
  }),
  /** labels of the inner-page template (breadcrumbs, table of contents, dates, sources) */
  pageUi: z.strictObject({
    /** first breadcrumb, links to the homepage */
    home: text(),
    /** accessible name of the breadcrumb trail */
    breadcrumbs: text(),
    /** before the date of the last update */
    updated: text(),
    /** reading time; {min} is the number of minutes */
    readingTime: template(['min'], ['min']),
    /** title of the table of contents */
    toc: text(),
    /** title of the short answer box under the hero */
    summary: text(),
    /** before the date a source was checked */
    checked: text(),
    /** link label on related-page cards */
    more: text(),
    /** label of the per-package button on cards that point at a package */
    seePackage: text(),
  }),
  /** technical 404 page (noindex) */
  notFound: z.strictObject({
    title: text(),
    /** decorative code line */
    code: opt(text()),
    h1: text(),
    text: text(),
    home: text(),
    whatsapp: text(),
  }),
});

export type SiteCopy = z.output<typeof siteSchema>;
