/**
 * /documents/ page (data/<locale>/documents.json): the shared inner page shape plus a "picker",
 * the "which list is yours?" box under the summary. Each card of the picker is a link to one of
 * the page's checklist sections (one per situation: never married, divorced, widowed, foreign
 * partner); the same sections get a "print this list" button. No new block type is needed.
 */
import { z } from 'astro/zod';
import { text, opt, list, slug, uniqueBy } from './common.ts';
import { innerPage } from './page.ts';

const profile = z.strictObject({
  /** id of the section this card opens (a checklist section of this page) */
  section: slug(),
  label: text(),
  text: opt(text()),
});

export const documentsSchema = innerPage({
  picker: opt(
    z.strictObject({
      kicker: opt(text()),
      title: text(),
      text: opt(text()),
      profiles: list(profile, 2),
      /** button label under each of those sections; prints that list only */
      print: text(),
    }),
  ),
}).superRefine((page, ctx) => {
  if (!page.picker) return;
  const ids = new Set(page.sections.map((b) => ('id' in b ? b.id : undefined)).filter(Boolean));
  page.picker.profiles.forEach((p, i) => {
    if (!ids.has(p.section)) {
      ctx.addIssue({ code: 'custom', path: ['picker', 'profiles', i, 'section'], message: `no section with the id "${p.section}" on this page` });
    }
  });
  uniqueBy(page.picker.profiles, (p) => p.section, ctx, 'section', ['picker', 'profiles']);
});

export type DocumentsCopy = z.output<typeof documentsSchema>;
