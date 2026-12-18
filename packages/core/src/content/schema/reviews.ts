/**
 * data/reviews.json (one file, not per locale): client reviews VERBATIM, in their original
 * language. Never translated, never edited, nothing invented: no author, date or rating unless
 * the source shows one. getReviews(locale) returns the reviews written in that language.
 */
import { z } from 'astro/zod';
import { text, opt, list, photoKey, int, uniqueBy } from './common.ts';

const review = z.strictObject({
  id: z.string({ error: 'required id is missing' }).regex(/^[a-z0-9-]+$/, { error: 'must be lowercase latin letters, digits and dashes' }),
  /** language the review was written in */
  lang: z.enum(['he', 'ru', 'en', 'other'], { error: 'must be one of: he, ru, en, other' }),
  /** verbatim text; line breaks are kept */
  text: text(),
  /** author exactly as shown on the source */
  author: opt(text()),
  /** ISO date (YYYY-MM-DD), only if the source shows one */
  date: opt(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'must be a date like 2026-12-31' })),
  /** 1..5, only if the source shows a real rating */
  rating: opt(int().min(1, { error: 'must be 1 to 5' }).max(5, { error: 'must be 1 to 5' })),
  /** e.g. "Google", "Facebook", "WhatsApp" */
  source: opt(text()),
  sourceUrl: opt(z.string().regex(/^https:\/\/\S+$/, { error: 'must be a full https:// address' })),
  photo: opt(photoKey()),
});

export const reviewsSchema = z
  .strictObject({ reviews: list(review) })
  .superRefine((d, ctx) => uniqueBy(d.reviews, (r) => r.id, ctx, 'review id', ['reviews']));

export type ReviewsFile = z.output<typeof reviewsSchema>;
