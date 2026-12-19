/**
 * Text endpoints shared by both variants: robots.txt, sitemap.xml, llms.txt.
 * Each app exposes them from src/pages/*.ts so they are generated at build
 * time (static files, no JS at runtime).
 */
import { SITE_URL, NOINDEX } from '../config/site.ts';
import {
  ROUTES, ROUTE_KEYS, isIndexable, localePath, absoluteUrl, alternates, routeLastmod, postPath, postAlternates, isPostIndexable, type RouteKey,
} from '../i18n/routes.ts';
import { getBlogPosts } from '../content/index.ts';
import { ALL_LOCALES, type Locale } from '../i18n/locales.ts';

/** Crawlers explicitly welcomed (search + AI answer engines). */
export const AI_AND_SEARCH_BOTS = [
  'Googlebot',
  'Bingbot',
  'Applebot',
  'DuckDuckBot',
  'YandexBot',
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'Perplexity-User',
  'ClaudeBot',
  'Claude-User',
  'Claude-SearchBot',
  'Google-Extended',
  'Applebot-Extended',
  'Amazonbot',
  'DuckAssistBot',
  'MistralAI-User',
  'Meta-ExternalAgent',
  'cohere-ai',
  'CCBot',
];

/** The content admin (Sveltia CMS and its panels, apps/variant-b/public/admin): never crawled. Repeated in
    every group, because a crawler obeys only the group that names it. */
const ADMIN_DISALLOW = 'Disallow: /admin/';

export function robotsTxt(): string {
  if (NOINDEX) {
    return ['User-agent: *', 'Allow: /', ADMIN_DISALLOW, ''].join('\n');
  }
  const lines = [
    '# FlyWed — civil weddings in Cyprus for couples from Israel',
    '# Search engines and AI answer engines are welcome to read and cite this site.',
    '',
    'User-agent: *',
    'Allow: /',
    ADMIN_DISALLOW,
    '',
  ];
  for (const bot of AI_AND_SEARCH_BOTS) {
    lines.push(`User-agent: ${bot}`, 'Allow: /', ADMIN_DISALLOW, '');
  }
  lines.push(`Sitemap: ${SITE_URL}/sitemap.xml`, '');
  return lines.join('\n');
}

export interface SitemapOptions {
  /** only these pages (default: every route) */
  routes?: readonly RouteKey[];
  /** only these locales (default: every locale) */
  locales?: readonly Locale[];
}

/**
 * Every indexable page in every language, with xhtml:link hreflang alternates.
 * lastmod: the page's own "updated" date when it has one, else `fallbackLastmod` (the build date).
 */
export function sitemapXml(fallbackLastmod: string, opts: SitemapOptions = {}): string {
  const routes = opts.routes ?? ROUTE_KEYS;
  const locales = opts.locales ?? ALL_LOCALES;
  const urls: string[] = [];
  for (const key of routes) {
    const alts = alternates(key).filter((a) => a.hreflang === 'x-default' || locales.some((l) => absoluteUrl(localePath(key, l)) === a.href));
    for (const locale of locales) {
      if (!isIndexable(key, locale)) continue;
      const loc = absoluteUrl(localePath(key, locale));
      const altXml = alts.length > 2
        ? alts.map((a) => `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${a.href}"/>`).join('\n') + '\n'
        : '';
      const lastmod = routeLastmod(key, locale) ?? fallbackLastmod;
      urls.push(
        `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${ROUTES[key].changefreq}</changefreq>\n    <priority>${ROUTES[key].priority.toFixed(1)}</priority>\n${altXml}  </url>`,
      );
    }
  }
  // Blog posts (with the blog): every indexable post, its language versions as alternates.
  if (routes.includes('blog')) {
    for (const locale of locales) {
      for (const post of getBlogPosts(locale)) {
        if (!isPostIndexable(post.slug, locale)) continue;
        const alts = postAlternates(post.slug);
        const altXml = alts.length > 2
          ? alts.map((a) => `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${a.href}"/>`).join('\n') + '\n'
          : '';
        urls.push(
          `  <url>\n    <loc>${absoluteUrl(postPath(post.slug, locale))}</loc>\n    <lastmod>${post.updated}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n${altXml}  </url>`,
        );
      }
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}

export interface LlmsSection {
  title: string;
  /** markdown body */
  body: string;
}

/** llms.txt per https://llmstxt.org: H1, blockquote summary, sections. */
export function llmsTxt(input: { title: string; summary: string; intro?: string; sections: LlmsSection[] }): string {
  const parts = [`# ${input.title}`, '', `> ${input.summary}`, ''];
  if (input.intro) parts.push(input.intro, '');
  for (const s of input.sections) {
    parts.push(`## ${s.title}`, '', s.body.trim(), '');
  }
  return parts.join('\n');
}

export function textResponse(body: string, type = 'text/plain; charset=utf-8'): Response {
  return new Response(body, { headers: { 'Content-Type': type } });
}
