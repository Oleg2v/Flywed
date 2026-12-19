/**
 * Route keys and the content file (JSON name) behind each page. A leaf module (no imports):
 * the content schemas validate page references against it without importing routes.ts.
 *
 * Adding a page: add its key here (with its JSON file name), its path in routes.ts, its schema
 * in content/schema/index.ts (PAGE_SCHEMAS) and data/he/<file>.json.
 */
export const ROUTE_FILES = {
  home: 'home',
  packages: 'packages-page',
  guide: 'guide',
  documents: 'documents',
  registration: 'registration-in-israel',
  mixedCouples: 'mixed-couples',
  jewishWedding: 'jewish-wedding',
  /** the blog's list of posts; the posts themselves are data/<locale>/blog/*.json (see content/schema/blog.ts) */
  blog: 'blog',
} as const;

export type RouteKey = keyof typeof ROUTE_FILES;
export const ROUTE_KEYS = Object.keys(ROUTE_FILES) as [RouteKey, ...RouteKey[]];

/** Content file (data/<locale>/<file>.json) of a route. */
export type RouteFile = (typeof ROUTE_FILES)[RouteKey];
