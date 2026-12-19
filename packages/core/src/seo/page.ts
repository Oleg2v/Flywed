/**
 * Structured data and llms.txt for inner pages (/packages/, /guide/ ...), built from the page's
 * content file. What a page describes depends on ROUTES[key].kind:
 *   offers  -> Service with AggregateOffer (one Offer per package, url = /packages/#<id>)
 *   article -> Article with the page's official sources as citation
 *   service -> Service without prices
 * Every inner page also gets WebPage, BreadcrumbList and, when it has a FAQ, FAQPage.
 * Service and Offer nodes of an inner page have their own @ids under the page URL
 * (<pageUrl>#service, <pageUrl>#offer-<id>), so they never clash with the homepage's
 * /#service, /#service-chuppah and /#offer-<id>; provider/seller is the Organization @id.
 */
import { LOCALES, type Locale } from '../i18n/locales.ts';
import { DEFAULT_LOCALE } from '../config/site.ts';
import {
  ROUTES, ROUTE_FILES, absoluteUrl, localePath, siteLocales, publishedRoutes, isIndexable, postPath, isPostIndexable, type RouteKey,
} from '../i18n/routes.ts';
import { ltrRanges } from '../i18n/bidi.ts';
import {
  getSite, getHome, getInnerPage, getPackages, getPageCopy, getBlogPosts, getBlogPost,
  type InnerPageKey, type InnerPageCopy, type BlockOf, type BlogIndexCopy, type BlogPostCopy,
} from '../content/index.ts';
import {
  orgRefNode, websiteRefNode, webPageNode, breadcrumbNode, serviceNode, simpleServiceNode, articleNode, faqNode, graph, ids,
} from './schema.ts';
import { homeLlmsTxt } from './home.ts';
import type { LlmsSection } from './endpoints.ts';

type Json = Record<string, unknown>;
export type InnerRouteKey = Exclude<RouteKey, 'home' | 'blog'>;

/** Content of an inner page by route key. */
export function innerPageCopy(key: InnerRouteKey, locale: Locale): InnerPageCopy {
  return getInnerPage(ROUTE_FILES[key] as InnerPageKey, locale);
}

const SERVICE_TYPES: Partial<Record<InnerRouteKey, string>> = {
  packages: 'Civil wedding and marriage registration in Cyprus',
  jewishWedding: 'Jewish religious wedding with a rabbi (chuppah and kiddushin) in Cyprus',
};

/** Official sources listed on the page (sources blocks), for Article.citation. */
export function pageSources(c: InnerPageCopy): { name: string; url: string }[] {
  return c.sections
    .filter((b): b is BlockOf<'sources'> => b.type === 'sources')
    .flatMap((b) => b.items.map((i) => ({ name: i.publisher ? `${i.publisher}: ${i.label}` : i.label, url: i.url })));
}

export interface InnerJsonLdOptions {
  ogImage: { url: string; width: number; height: number; caption?: string };
  /** extra nodes a page adds to the graph */
  extra?: Json[];
}

export function innerPageJsonLd(key: InnerRouteKey, locale: Locale, opts: InnerJsonLdOptions) {
  const c = innerPageCopy(key, locale);
  const site = getSite(locale);
  const url = absoluteUrl(localePath(key, locale));
  const homeUrl = absoluteUrl(localePath('home', locale));
  const kind = ROUTES[key].kind;
  const description = c.summary ?? c.hero.lead;

  let main: Json | undefined;
  if (kind === 'offers') {
    main = serviceNode({
      id: ids.pageService(url),
      url,
      locale,
      name: c.hero.h1,
      serviceType: SERVICE_TYPES[key] ?? SERVICE_TYPES.packages!,
      description,
      pageUrl: url,
      packages: getPackages(locale).packages.map((pkg) => ({
        pkg,
        name: pkg.name,
        description: `${pkg.tagline} ${pkg.items.map((i) => i.text).join('; ')}.`,
      })),
      offerUrl: (id) => `${url}#${id}`,
    });
  } else if (kind === 'service') {
    main = simpleServiceNode({
      id: ids.pageService(url),
      url,
      name: c.hero.h1,
      serviceType: SERVICE_TYPES[key] ?? c.hero.h1,
      description,
    });
  } else if (kind === 'article') {
    main = articleNode({
      url,
      locale,
      headline: c.hero.h1,
      description: c.seo.description,
      dateModified: c.updated,
      image: opts.ogImage.url,
      citation: pageSources(c),
    });
  }

  return graph([
    orgRefNode(),
    websiteRefNode(),
    webPageNode({
      url,
      locale,
      title: c.seo.title,
      description: c.seo.description,
      primaryImage: opts.ogImage,
      dateModified: c.updated,
      breadcrumbId: ids.breadcrumb(url),
      mainEntityId: main ? (main['@id'] as string) : undefined,
      aboutIds: main && kind !== 'article' ? [main['@id'] as string] : [],
    }),
    breadcrumbNode(url, [
      { name: site.pageUi.home, url: homeUrl },
      { name: c.hero.crumb, url },
    ]),
    ...(main ? [main] : []),
    ...(c.faq ? [faqNode(url, c.faq.items, locale)] : []),
    ...(opts.extra ?? []),
  ]);
}

/** Title and description of any page (home or inner) in a locale, for lists of pages. */
export function pageCard(key: RouteKey, locale: Locale): { title: string; text: string; seoTitle: string; description: string } {
  if (key === 'home') {
    const h = getHome(locale);
    return { title: h.hero.h1, text: h.seo.description, seoTitle: h.seo.title, description: h.seo.description };
  }
  if (key === 'blog') {
    const b = blogIndexCopy(locale);
    return { title: b.card.title, text: b.card.text, seoTitle: b.seo.title, description: b.seo.description };
  }
  const c = innerPageCopy(key, locale);
  return { title: c.card.title, text: c.card.text, seoTitle: c.seo.title, description: c.seo.description };
}

/**
 * /llms.txt of the whole site: the default locale's homepage facts, a short section per inner
 * page, and the list of every indexable page in every language.
 */
export function siteLlmsTxt(variantLabel: string): string {
  const base = DEFAULT_LOCALE;
  const inner = publishedRoutes(base).filter((k): k is InnerRouteKey => k !== 'home' && k !== 'blog' && isIndexable(k, base));
  const extraSections: LlmsSection[] = inner.map((k) => {
    const c = innerPageCopy(k, base);
    const facts = c.facts?.length ? '\n\n' + c.facts.map((f) => `- ${f.value}: ${f.label}`).join('\n') : '';
    return { title: c.hero.h1, body: `${c.summary ?? c.hero.lead}${facts}\n\n${absoluteUrl(localePath(k, base))}` };
  });
  const pages = siteLocales()
    .map((l) => {
      const lines = publishedRoutes(l)
        .filter((k) => isIndexable(k, l))
        .map((k) => {
          const card = pageCard(k, l);
          // number ranges of a right-to-left language stay left to right (i18n/bidi.ts); other languages unchanged
          return ltrRanges(`- [${card.title}](${absoluteUrl(localePath(k, l))}): ${card.description}`, l);
        });
      for (const post of getBlogPosts(l)) {
        if (isPostIndexable(post.slug, l)) lines.push(ltrRanges(`- [${post.card.title}](${absoluteUrl(postPath(post.slug, l))}): ${post.seo.description}`, l));
      }
      return `**${LOCALES[l].nativeName} (${LOCALES[l].englishName})**\n\n${lines.join('\n')}`;
    })
    .join('\n\n');
  return homeLlmsTxt(base, variantLabel, { pages, extraSections });
}

// ── Blog ────────────────────────────────────────────────────────────────────────────────────────

/** Copy of the blog list page in a locale. */
export function blogIndexCopy(locale: Locale): BlogIndexCopy {
  return getPageCopy('blog', locale) as BlogIndexCopy;
}

type OgInput = InnerJsonLdOptions['ogImage'];

/** Blog list: CollectionPage (WebPage) + BreadcrumbList + ItemList of the posts. */
export function blogIndexJsonLd(locale: Locale, opts: { ogImage: OgInput }) {
  const b = blogIndexCopy(locale);
  const site = getSite(locale);
  const url = absoluteUrl(localePath('blog', locale));
  const posts = getBlogPosts(locale);
  const page = webPageNode({
    url,
    locale,
    title: b.seo.title,
    description: b.seo.description,
    primaryImage: opts.ogImage,
    dateModified: posts[0]?.updated ?? b.updated,
    breadcrumbId: ids.breadcrumb(url),
    mainEntityId: ids.itemList(url),
  });
  return graph([
    orgRefNode(),
    websiteRefNode(),
    { ...page, '@type': ['WebPage', 'CollectionPage'] },
    breadcrumbNode(url, [
      { name: site.pageUi.home, url: absoluteUrl(localePath('home', locale)) },
      { name: b.hero.crumb, url },
    ]),
    {
      '@type': 'ItemList',
      '@id': ids.itemList(url),
      itemListElement: posts.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(postPath(p.slug, locale)), name: p.hero.h1 })),
    },
  ]);
}

/** A post: WebPage + BreadcrumbList (home > blog > post) + BlogPosting + FAQPage when it has a FAQ. */
export function blogPostJsonLd(locale: Locale, slug: string, opts: { ogImage: OgInput }) {
  const c = getBlogPost(locale, slug) as BlogPostCopy;
  const b = blogIndexCopy(locale);
  const site = getSite(locale);
  const url = absoluteUrl(postPath(slug, locale));
  const article = articleNode({
    type: 'BlogPosting',
    url,
    locale,
    headline: c.hero.h1,
    description: c.seo.description,
    datePublished: c.published,
    dateModified: c.updated,
    image: opts.ogImage.url,
    citation: pageSources(c),
  });
  return graph([
    orgRefNode(),
    websiteRefNode(),
    webPageNode({
      url,
      locale,
      title: c.seo.title,
      description: c.seo.description,
      primaryImage: opts.ogImage,
      dateModified: c.updated,
      breadcrumbId: ids.breadcrumb(url),
      mainEntityId: article['@id'] as string,
      aboutIds: [],
    }),
    breadcrumbNode(url, [
      { name: site.pageUi.home, url: absoluteUrl(localePath('home', locale)) },
      { name: b.hero.crumb, url: absoluteUrl(localePath('blog', locale)) },
      { name: c.hero.crumb, url },
    ]),
    article,
    ...(c.faq ? [faqNode(url, c.faq.items, locale)] : []),
  ]);
}

