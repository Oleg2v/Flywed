/**
 * Blog: an index page (data/<locale>/blog.json, route "blog") and posts
 * (data/<locale>/blog/<file>.json, one file per post and language).
 *
 * A post is an inner page (same blocks, FAQ and related cards as /guide/) plus its address, its
 * publication date and a cover photo. The address is the "slug" field (latin), the same in every
 * language: he/blog/x.json, ru/blog/x.json and en/blog/x.json with slug "x" are one post in three
 * languages (hreflang links them). A language shows the blog once it has a published post.
 */
import { z } from 'astro/zod';
import { text, opt, flag, isoDate, slug, photoKey, pageBase, optList, routeKey } from './common.ts';
import { innerPage } from './page.ts';

export const blogIndexSchema = z.strictObject({
  ...pageBase,
  /** how other pages present the blog (related-page cards) */
  card: z.strictObject({ title: text(), text: text() }),
  hero: z.strictObject({ crumb: text(), kicker: text(), h1: text(), lead: text() }),
  labels: z.strictObject({
    /** link under each post card */
    read: text(),
    /** before the publication date of a post */
    published: text(),
    /** heading of "more posts" under a post */
    more: text(),
  }),
  /** cards to the main pages under the list; pages not published in this language are skipped */
  related: opt(z.strictObject({ kicker: opt(text()), title: text(), pages: optList(routeKey()) })),
});

export const blogPostSchema = innerPage({}, {
  /** the post's address: /blog/<slug>/ (same slug in every language = one post in several languages) */
  slug: slug(),
  /** publication date (YYYY-MM-DD); "updated" is the date of the last substantive change */
  published: isoDate(),
  /** photo on the post card and at the top of the post (also the share image unless seo.ogImage is set) */
  cover: photoKey(),
  /** a draft is not published on the site */
  draft: flag(),
});

export type BlogIndexCopy = z.output<typeof blogIndexSchema>;
export type BlogPostCopy = z.output<typeof blogPostSchema>;
