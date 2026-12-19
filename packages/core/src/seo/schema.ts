/**
 * JSON-LD builders. Everything is emitted as a single @graph with stable @ids
 * so Organization / WebSite / WebPage / Service / Offers / FAQPage reference
 * each other. Only facts that are visible on the page may be passed in.
 */
import { BRAND, SITE_URL } from '../config/site.ts';
import { INSTAGRAM, WHATSAPP_NUMBERS, WHATSAPP_LANGUAGES, formatPhone } from '../config/contacts.ts';
import { LOCALES, type Locale } from '../i18n/locales.ts';
import type { FaqItem, Review } from '../content/types.ts';

type Json = Record<string, unknown>;

export const ids = {
  organization: `${SITE_URL}/#organization`,
  website: `${SITE_URL}/#website`,
  logo: `${SITE_URL}/#logo`,
  service: (locale: Locale) => `${SITE_URL}${LOCALES[locale].prefix}/#service`,
  serviceChuppah: (locale: Locale) => `${SITE_URL}${LOCALES[locale].prefix}/#service-chuppah`,
  /** list of posts on the blog page */
  itemList: (url: string) => `${url}#posts`,
  /** Service described by an inner page (its own node, not the homepage's #service) */
  pageService: (url: string) => `${url}#service`,
  webpage: (url: string) => `${url}#webpage`,
  breadcrumb: (url: string) => `${url}#breadcrumb`,
  article: (url: string) => `${url}#article`,
  faq: (url: string) => `${url}#faq`,
  offer: (url: string, id: string) => `${url}#offer-${id}`,
};

export interface OrganizationInput {
  locale: Locale;
  description: string;
  logoUrl: string;
  /** absolute image URLs that represent the business */
  images?: string[];
  foundingDate?: string;
  areaServed?: string[];
  knowsAbout?: string[];
  slogan?: string;
}

export function organizationNode(input: OrganizationInput): Json {
  const contactPoint = (Object.keys(WHATSAPP_NUMBERS) as Locale[])
    .filter((l, i, arr) => arr.findIndex((x) => WHATSAPP_NUMBERS[x] === WHATSAPP_NUMBERS[l]) === i)
    .map((l) => ({
      '@type': 'ContactPoint',
      contactType: 'customer service',
      telephone: formatPhone(WHATSAPP_NUMBERS[l]).replace(/[\s-]/g, ''),
      url: `https://wa.me/${WHATSAPP_NUMBERS[l]}`,
      availableLanguage: WHATSAPP_LANGUAGES[l],
      areaServed: input.areaServed ?? ['IL', 'CY'],
    }));
  return {
    // Plain Organization for now: TravelAgency is a LocalBusiness subtype, and Google requires a postal
    // address for those. Restore TravelAgency once A6 gives a real address, adding `address` (PostalAddress)
    // and `priceRange: '€500–€2,000'` (strategy §8.1).
    '@type': 'Organization',
    '@id': ids.organization,
    name: BRAND.name,
    url: `${SITE_URL}/`,
    description: input.description,
    logo: { '@type': 'ImageObject', '@id': ids.logo, url: input.logoUrl, contentUrl: input.logoUrl },
    image: input.images && input.images.length ? input.images : input.logoUrl,
    sameAs: [INSTAGRAM.url],
    contactPoint,
    areaServed: (input.areaServed ?? ['IL', 'CY']).map((c) => ({ '@type': 'Country', name: ({ IL: 'Israel', CY: 'Cyprus' } as Record<string, string>)[c] ?? c, identifier: c })),
    ...(input.foundingDate ? { foundingDate: input.foundingDate } : {}),
    ...(input.knowsAbout ? { knowsAbout: input.knowsAbout } : {}),
    ...(input.slogan ? { slogan: input.slogan } : {}),
  };
}

/** Short Organization node for inner pages: the full one lives on the homepage (same @id). */
export function orgRefNode(): Json {
  return { '@type': 'Organization', '@id': ids.organization, name: BRAND.name, url: `${SITE_URL}/` };
}

/** Short WebSite node for inner pages (same @id as the homepage's full node). */
export function websiteRefNode(): Json {
  return { '@type': 'WebSite', '@id': ids.website, url: `${SITE_URL}/`, name: BRAND.name, publisher: { '@id': ids.organization } };
}

export function websiteNode(locales: Locale[], name = BRAND.name): Json {
  return {
    '@type': 'WebSite',
    '@id': ids.website,
    url: `${SITE_URL}/`,
    name,
    inLanguage: locales.map((l) => LOCALES[l].htmlLang),
    publisher: { '@id': ids.organization },
  };
}

export interface WebPageInput {
  url: string;
  locale: Locale;
  title: string;
  description: string;
  primaryImage?: { url: string; width: number; height: number; caption?: string };
  dateModified?: string;
  aboutIds?: string[];
  /** @id of the page's BreadcrumbList (inner pages) */
  breadcrumbId?: string;
  /** @id of the page's main entity (Service, Article ...) */
  mainEntityId?: string;
}

export function webPageNode(p: WebPageInput): Json {
  return {
    '@type': 'WebPage',
    '@id': ids.webpage(p.url),
    url: p.url,
    name: p.title,
    description: p.description,
    inLanguage: LOCALES[p.locale].htmlLang,
    isPartOf: { '@id': ids.website },
    ...((p.aboutIds ?? [ids.organization]).length ? { about: (p.aboutIds ?? [ids.organization]).map((id) => ({ '@id': id })) } : {}),
    ...(p.primaryImage
      ? {
          primaryImageOfPage: {
            '@type': 'ImageObject',
            url: p.primaryImage.url,
            width: p.primaryImage.width,
            height: p.primaryImage.height,
            ...(p.primaryImage.caption ? { caption: p.primaryImage.caption } : {}),
          },
        }
      : {}),
    ...(p.breadcrumbId ? { breadcrumb: { '@id': p.breadcrumbId } } : {}),
    ...(p.mainEntityId ? { mainEntity: { '@id': p.mainEntityId } } : {}),
    ...(p.dateModified ? { dateModified: p.dateModified } : {}),
  };
}

export interface ArticleInput {
  url: string;
  locale: Locale;
  headline: string;
  description: string;
  dateModified: string;
  datePublished?: string;
  image?: string;
  /** official sources the page relies on */
  citation?: { name: string; url: string }[];
  /** schema.org type: Article (reference pages) or BlogPosting (blog posts) */
  type?: 'Article' | 'BlogPosting';
}

/** Reference guide (inner "article" pages): written and published by the organization. */
export function articleNode(a: ArticleInput): Json {
  return {
    '@type': a.type ?? 'Article',
    '@id': ids.article(a.url),
    headline: a.headline,
    description: a.description,
    inLanguage: LOCALES[a.locale].htmlLang,
    mainEntityOfPage: { '@id': ids.webpage(a.url) },
    isPartOf: { '@id': ids.webpage(a.url) },
    author: { '@id': ids.organization },
    publisher: { '@id': ids.organization },
    dateModified: a.dateModified,
    ...(a.datePublished ? { datePublished: a.datePublished } : {}),
    ...(a.image ? { image: a.image } : {}),
    ...(a.citation && a.citation.length
      ? { citation: a.citation.map((c) => ({ '@type': 'CreativeWork', name: c.name, url: c.url })) }
      : {}),
  };
}

export interface ServiceInput {
  /** @id of the node (default: the homepage Service of this locale, ids.service) */
  id?: string;
  url: string;
  locale: Locale;
  name: string;
  serviceType: string;
  description: string;
  packages: { pkg: { id: string; priceEur: number }; name: string; description: string }[];
  /** ISO date until which the listed prices are valid (shown on page) */
  priceValidUntil?: string;
  /** URL of one offer (default: the homepage packages section) */
  offerUrl?: (packageId: string) => string;
  /** page that describes the service */
  pageUrl?: string;
  aggregateRating?: { ratingValue: number; reviewCount: number; bestRating?: number };
  reviews?: Review[];
}

export function serviceNode(s: ServiceInput): Json {
  const prices = s.packages.map((p) => p.pkg.priceEur);
  return {
    '@type': 'Service',
    '@id': s.id ?? ids.service(s.locale),
    name: s.name,
    serviceType: s.serviceType,
    description: s.description,
    ...(s.pageUrl ? { url: s.pageUrl } : {}),
    provider: { '@id': ids.organization },
    areaServed: [
      { '@type': 'Country', name: 'Israel' },
      { '@type': 'Country', name: 'Cyprus' },
    ],
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'EUR',
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: s.packages.length,
      offers: s.packages.map(({ pkg, name, description }) => ({
        '@type': 'Offer',
        '@id': ids.offer(s.url, pkg.id),
        name,
        description,
        price: pkg.priceEur,
        priceCurrency: 'EUR',
        url: s.offerUrl ? s.offerUrl(pkg.id) : `${s.url}#packages`,
        availability: 'https://schema.org/InStock',
        ...(s.priceValidUntil ? { priceValidUntil: s.priceValidUntil } : {}),
        seller: { '@id': ids.organization },
      })),
    },
    ...(s.aggregateRating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: s.aggregateRating.ratingValue,
            reviewCount: s.aggregateRating.reviewCount,
            bestRating: s.aggregateRating.bestRating ?? 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(s.reviews && s.reviews.length
      ? {
          review: s.reviews.map((r) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: r.author },
            reviewBody: r.text,
            inLanguage: r.lang === 'other' ? undefined : LOCALES[r.lang as Locale]?.htmlLang,
            ...(r.date ? { datePublished: r.date } : {}),
            ...(typeof r.rating === 'number'
              ? { reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5, worstRating: 1 } }
              : {}),
          })),
        }
      : {}),
  };
}

export interface SimpleServiceInput {
  id: string;
  url: string;
  name: string;
  serviceType: string;
  description: string;
}

/** A service shown on the page without a published price (no Offer). */
export function simpleServiceNode(s: SimpleServiceInput): Json {
  return {
    '@type': 'Service',
    '@id': s.id,
    name: s.name,
    serviceType: s.serviceType,
    description: s.description,
    url: s.url,
    provider: { '@id': ids.organization },
    areaServed: [
      { '@type': 'Country', name: 'Israel' },
      { '@type': 'Country', name: 'Cyprus' },
    ],
  };
}

export function faqNode(url: string, items: FaqItem[], locale: Locale): Json {
  return {
    '@type': 'FAQPage',
    '@id': ids.faq(url),
    inLanguage: LOCALES[locale].htmlLang,
    isPartOf: { '@id': ids.webpage(url) },
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

export function breadcrumbNode(url: string, trail: { name: string; url: string }[]): Json {
  return {
    '@type': 'BreadcrumbList',
    '@id': ids.breadcrumb(url),
    itemListElement: trail.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
  };
}

export function graph(nodes: Json[]): Json {
  return { '@context': 'https://schema.org', '@graph': nodes };
}

/** Safe serialisation for <script type="application/ld+json"> */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data, (_k, v) => (v === undefined ? undefined : v))
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}
