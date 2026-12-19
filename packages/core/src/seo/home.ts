/**
 * Homepage structured data + llms.txt, built from the shared content so both
 * variants emit exactly the same facts.
 */
import { SITE_URL, BRAND } from '../config/site.ts';
import { WHATSAPP_NUMBERS, INSTAGRAM, formatPhone, whatsappUrl } from '../config/contacts.ts';
import { LOCALES, type Locale } from '../i18n/locales.ts';
import { absoluteUrl, localePath, siteLocales } from '../i18n/routes.ts';
import { ltrRanges } from '../i18n/bidi.ts';
import { getHome, getPackages, formatPrice, resolveOgImage, HOME_SECTIONS } from '../content/index.ts';
import { organizationNode, websiteNode, webPageNode, serviceNode, simpleServiceNode, faqNode, graph, ids } from './schema.ts';
import { llmsTxt, type LlmsSection } from './endpoints.ts';

export interface HomeJsonLdOptions {
  logoUrl: string;
  ogImage: { url: string; width: number; height: number };
  images?: string[];
  /** URL of one package offer (default: the homepage packages section) */
  offerUrl?: (packageId: string) => string;
  /** languages of the site (default: every locale that has a homepage) */
  locales?: Locale[];
}

export function homeJsonLd(locale: Locale, opts: HomeJsonLdOptions) {
  const h = getHome(locale);
  const pk = getPackages(locale);
  const url = absoluteUrl(localePath('home', locale));
  return graph([
    organizationNode({
      locale,
      description: h.summary,
      logoUrl: opts.logoUrl,
      images: opts.images,
      areaServed: ['IL', 'CY'],
      knowsAbout: ['נישואין אזרחיים בקפריסין', 'Civil marriage in Cyprus', 'Apostille', 'רישום נישואין במשרד הפנים', 'חופה וקידושין בקפריסין', 'Jewish wedding in Cyprus'],
    }),
    websiteNode(opts.locales ?? siteLocales()),
    webPageNode({
      url,
      locale,
      title: h.seo.title,
      description: h.seo.description,
      primaryImage: { url: opts.ogImage.url, width: opts.ogImage.width, height: opts.ogImage.height, caption: resolveOgImage(h.seo, locale).alt },
      aboutIds: [ids.service(locale), ids.serviceChuppah(locale), ids.organization],
      dateModified: h.updated,
    }),
    serviceNode({
      url,
      locale,
      name: h.hero.h1,
      serviceType: 'Civil wedding and marriage registration in Cyprus',
      description: h.summary,
      packages: pk.packages.map((pkg) => ({
        pkg,
        name: pkg.name,
        description: `${pkg.tagline} ${pkg.items.map((i) => i.text).join('; ')}.`,
      })),
      offerUrl: opts.offerUrl,
      // No aggregateRating / review: the source reviews carry no real ratings or authors.
    }),
    simpleServiceNode({
      id: ids.serviceChuppah(locale),
      url: `${url}#${HOME_SECTIONS.chuppah}`,
      name: h.chuppah.h2,
      serviceType: 'Jewish religious wedding with a rabbi (chuppah and kiddushin) in Cyprus',
      description: `${h.chuppah.lead} ${h.chuppah.points.map((p) => p.text).join(' ')} ${h.chuppah.note}`,
    }),
    faqNode(url, [...h.faq.items], locale),
  ]);
}

/**
 * llms.txt from the homepage copy. `pages` replaces the default "Pages" list (homepage anchors)
 * with a list of real pages (see siteLlmsTxt in page.ts); the caller prepares its text, number ranges
 * included (ltrRanges per language). Everything else is in `locale`, so its number ranges are kept
 * left to right here (i18n/bidi.ts).
 */
export function homeLlmsTxt(locale: Locale, variantLabel: string, opts: { pages?: string; extraSections?: LlmsSection[] } = {}): string {
  const h = getHome(locale);
  const pks = getPackages(locale);
  const url = absoluteUrl(localePath('home', locale));
  const prices = pks.packages.map((p) => p.priceEur);
  const priceRange = `${formatPrice(Math.min(...prices), locale)}–${formatPrice(Math.max(...prices), locale)}`;
  const pk = pks.packages.map((p) => `- **${p.name} — ${formatPrice(p.priceEur, locale)} €**: ${p.items.map((i) => i.text).join('; ')}.`).join('\n');
  const faq = h.faq.items.map((f) => `### ${f.q}\n${f.a}`).join('\n\n');
  const t = (text: string) => ltrRanges(text, locale);
  const content: LlmsSection[] = [
    { title: 'עובדות מרכזיות (Key facts)', body: h.facts.items.map((f) => `- ${f.value}: ${f.label}`).join('\n') + '\n' + h.stats.map((s) => `- ${s.value} ${s.label}`).join('\n') },
    { title: 'איך זה עובד (How it works)', body: h.how.steps.map((s, i) => `${i + 1}. **${s.title}** — ${s.text}`).join('\n') + `\n\n**${h.how.after.title}:** ${h.how.after.text}` },
    { title: 'חבילות ומחירים (Packages and prices)', body: `${h.packages.intro}\n\n${pk}\n\n${pks.note}` },
    {
      title: `${h.chuppah.h2} (Jewish wedding with a rabbi)`,
      body: `${h.chuppah.lead}\n\n${h.chuppah.points.map((p) => `- **${p.title}**: ${p.text}`).join('\n')}\n\n${h.chuppah.note}`,
    },
    { title: 'שאלות נפוצות (FAQ)', body: faq },
    ...(opts.extraSections ?? []),
  ];
  return llmsTxt({
    title: t(`${BRAND.name} — ${h.hero.h1}`),
    summary: t(h.summary),
    intro: `Website: ${url} (${variantLabel}). Language of this content: ${LOCALES[locale].englishName}. Prices in EUR per couple, updated December 2026.`,
    sections: [
      ...content.map((s) => ({ title: t(s.title), body: t(s.body) })),
      {
        title: 'עמודים (Pages)',
        body: opts.pages ?? t([
          `- [${h.hero.h1}](${url}): ${h.seo.description}`,
          `- [${h.packages.h2}](${url}#${HOME_SECTIONS.packages}): ${priceRange} € per couple, municipality fees and apostilled certificate included`,
          `- [${h.how.h2}](${url}#${HOME_SECTIONS.how}): from the first WhatsApp message to registration at the Population Authority`,
          `- [${h.chuppah.h2}](${url}#${HOME_SECTIONS.chuppah}): Jewish religious wedding in Cyprus, chuppah and kiddushin with a rabbi`,
          `- [${h.faq.h2}](${url}#${HOME_SECTIONS.faq}): recognition in Israel, documents, apostille, costs`,
        ].join('\n')),
      },
      {
        title: 'יצירת קשר (Contact)',
        body: [
          `- [WhatsApp (עברית) ${formatPhone(WHATSAPP_NUMBERS.he)}](${whatsappUrl('he')}): Hebrew`,
          `- [WhatsApp (Русский) ${formatPhone(WHATSAPP_NUMBERS.ru)}](${whatsappUrl('ru')}): Russian`,
          `- [Instagram @${INSTAGRAM.handle}](${INSTAGRAM.url})`,
          `- [Sitemap](${SITE_URL}/sitemap.xml)`,
        ].join('\n'),
      },
    ],
  });
}
