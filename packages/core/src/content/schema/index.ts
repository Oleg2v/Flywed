/**
 * Registry of content files. Every data/<locale>/<name>.json must have a schema here;
 * an unknown file name fails the build (so a stray or misnamed file is noticed at once).
 *
 * Page files are named after their route (i18n/route-keys.ts ROUTE_FILES): home, packages-page,
 * guide, documents, registration-in-israel, mixed-couples, jewish-wedding ("packages" is the
 * package data file, hence "packages-page"). Inner pages share innerPageSchema (schema/page.ts).
 * A page that needs its own fields: schema/<page>.ts exporting innerPage({ ...extra fields })
 * and point its entry below at it. A page is published in a language when its file exists there.
 */
import { homeSchema } from './home.ts';
import { siteSchema } from './site.ts';
import { packagesSchema } from './packages.ts';
import { photosSchema } from './photos.ts';
import { innerPageSchema } from './page.ts';
import { guideSchema } from './guide.ts';
import { documentsSchema } from './documents.ts';
import { blogIndexSchema } from './blog.ts';
import type { RouteFile } from '../../i18n/route-keys.ts';

/** One JSON file per page and locale. Every page schema has an "seo" block. */
export const PAGE_SCHEMAS = {
  home: homeSchema,
  'packages-page': innerPageSchema,
  guide: guideSchema,
  documents: documentsSchema,
  'registration-in-israel': innerPageSchema,
  'mixed-couples': innerPageSchema,
  'jewish-wedding': innerPageSchema,
  blog: blogIndexSchema,
} as const satisfies Record<RouteFile, unknown>;

/** Inner page files (every page but the homepage and the blog list). */
export type InnerPageKey = Exclude<keyof typeof PAGE_SCHEMAS, 'home' | 'blog'>;

/** Per-locale files that are not pages. Every published locale needs all of them. */
export const SHARED_SCHEMAS = {
  site: siteSchema,
  packages: packagesSchema,
  photos: photosSchema,
} as const;

export const FILE_SCHEMAS = { ...SHARED_SCHEMAS, ...PAGE_SCHEMAS } as const;

export type PageKey = keyof typeof PAGE_SCHEMAS;
export type ContentFile = keyof typeof FILE_SCHEMAS;

export * from './common.ts';
export * from './site.ts';
export * from './home.ts';
export * from './packages.ts';
export * from './photos.ts';
export * from './reviews.ts';
export * from './page.ts';
export * from './guide.ts';
export * from './documents.ts';
export * from './blog.ts';
