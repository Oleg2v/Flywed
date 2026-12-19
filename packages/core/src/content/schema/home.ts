/** data/<locale>/home.json: the homepage, section by section (in page order). */
import { z } from 'astro/zod';
import { text, opt, list, listOf, slug, photoKey, template, uniqueBy, pageBase, sectionHead, titleText, valueLabel } from './common.ts';

/** Values of the documents builder questions. Code, not copy: the same in every locale. */
export const CITIZENSHIP = ['il', 'other'] as const;
export const MARITAL_STATUS = ['single', 'divorced', 'widowed'] as const;

const option = <T extends readonly [string, ...string[]]>(values: T) =>
  z.strictObject({ value: z.enum(values, { error: `must be one of: ${values.join(', ')}` }), label: text() });

/** Every value must appear exactly once in an options list. */
const coversAll = (values: readonly string[], what: string) => (opts: { value: string }[], ctx: z.RefinementCtx) => {
  uniqueBy(opts, (o) => o.value, ctx, `${what} option`);
  for (const v of values) if (!opts.some((o) => o.value === v)) ctx.addIssue({ code: 'custom', message: `missing the "${v}" ${what} option` });
};

export const homeSchema = z.strictObject({
  ...pageBase,
  /** one-paragraph answer for people and AI engines (shown under the hero, used in JSON-LD and llms.txt) */
  summary: text(),
  hero: z.strictObject({
    eyebrow: text(),
    /** the page H1 (also the Service name in JSON-LD); shown on two lines, split at the middle word gap */
    h1: text(),
    /** display line under the H1; the last part is highlighted */
    tagline: list(text()),
    lead: text(),
    ctaPrimary: text(),
    ctaSecondary: text(),
    /** words inside the passports-to-certificate illustration (decorative) */
    stage: z.strictObject({
      route: text(),
      passport: text(),
      certificateTitle: text(),
      certificateSub: text(),
      /** "illustration" disclaimer under the certificate */
      note: text(),
    }),
    /** numbered strip under the illustration */
    steps: list(titleText()),
  }),
  /** short citable facts (each one sourced in docs/research/facts-dossier.md) */
  facts: z.strictObject({ title: text(), items: list(valueLabel()) }),
  /** the client's own figures, as published by the client */
  stats: list(valueLabel()),
  why: z.strictObject({
    ...sectionHead,
    points: list(titleText()),
    photos: list(photoKey()),
    /** link to the mixed-couples page (shown once that page is published) */
    more: opt(text()),
  }),
  how: z.strictObject({
    ...sectionHead,
    steps: list(titleText()),
    timeline: z.strictObject({
      kicker: text(),
      title: text(),
      days: list(z.strictObject({ when: text(), what: text() })),
      note: text(),
    }),
    /** "back in Israel" box; `more` links to the registration page (shown once it is published) */
    after: z.strictObject({ kicker: opt(text()), title: text(), text: text(), more: opt(text()) }),
    /** link to the full guide page (shown once that page is published) */
    more: opt(text()),
  }),
  /** interactive documents checklist ("what each of you needs") */
  documents: z.strictObject({
    ...sectionHead,
    passports: listOf(text(), 2),
    questions: z.strictObject({ citizenship: text(), status: text() }),
    citizenship: list(option(CITIZENSHIP)).superRefine(coversAll(CITIZENSHIP, 'citizenship')),
    status: list(option(MARITAL_STATUS)).superRefine(coversAll(MARITAL_STATUS, 'status')),
    /** how each answer is described in the summary and in the WhatsApp message */
    labels: z.strictObject({ il: text(), other: text(), single: text(), divorced: text(), widowed: text() }),
    listTitle: text(),
    /** word after the document count, e.g. "05 documents" */
    countLabel: text(),
    /** screen-reader announcement after a change */
    liveTemplate: template(['name', 'count'], ['count']),
    /** shown above the full list when JavaScript is off */
    noJs: text(),
    /** a document is listed when both conditions match ("any" matches everything) */
    items: list(
      z.strictObject({
        citizenship: z.enum(['any', ...CITIZENSHIP], { error: 'must be one of: any, il, other' }),
        status: z.enum(['any', ...MARITAL_STATUS], { error: 'must be one of: any, single, divorced, widowed' }),
        text: text(),
      }),
    ),
    otherNote: text(),
    validity: text(),
    send: text(),
    /** prefilled WhatsApp message; {a} and {b} become the two passports' answers */
    message: template(['a', 'b'], ['a', 'b']),
    /** link to the documents page (shown once that page is published) */
    more: opt(text()),
  }),
  /** section head of the packages block (the packages themselves are in packages.json) */
  packages: z.strictObject({
    ...sectionHead,
    /** link to the packages page (shown once that page is published) */
    more: opt(text()),
  }),
  /** Jewish religious wedding with a rabbi (the client's own claim, see docs/open-questions.md) */
  chuppah: z.strictObject({
    kicker: text(),
    h2: text(),
    lead: text(),
    photo: photoKey(),
    caption: text(),
    points: list(titleText()),
    note: text(),
    button: text(),
    whatsappMessage: text(),
    /** link to the Jewish wedding page (shown once that page is published) */
    more: opt(text()),
  }),
  gallery: z.strictObject({
    ...sectionHead,
    /** pairs of photos shown side by side */
    items: list(
      z.strictObject({
        photos: z.tuple([photoKey(), photoKey()], { error: 'must be a list of exactly 2 photos' }),
        caption: text(),
        /** small latin label */
        place: opt(text()),
      }),
    ),
  }),
  reviews: z.strictObject({
    ...sectionHead,
    /** signature under each quote (the sources name no authors) */
    caption: text(),
    prev: text(),
    next: text(),
    /** "3 of 6" in the slide labels */
    of: text(),
  }),
  faq: z.strictObject({
    kicker: text(),
    h2: text(),
    /** button next to the heading */
    ask: text(),
    /** answers are plain text (also used in the FAQPage JSON-LD) */
    items: list(z.strictObject({ id: slug(), q: text(), a: text() })).superRefine((items, ctx) => uniqueBy(items, (f) => f.id, ctx, 'question id')),
  }),
});

export type HomeCopy = z.output<typeof homeSchema>;
