/**
 * CMS settings: the ONE place for the repository, the branch the CMS commits to, the sign-in
 * worker and the site address. After changing anything here run `pnpm cms:config` (the build
 * also regenerates public/admin/config.yml) and commit the result. See docs/CMS.md.
 */
export const CMS_SETTINGS = {
  /** GitHub repository the CMS reads and commits to. Editors need write access to it. */
  repo: 'Oleg2v/Flywed',
  /**
   * Branch every CMS save commits to. Saves go live only when the Cloudflare Pages project builds
   * this branch from GitHub (docs/CMS.md, "Автовыкладка").
   */
  branch: 'claude/busy-brown-il5hf2',
  /**
   * "Sign in with GitHub": the address of the flywed-cms-auth worker (workers/cms-auth).
   * PLACEHOLDER until the worker is deployed: replace it with the URL `wrangler deploy` prints
   * (https://flywed-cms-auth.<your-subdomain>.workers.dev). "Sign in with access token" works
   * without it.
   */
  authUrl: 'https://flywed-cms-auth.your-subdomain.workers.dev',
  /** Where editors see the result (links from the CMS to the live site). */
  siteUrl: 'https://flywed-b.kikkey.com',
};
