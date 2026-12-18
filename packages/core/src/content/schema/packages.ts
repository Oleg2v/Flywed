/**
 * data/<locale>/packages.json: wedding packages, prices and the comparison matrix.
 *
 * SHARED fields (marked [shared]) are numbers and codes, not copy: id, priceEur, apostille,
 * featured, items[].key, compare[].id and compare[].values.*.included. They are edited in the
 * default locale (Hebrew) only; the CMS marks them `i18n: duplicate` and copies them into every
 * locale file. The build fails if another locale file holds a different value (see loader.ts),
 * so prices can never drift between languages.
 */
import { z } from 'astro/zod';
import { PACKAGE_ITEM_KEYS } from '../types.ts';
import { text, opt, list, slug, bool, int, flag, template, uniqueBy } from './common.ts';

const pkg = z.strictObject({
  /** [shared] stable id (anchors, comparison columns, JSON-LD offer ids) */
  id: slug(),
  /** [shared] price per couple in euro */
  priceEur: int().positive({ error: 'must be more than 0' }),
  /** [shared] apostilled certificate included */
  apostille: bool(),
  /** [shared] recommended / most chosen package (only if the client confirms) */
  featured: flag(),
  name: text(),
  tagline: text(),
  /** where the ceremony happens */
  venue: text(),
  items: list(
    z.strictObject({
      text: text(),
      /** [shared] what the item is about; same order and keys in every locale */
      key: z.enum(PACKAGE_ITEM_KEYS, { error: `must be one of: ${PACKAGE_ITEM_KEYS.join(', ')}` }),
    }),
  ),
});

/** One comparison cell: a check, a dash, or a short detail text (detail wins when present). */
const cell = z.strictObject({
  /** [shared] */
  included: bool(),
  detail: opt(text()),
});

export const packagesSchema = z
  .strictObject({
    packages: list(pkg),
    compare: list(
      z.strictObject({
        /** [shared] */
        id: slug(),
        label: text(),
        /** one cell per package id */
        values: z.record(z.string(), cell, { error: 'expected one entry per package id' }),
      }),
    ),
    labels: z.strictObject({
      perCouple: text(),
      ask: text(),
      included: text(),
      notIncluded: text(),
      compareCaption: text(),
      /** accessible name of the package switcher */
      pick: text(),
      /** prefilled WhatsApp message per package: {name} and {price} are filled in */
      whatsappMessage: template(['name', 'price']),
    }),
    notIncluded: z.strictObject({ title: text(), items: list(text()) }),
    extras: z.strictObject({ title: text(), items: list(text()) }),
    note: text(),
    updated: text(),
  })
  .superRefine((d, ctx) => {
    uniqueBy(d.packages, (p) => p.id, ctx, 'package id', ['packages']);
    uniqueBy(d.compare, (r) => r.id, ctx, 'comparison row id', ['compare']);
    const ids = d.packages.map((p) => p.id);
    d.compare.forEach((row, i) => {
      for (const id of ids) {
        if (!(id in row.values)) ctx.addIssue({ code: 'custom', path: ['compare', i, 'values'], message: `missing the cell for package "${id}"` });
      }
      for (const id of Object.keys(row.values)) {
        if (!ids.includes(id)) ctx.addIssue({ code: 'custom', path: ['compare', i, 'values', id], message: `no package has the id "${id}"` });
      }
    });
  });

export type PackagesFile = z.output<typeof packagesSchema>;
