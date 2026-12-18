/**
 * Homepage structured data + llms.txt, built from the shared content so both
 * variants emit exactly the same facts.
 */
import { SITE_URL, PUBLISHED_LOCALES, BRAND } from '../config/site.ts';
import { WHATSAPP_NUMBERS, INSTAGRAM, formatPhone, whatsappUrl } from '../config/contacts.ts';
import type { Locale } from '../i18n/locales.ts';
import { absoluteUrl, localePath } from '../i18n/routes.ts';
import { getHome, PACKAGES, t, formatPrice } from '../content/index.ts';
import { organizationNode, websiteNode, webPageNode, serviceNode, simpleServiceNode, faqNode, graph, ids } from './schema.ts';
import { llmsTxt } from './endpoints.ts';

export function homeJsonLd(locale: Locale, opts: { logoUrl: string; ogImage: { url: string; width: number; height: number }; images?: string[] }) {
  const h = getHome(locale);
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
    websiteNode([...PUBLISHED_LOCALES]),
    webPageNode({
      url,
      locale,
      title: h.meta.title,
      description: h.meta.description,
      primaryImage: { url: opts.ogImage.url, width: opts.ogImage.width, height: opts.ogImage.height, caption: h.meta.ogAlt },
      aboutIds: [ids.service(locale), ids.serviceChuppah(locale), ids.organization],
    }),
    serviceNode({
      url,
      locale,
      name: h.hero.h1,
      serviceType: 'Civil wedding and marriage registration in Cyprus',
      description: h.summary,
      packages: PACKAGES.map((pkg) => ({
        pkg,
        name: t(pkg.name, locale),
        description: `${t(pkg.tagline, locale)} ${t(pkg.items, locale).map((i) => i.text).join('; ')}.`,
      })),
      // No aggregateRating / review: the source reviews carry no real ratings or authors.
    }),
    simpleServiceNode({
      id: ids.serviceChuppah(locale),
      url: `${url}#${h.chuppah.id}`,
      name: h.chuppah.h2,
      serviceType: 'Jewish religious wedding with a rabbi (chuppah and kiddushin) in Cyprus',
      description: `${h.chuppah.lead} ${h.chuppah.points.map((p) => p.text).join(' ')} ${h.chuppah.note}`,
    }),
    faqNode(url, [...h.faq.items], locale),
  ]);
}

export function homeLlmsTxt(locale: Locale, variantLabel: string): string {
  const h = getHome(locale);
  const url = absoluteUrl(localePath('home', locale));
  const pk = PACKAGES.map((p) => `- **${t(p.name, locale)} — ${formatPrice(p.priceEur, locale)} €**: ${t(p.items, locale).map((i) => i.text).join('; ')}.`).join('\n');
  const faq = h.faq.items.map((f) => `### ${f.q}\n${f.a}`).join('\n\n');
  return llmsTxt({
    title: `${BRAND.name} — ${h.hero.h1}`,
    summary: h.summary,
    intro: `Website: ${url} (${variantLabel}). Language of this content: Hebrew. Prices in EUR per couple, updated December 2026.`,
    sections: [
      { title: 'עובדות מרכזיות (Key facts)', body: h.facts.items.map((f) => `- ${f.value}: ${f.label}`).join('\n') + '\n' + h.stats.map((s) => `- ${s.value} ${s.label}`).join('\n') },
      { title: 'איך זה עובד (How it works)', body: h.how.steps.map((s, i) => `${i + 1}. **${s.title}** — ${s.text}`).join('\n') + `\n\n**${h.how.after.title}:** ${h.how.after.text}` },
      { title: 'חבילות ומחירים (Packages and prices)', body: `${h.packages.intro}\n\n${pk}\n\n${h.packages.note}` },
      {
        title: `${h.chuppah.h2} (Jewish wedding with a rabbi)`,
        body: `${h.chuppah.lead}\n\n${h.chuppah.points.map((p) => `- **${p.title}**: ${p.text}`).join('\n')}\n\n${h.chuppah.note}`,
      },
      { title: 'שאלות נפוצות (FAQ)', body: faq },
      {
        title: 'עמודים (Pages)',
        body: [
          `- [${h.hero.h1}](${url}): ${h.meta.description}`,
          `- [${h.packages.h2}](${url}#packages): 500–2,000 € per couple, municipality fees and apostilled certificate included`,
          `- [${h.how.h2}](${url}#how): from the first WhatsApp message to registration at the Population Authority`,
          `- [${h.chuppah.h2}](${url}#${h.chuppah.id}): Jewish religious wedding in Cyprus, chuppah and kiddushin with a rabbi`,
          `- [${h.faq.h2}](${url}#faq): recognition in Israel, documents, apostille, costs`,
        ].join('\n'),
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
