/**
 * Inner pages (/packages/, /guide/, /documents/ ...): one shared shape, built from blocks.
 *
 *   seo, updated, card, hero, summary?, facts?, sections[], faq?, related?
 *
 * sections is an ordered list of blocks; each block has a "type" and is drawn by the component
 * of the same name (apps/variant-b/src/components/page/PageSections.astro). Blocks with an id
 * and a title are numbered sections (§01, §02 ...) and appear in the page's table of contents.
 * A page that needs something special extends innerPageSchema in its own schema file:
 *   export const guideSchema = innerPage({ timeline: z.strictObject({ ... }) });
 */
import { z } from 'astro/zod';
import {
  text, opt, list, optList, slug, anchor, httpsUrl, isoDate, routeKey, photoKey, uniqueBy, pageBase, valueLabel, pageLink,
} from './common.ts';

const shown = (v: unknown) => (v === undefined ? 'nothing' : JSON.stringify(v));

/**
 * Numbered section heading: anchor id (latin, unique in the page), small kicker, H2, intro, and an
 * optional link to the page that owns a related topic, drawn after the section ("one sentence and a
 * link to its own page", strategy §5.3). Hidden while that page is not built in the language.
 */
const more = opt(pageLink());
const head = { id: slug(), kicker: opt(text()), title: text(), lead: opt(text()), more };

/** Paragraphs of running text. */
const textBlock = z.strictObject({ type: z.literal('text'), ...head, body: list(text()) });

/** Numbered steps on a rail (process, timeline). `when` is a short time label ("יום 1"). */
const stepsBlock = z.strictObject({
  type: z.literal('steps'),
  ...head,
  items: list(z.strictObject({ title: text(), text: text(), when: opt(text()) })),
  note: opt(text()),
});

/** Document-style checklist, optionally in groups (one group per person or situation). */
const checklistBlock = z.strictObject({
  type: z.literal('checklist'),
  ...head,
  groups: list(z.strictObject({ title: opt(text()), items: list(z.strictObject({ text: text(), note: opt(text()) })) })),
  note: opt(text()),
});

/** Data table: column headings and rows of cells (the first cell of a row is its heading). */
const tableBlock = z
  .strictObject({
    type: z.literal('table'),
    ...head,
    /** what the table shows (read by screen readers) */
    caption: text(),
    columns: list(text(), 2),
    rows: list(z.strictObject({ cells: list(text()) })),
    note: opt(text()),
  })
  .superRefine((t, ctx) => {
    t.rows.forEach((r, i) => {
      if (r.cells.length !== t.columns.length) {
        ctx.addIssue({ code: 'custom', path: ['rows', i, 'cells'], message: `has ${r.cells.length} cells but the table has ${t.columns.length} columns` });
      }
    });
  });

/** Red-ruled note between sections (no heading of its own, not in the table of contents). */
const calloutBlock = z.strictObject({
  type: z.literal('callout'),
  tone: opt(z.enum(['note', 'warning'], { error: 'must be "note" or "warning"' })),
  title: opt(text()),
  text: text(),
  more,
});

/** Official sources with the date they were checked (also JSON-LD "citation" on guides). */
const sourcesBlock = z.strictObject({
  type: z.literal('sources'),
  ...head,
  items: list(z.strictObject({ label: text(), url: httpsUrl(), publisher: opt(text()), checked: isoDate() })),
});

/** The packages from packages.json as full cards (price, every item, WhatsApp button). */
const packagesBlock = z.strictObject({ type: z.literal('packages'), ...head });

/** The comparison grid of packages.json (one column per package). */
const compareBlock = z.strictObject({ type: z.literal('compare'), ...head });

/** "Not included" and "extras" of packages.json, with the price note. */
const includedBlock = z.strictObject({ type: z.literal('included'), ...head });

/** Options that lead to a choice; `package` points at a package id of packages.json. */
const choicesBlock = z.strictObject({
  type: z.literal('choices'),
  ...head,
  items: list(z.strictObject({ title: text(), text: text(), package: opt(slug()) })),
});

/** A photo with a caption, full width of the text column. */
const photoBlock = z.strictObject({ type: z.literal('photo'), photo: photoKey(), caption: opt(text()) });

export const BLOCK_TYPES = ['text', 'steps', 'checklist', 'table', 'callout', 'sources', 'packages', 'compare', 'included', 'choices', 'photo'] as const;

export const blockSchema = z.discriminatedUnion(
  'type',
  [textBlock, stepsBlock, checklistBlock, tableBlock, calloutBlock, sourcesBlock, packagesBlock, compareBlock, includedBlock, choicesBlock, photoBlock],
  {
    error: (i) => {
      const t = (i.input as { type?: unknown } | undefined)?.type;
      return `unknown section type ${shown(t)}: use one of ${BLOCK_TYPES.join(', ')}`;
    },
  },
);
export type Block = z.output<typeof blockSchema>;
export type BlockOf<T extends Block['type']> = Extract<Block, { type: T }>;

/** Anchor ids the page template uses itself. */
export const RESERVED_IDS = ['main', 'summary', 'faq', 'related', 'contact', 'toc'] as const;

const faqItem = z.strictObject({ id: slug(), q: text(), a: text() });

/** Fields of every inner page (see the file header). */
export const innerPageFields = {
  ...pageBase,
  /** date of the last substantive change, shown as "updated" and used for sitemap lastmod and dateModified */
  updated: isoDate(),
  /** how other pages present this one (related-page cards) */
  card: z.strictObject({ title: text(), text: text() }),
  hero: z.strictObject({
    /** short name in the breadcrumbs (and BreadcrumbList) */
    crumb: text(),
    kicker: text(),
    /** the page H1 */
    h1: text(),
    lead: text(),
    /** WhatsApp button label; whatsappMessage defaults to the site's message */
    cta: text(),
    whatsappMessage: opt(text()),
    /** second button: a section of this page */
    secondary: opt(z.strictObject({ label: text(), href: anchor() })),
    /** decorative latin words on the document stamp, e.g. "PRICE LIST · 2026" */
    stamp: opt(text()),
  }),
  /** short answer box under the hero ("in short"): for people and AI answers */
  summary: opt(text()),
  /** key figures next to the answer box */
  facts: optList(valueLabel()),
  sections: list(blockSchema),
  faq: opt(
    z.strictObject({
      kicker: opt(text()),
      title: text(),
      /** answers are plain text (also the FAQPage JSON-LD) */
      items: list(faqItem).superRefine((items, ctx) => uniqueBy(items, (f) => f.id, ctx, 'question id')),
    }),
  ),
  /** cards to other pages; pages not published in this language are skipped */
  related: opt(z.strictObject({ kicker: opt(text()), title: text(), pages: list(routeKey()) })),
};

type Fields = typeof innerPageFields;
type InnerShape = { [K in keyof Fields]: Fields[K] };

/** Section ids are unique, not reserved, and the hero's second button points at one of them. */
function checkIds(page: { sections: Block[]; hero: { secondary?: { href: string } }; faq?: unknown }, ctx: z.RefinementCtx) {
  const ids = page.sections.map((b, i) => ({ id: 'id' in b ? b.id : undefined, i }));
  const seen = new Map<string, number>();
  for (const { id, i } of ids) {
    if (!id) continue;
    if ((RESERVED_IDS as readonly string[]).includes(id)) {
      ctx.addIssue({ code: 'custom', path: ['sections', i, 'id'], message: `"${id}" is used by the page template: choose another id` });
    }
    if (seen.has(id)) ctx.addIssue({ code: 'custom', path: ['sections', i, 'id'], message: `duplicate section id "${id}" (already used at [${seen.get(id)}])` });
    else seen.set(id, i);
  }
  const target = page.hero.secondary?.href.slice(1);
  if (target && !seen.has(target) && !(target === 'faq' && page.faq) && target !== 'summary') {
    ctx.addIssue({ code: 'custom', path: ['hero', 'secondary', 'href'], message: `no section with the id "${target}" on this page` });
  }
}

/** Inner page schema, optionally with extra page-specific fields (after the shared ones, or
    `first`: before them, which is also their order in the editor). */
export function innerPage<E extends z.ZodRawShape = Record<never, never>, F extends z.ZodRawShape = Record<never, never>>(extra?: E, first?: F) {
  return z
    .strictObject({ ...(first ?? ({} as F)), ...innerPageFields, ...(extra ?? ({} as E)) } as F & InnerShape & E)
    .superRefine((p, ctx) => checkIds(p as never, ctx));
}

export const innerPageSchema = innerPage();
export type InnerPageCopy = z.output<typeof innerPageSchema>;
