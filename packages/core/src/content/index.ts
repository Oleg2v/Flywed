/**
 * Public content API (@flywed/core/content). All visible copy comes from the JSON files in
 * ./data (editable in the CMS), validated at build time. See loader.ts and schema/index.ts.
 * Variant A (frozen) uses the old shapes from ./legacy.ts (@flywed/core/content/legacy).
 */
export {
  getSite, getHome, getPageCopy, getInnerPage, getPackages, getPhoto, getPhotoAlts, photoAlt, getReviews,
  formatPrice, priceParts, formatEur, resolveOgImage, isPhotoKey, hasContent, contentLocales, validateContent,
  ContentError, CONTENT_DIR, getBlogPosts, getBlogPost, blogPostLocales,
  type PageCopy, type LocalizedPackage, type PackagesCopy, type CompareRow, type CompareCell, type Photo, type OgImage,
} from './loader.ts';
export {
  PAGE_SCHEMAS, SHARED_SCHEMAS, FILE_SCHEMAS, CITIZENSHIP, MARITAL_STATUS, BLOCK_TYPES, RESERVED_IDS, fill,
  type PageKey, type InnerPageKey, type InnerPageCopy, type Block, type BlockOf, type ContentFile, type SiteCopy, type HomeCopy,
  type SeoCopy, type PackagesFile, type PhotosFile, type BlogIndexCopy, type BlogPostCopy, blogPostSchema, blogIndexSchema,
} from './schema/index.ts';
export { PHOTO_FILES, PHOTO_KEYS, type PhotoFile, type PhotoKey } from './photos.ts';
export * from './types.ts';

/** Section anchors of the homepage (code, not copy: nav links and llms.txt point at them). */
export const HOME_SECTIONS = {
  why: 'why',
  how: 'how',
  documents: 'documents',
  packages: 'packages',
  chuppah: 'chuppah',
  gallery: 'gallery',
  reviews: 'reviews',
  faq: 'faq',
  contact: 'contact',
} as const;
