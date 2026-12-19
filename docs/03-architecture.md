# FlyWed architecture (stage 2)

Developer reference for the multi-page, three-language site on variant B and its admin. Editor guide in Russian: docs/CMS.md. SEO plan: docs/02-seo-strategy.md.

Where the sections disagree, section 3 (routing and inner pages) is the current one for page files: inner pages use the shared innerPageSchema and are registered in PAGE_SCHEMAS.

## Content model (JSON per locale, zod validation, loader API)

FILE LAYOUT (paths relative to /home/user/Flywed)
- packages/core/src/content/data/<locale>/<name>.json, with locale one of he | ru | en.
  - Per-locale files: site.json, packages.json, photos.json.
  - Page files: one per page key, currently only home.json.
  - Hebrew (he) is the default and source locale. ru/ and en/ do not exist yet.
- packages/core/src/content/data/reviews.json: shared by all locales, never translated.
- Schemas are in packages/core/src/content/schema/*.ts.
- The loader is packages/core/src/content/loader.ts.
- Public API: @flywed/core/content (packages/core/src/content/index.ts).
- Frozen variant-A adapter: @flywed/core/content/legacy (legacy.ts). Do not use it for new work.

Validation runs on a glob of the files:
- Unknown locale folder: fails.
- Unknown file name: fails ("Register its schema in packages/core/src/content/schema/index.ts").
- Every locale folder that exists needs site.json, packages.json and photos.json.
- he also needs home.json.
- reviews.json is required.

JSON TOP-LEVEL SHAPES (he)
- site.json:
  - seo{ogImageAlt}
  - a11y{skip,navLabel,menuOpen,menuClose,newTab,whatsappLabel,home}
  - nav[{label,href}]
  - contact{whatsappMessage,russianButton,russianMessage}
  - cta{h2,lines[3],text,button,instagram}
  - footer{tagline,navTitle,links[{label,href}],contactTitle,whatsappHe,whatsappRu,instagram,disclaimer,copyright,route?}
  - languages{label,names{he,ru,en}}
  - notFound{title,code,h1,text,home,whatsapp}
- home.json:
  - seo{title,description,focusKeyword,keywords[],ogImage?,ogImageAlt?,noindex}
  - summary
  - hero{eyebrow,h1,tagline[2],lead,ctaPrimary,ctaSecondary,stage{route,passport,certificateTitle,certificateSub,note},steps[{title,text}]}
  - facts{title,items[{value,label}]}
  - stats[{value,label}]
  - why{kicker,h2,intro,points[{title,text}],photos[6 photo keys]}
  - how{kicker,h2,intro,steps,timeline{kicker,title,days[{when,what}],note},after{kicker?,title,text}}
  - documents{kicker,h2,intro,passports[2],questions{citizenship,status},citizenship[{value,label}],status[{value,label}],labels{il,other,single,divorced,widowed},listTitle,countLabel,liveTemplate("{name}","{count}"),noJs,items[{citizenship,status,text}],otherNote,validity,send,message("{a}","{b}")}
  - packages{kicker,h2,intro}
  - chuppah{kicker,h2,lead,photo,caption,points,note,button,whatsappMessage}
  - gallery{kicker,h2,intro,items[{photos:[key,key],caption,place?}]}
  - reviews{kicker,h2,intro,caption,prev,next,of}
  - faq{kicker,h2,ask,items[{id,q,a}]}
- packages.json:
  - packages[{id*,priceEur*,apostille*,featured?*,name,tagline,venue,items[{text,key*}]}]
  - compare[{id*,label,values{<packageId>:{included*,detail?}}}]
  - labels{perCouple,ask,included,notIncluded,compareCaption,pick,whatsappMessage("{name}","{price}")}
  - notIncluded{title,items[]}
  - extras{title,items[]}
  - note
  - updated
  - Fields marked * are shared.
- photos.json: {alt:{<every PhotoKey>: text}}. The keys must exactly equal PHOTO_KEYS.
- reviews.json: {reviews[{id,lang:"he"|"ru"|"en"|"other",text,author?,date?(YYYY-MM-DD),rating?(1-5),source?,sourceUrl?(https),photo?}]}

LOADER (all exported from @flywed/core/content; Locale comes from @flywed/core i18n)
- getSite(locale): SiteCopy
- getHome(locale): HomeCopy
- getPageCopy<K extends PageKey>(key: K, locale): PageCopy<K>
- getPackages(locale): PackagesCopy
  - Shape: { ...packages.json, packages: LocalizedPackage[] }.
  - LocalizedPackage = {id,priceEur,apostille,featured,name,tagline,venue,items,whatsapp}, where whatsapp is the filled labels.whatsappMessage.
- formatPrice(value: number, locale): string (Intl, no decimals)
- getPhoto(key: PhotoKey, locale): Photo, i.e. PhotoFile & {key, alt}
- getPhotoAlts(locale)
- photoAlt(key, locale): string
- isPhotoKey(v): v is PhotoKey
- resolveOgImage(seo: SeoCopy, locale): OgImage, one of:
  - {kind:'default', alt}
  - {kind:'path', src, alt}
  - {kind:'photo', photo, alt}
- getReviews(locale): Review[] (filtered by lang; author defaults to '')
- hasContent(name, locale): boolean
- contentLocales(name): Locale[]
- validateContent(): void (runs all checks eagerly)
- ContentError (has .problems: string[])
- CONTENT_DIR
- Also exported:
  - Schemas: PAGE_SCHEMAS, SHARED_SCHEMAS, FILE_SCHEMAS, CITIZENSHIP, MARITAL_STATUS
  - fill(tpl, values)
  - Types: PageKey, ContentFile, SiteCopy, HomeCopy, SeoCopy, PackagesFile, PhotosFile, PageCopy, CompareRow, CompareCell, OgImage
  - PHOTO_FILES, PHOTO_KEYS, PhotoFile, PhotoKey
  - Everything in types.ts, including PACKAGE_ITEM_KEYS
  - HOME_SECTIONS = {why,how,documents,packages,chuppah,gallery,reviews,faq,contact}. Anchor ids are code, not copy.

When a locale's file is missing, every getter throws ContentError. Untranslated pages are never published.

ADD A PAGE (e.g. guide)
1. Create schema/guide.ts: `export const guideSchema = z.strictObject({ ...pageBase, <sections> })`. Use the helpers in schema/common.ts:
   - text, opt, flag, bool, int
   - list, optList, listOf
   - slug, photoKey, href, link
   - template(allowed, required), uniqueBy
   - sectionHead, titleText, valueLabel
2. Register it in PAGE_SCHEMAS in schema/index.ts. The key is the file name and should match the RouteKey.
3. Create data/he/guide.json.
4. Add the route in i18n/routes.ts and read the copy with getPageCopy('guide', locale).

Planned file names: packages-page, guide, documents, registration-in-israel, mixed-couples, jewish-wedding. The name "packages" is taken by the data file.

SHARED / NUMERIC FIELDS
- Package ids, priceEur, apostille, featured, item keys (in order), compare row ids and included values are edited only in Hebrew.
- The CMS should mark them `i18n: duplicate`, so they are read-only in ru/en and copied into each file.
- The build fails if a ru/en value differs.
- Prices live only in packages.json. JSON-LD offers and the llms.txt price range are computed from it.

VALIDATION ERROR FORMAT (stops the build, exit 1)
```
FlyWed content check failed: 6 problems. The build stops so the live site stays as it is.
  - packages/core/src/content/data/he/home.json → seo.description: required text is missing
  - packages/core/src/content/data/he/home.json → hero.h1: must not be empty
  - packages/core/src/content/data/he/home.json → hero: unknown field "subtitel" (a typo? notes for people must start with "_")
  - packages/core/src/content/data/he/home.json → faq.items[1]: duplicate question id "recognition" (already used at [0])
  - packages/core/src/content/data/he/packages.json → packages[0].priceEur: expected a number, got "500"
  - packages/core/src/content/data/he/packages.json → labels.whatsappMessage: unknown placeholder {nmae}: use {name}, {price}
```
Shared-field mismatch:
```
- .../ru/packages.json → packages[0].priceEur: is 600 but .../he/packages.json has 500. Ids, prices, flags and item keys are shared: change them in the default locale, the CMS copies them to every language
```
Missing page:
```
- There is no Русский (ru) version of "home" yet: create packages/core/src/content/data/ru/home.json. Untranslated pages are never published.
```

SEO FIELDS
- title and description go to <title>, meta description, Open Graph/Twitter and JSON-LD.
- focusKeyword and keywords are for the SEO panel's checks. They are deliberately not emitted as meta keywords.
- noindex is wired to SeoHead (robots noindex, nofollow) and to sitemap exclusion.
- ogImage is a photo key or a "/path". It is validated and resolved by resolveOgImage, but only its alt is wired in B so far (see openIssues).

SUGGESTED SVELTIA CONFIG
- i18n: {structure: multiple_folders, locales:[he,ru,en], default_locale: he}
- One file-collection file per JSON, e.g. `file: packages/core/src/content/data/{{locale}}/home.json`, format json, i18n true. Text fields use i18n true; shared fields use i18n duplicate.
- reviews.json: a file without i18n (path packages/core/src/content/data/reviews.json).
- photos alt: a KeyValue widget with duplicate_keys, or generated string fields, one per PhotoKey.
- compare.values: an object with one subfield per package id: {included: boolean, i18n duplicate; detail: string, optional}.
- Mark optional fields required:false. Sveltia drops empty optional fields, and the loader accepts missing/null/"" as missing.

## Admin and CMS (Sveltia, config generator, panels)

ADDRESSES
- /admin/ : the editor (Sveltia CMS).
- /admin/start/ : start page, generated into dist.
- /admin/seo/ : SEO report, generated into dist.
- /admin/fonts.css and /admin/site-data.js : dist overwrites the placeholders in public/admin. site-data.js sets window.FLYWED_SITE = {builtAt, commit, photos:{key:url}}.
- /admin/cms-data.js : sets window.FLYWED_CMS = {siteUrl, domain, defaultLocale, locales{code:{prefix,dir,name}}, pages{file:{label,route,path{he,ru,en}}}}.
- /admin/seo-rules.js : sets window.FLYWED_SEO = {LIMITS, lengthStatus, normalize, words, keywordMatch, LENGTH_WORDS, MATCH_WORDS}.

SCRIPTS (run in apps/variant-b)
- build = `node scripts/cms-config.mjs --build && astro build && node scripts/admin-panels.mjs`
- cms:config : writes public/admin/config.yml and cms-data.js, and lists fields that have no label.
- check:cms : exits 1 if the config is stale or a label is missing; otherwise prints "CMS config is up to date".
- cms:update : copies @sveltia/cms from node_modules into public/admin (sveltia-cms.js, chunks/, locales/ru.json, license, version meta in index.html).
- admin:panels : regenerates the panels from dist. With `--strict` it exits 1 when the report has errors.

HOW config.yml IS GENERATED
scripts/cms-config.mjs reads three sources:
1. Zod schemas in packages/core/src/content/schema, read through `_zod.def`. Discriminated unions become variable-type lists.
2. Routes and locales from packages/core/src/i18n, loaded in Node through a hook in lib.mjs that replaces content/index.ts.
3. Russian labels from scripts/cms-labels.mjs and settings from scripts/cms-settings.mjs.

Code-side rules at the top of cms-config.mjs:
- DUPLICATE_PATHS, TRANSLATED_FLAGS, READONLY_PATHS, FIXED_LISTS;
- PER_LANGUAGE_LISTS={'sections'};
- PACKAGE_REFS={'sections[choices].items.package'};
- PATTERNS.

Everything else that is shared (numbers, enums, photo keys) is `i18n: duplicate`. Repeated YAML nodes become anchors, so the file is about 125 KB. The output depends only on schemas, labels and package ids, never on the texts.

ADDING A FIELD LABEL
In scripts/cms-labels.mjs, lookup order is:
1. 'file:path'
2. 'path'
3. the path without [type] segments
4. LABELS[lastKey]

HINTS use the same order without the last-key step. Other tables: OPTION_LABELS, SUMMARIES, BLOCK_LABELS, PAGE_LABELS, FILE_LABELS, MULTILINE_*. Then run `pnpm cms:config`.

ADDING A PAGE
1. packages/core/src/i18n/route-keys.ts (ROUTE_FILES)
2. routes.ts (path per locale)
3. content/schema/index.ts (PAGE_SCHEMAS)
4. data/he/<file>.json
5. the Astro page
6. PAGE_LABELS[file] in cms-labels.mjs
7. `pnpm cms:config && pnpm build`

The panels and the CMS pick the page up from the schemas and from dist.

ENABLING GITHUB LOGIN (user, one time)
1. `cd workers/cms-auth && npx wrangler deploy`
2. Create a GitHub OAuth App with callback `<worker-url>/callback`.
3. `npx wrangler secret put GITHUB_CLIENT_ID` and `npx wrangler secret put GITHUB_CLIENT_SECRET`.
4. Set authUrl in apps/variant-b/scripts/cms-settings.mjs, run `pnpm cms:config`, commit.
5. Connect Cloudflare Pages flywed-b to GitHub Oleg2v/Flywed on the branch in cms-settings.mjs: build `pnpm build:b`, output `apps/variant-b/dist`, set SITE_URL.
6. Invite editors as repository collaborators with Write.

Until then, "Войти с помощью токена доступа" works with a classic token that has the `repo` scope.

## Routing, layout and inner-page template (variant B)

ADDING A PAGE / LANGUAGE (paths relative to /home/user/Flywed):
1. Content: packages/core/src/content/data/<locale>/<file>.json, with the file name from ROUTE_FILES in packages/core/src/i18n/route-keys.ts: home->home.json, packages->packages-page.json, guide->guide.json, documents->documents.json, registration->registration-in-israel.json, mixedCouples->mixed-couples.json, jewishWedding->jewish-wedding.json. A locale folder must contain site.json, packages.json, photos.json and home.json; reviews.json is shared at data/. A page is published in a locale when its file exists AND data/<locale>/home.json exists (isPublished in i18n/routes.ts). Paths are the same in every language; the prefix is ''|'/ru'|'/en'.
2. Astro page: apps/variant-b/src/pages/[...lang]/<path-segment>.astro, e.g. guide.astro:
   ---
   import Page from '../../layouts/Page.astro';
   import { staticPaths, type Locale } from '@flywed/core/i18n';
   export const getStaticPaths = () => staticPaths('guide');
   interface Props { locale: Locale }
   const { locale } = Astro.props;
   ---
   <Page locale={locale} route="guide" />
   Optional: <Fragment slot="<section id>">...</Fragment> is appended inside that numbered section; slot="before" goes between the summary and the first section; the default slot goes after the last section; jsonLdExtra={[...nodes]} adds JSON-LD nodes.
3. Generated automatically from that: header/footer links (site.json nav pageLinks), switcher, canonical/hreflang/x-default, sitemap with lastmod (= page 'updated' or ROUTES lastmod), llms.txt section, related cards (pageCard), JSON-LD (WebPage+BreadcrumbList+main entity by ROUTES kind: offers->Service+AggregateOffer with offer url /packages/#<pkgId>; article->Article with citation from sources blocks; service->Service; +FAQPage when faq is set).
4. Inner page JSON shape (zod, strict, core/src/content/schema/page.ts innerPageSchema): { seo{title,description,focusKeyword?,keywords?,ogImage?,noindex?}, updated:'YYYY-MM-DD', card{title,text}, hero{crumb,kicker,h1,lead,cta,whatsappMessage?,secondary?{label,href:'#id'},stamp?}, summary?, facts?[{value,label}], sections:[block...], faq?{kicker?,title,items[{id,q,a}]}, related?{kicker?,title,pages:[routeKey...]} }. Block types (key 'type'; headed blocks take {id(latin slug, unique), kicker?, title, lead?}, get numbered §01.. and appear in the TOC; reserved ids: main, summary, faq, related, contact, toc): text{body[]}, steps{items[{title,text}],note?}, checklist{items[{text,note?}],note?}, table{caption,columns[],rows[{cells[]}],note?}, callout{tone?,title,text}, sources{items[{publisher,label,url(https),checked}]}, packages (cards from packages.json), compare (comparison grid), included (not-included/extras), choices{items[{title,text,package}]}, photo{photo,caption?}. For extra fields on one page: innerPage({ extra: zodSchema }) in core/src/content/schema/index.ts PAGE_SCHEMAS.
5. Core APIs: @flywed/core/i18n -> ROUTES, ROUTE_KEYS, staticPaths(key), isPublished(key,locale), siteLocales(), localePath(key,locale), pageHref(key,locale,hash?) -> string|null, resolvePageLink({page,hash?,fallback?},locale,here) -> {href,route,current}|null, alternates(key), languageLinks(key,locale), isIndexable, routeLastmod. @flywed/core/content -> getInnerPage(key,locale), getSite, getHome, getPackages, getReviews(locale,{fallback}), fill(template,{k}), BLOCK_TYPES, RESERVED_IDS, types InnerPageCopy, BlockOf<'type'>. @flywed/core/seo -> innerPageCopy, innerPageJsonLd(key,locale,{ogImage,extra}), pageCard(key,locale), siteLlmsTxt(label), homeJsonLd(locale,{logoUrl,ogImage,offerUrl?,locales?}). sitemapXml(fallbackLastmod,{routes?,locales?}) in @flywed/core/endpoints. SeoHead accepts locales? to limit hreflang.
6. Variant B components: Header/Footer {locale, route}; LangSwitch {locale, route, class?}; MoreLink {locale, page, label?, class?}; PackagesGrid {locale} (container query, works at any width); PackagesAfter {locale}; Faq {locale, kicker?, title?, items?}; FinalCta {locale, message?}; Base {locale, route, title, description, ogImage, jsonLd?, noindex?}; Page {locale, route, jsonLdExtra?}. Scripts: scripts/main.ts (home), scripts/page.ts (inner pages: menu, reveal, packages, toc), shared modules in scripts/ui/*.
7. site.json for a new locale must include nav (pageLinks), footer.links, footer.credit, languages{label,names{he,ru,en}}, pageUi{home,breadcrumbs,updated,readingTime '{min} ...',toc,summary,checked,more,seePackage}, a11y.* and contact.russianButton/russianMessage.

## Review notes (robots meta, QA tools)

No API change. In SeoHead.astro the robots meta now comes from a `robots` constant in the frontmatter: NOINDEX (PREVIEW_NOINDEX=1) -> 'noindex, nofollow'; page prop noindex=true (content seo.noindex) -> 'noindex, follow'; otherwise -> 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'. The admin SEO panel and the CMS preview test only for /noindex/, so they are unaffected. Reusable QA scripts (Playwright, not part of the repo) are in (scratch tools, not in the repo)/:
- extract.cjs: head, JSON-LD, text and links of a page;
- shots.cjs: screenshots plus overflow and console checks; --ltr forces dir=ltr;
- cmscheck.mjs: every JSON key against config.yml;
- cmssave.cjs: Sveltia save round-trip on a browser-storage copy of the content;
- schematest.mjs: probes the zod schemas;
- serve.cjs: brotli static server for Lighthouse.

Number ranges in Hebrew (BIDI). A range joined by an en dash (U+2013), such as 10–15, 500–2,000 or 8:00–14:30, reverses inside RTL text because the dash is a neutral character. One shared helper fixes it everywhere: packages/core/src/i18n/bidi.ts (NUMBER_RANGE_SOURCE, isNumberRange, ltrRanges, ltrRangesDeep; exported from @flywed/core/i18n). HTML: Nb.astro wraps each range in <span class="nobr" dir="ltr">, so pass any text field that may hold a range through Nb. Plain text: ltrRanges() adds U+200E (LRM) on both sides of each range when the locale is RTL. It is used for the title, meta description, og/twitter image alt and every JSON-LD string (SeoHead.astro) and for llms.txt (seo/home.ts, seo/page.ts). Russian and English output is unchanged, and the JSON copy stays as written. Only the en dash counts: a hyphen between numbers (phone numbers, dates) is left alone. The admin SEO panel removes the marks before it counts lengths.

Key order in the content JSON follows the order in which Sveltia saves (config.yml field order; for the variable-type `sections` list, the fields of all block types are merged in config order). Booleans that Sveltia writes on save (seo.noindex on home, featured on packages) are stored explicitly as false. With this, a save in the CMS changes only the edited value. Keep the same order when adding keys by hand.

## Blog

- List page: route `blog` (`/blog/`, `/ru/blog/`, `/en/blog/`), content `data/<locale>/blog.json` (schema/blog.ts blogIndexSchema). It is built in a language only when that language has at least one published post (routes.ts isPublished).
- Posts: `data/<locale>/blog/<file>.json`, schema blogPostSchema = the inner-page shape (all blocks, FAQ, related) plus `slug`, `published`, `cover`, `draft` first. The address is `/blog/<slug>/`; the same slug in several languages is one post (hreflang via postAlternates). Drafts are not built. Loader: getBlogPosts(locale) newest first, getBlogPost(locale, slug), blogPostLocales(slug).
- Routes helpers for posts: isPostPublished, postPath, postLocales, isPostIndexable, postAlternates, postLanguageLinks. SeoHead/Base take `page={{ path, alternates, locales }}` for a page that is not a route; Header/Footer/LangSwitch take `languages`.
- JSON-LD: blogIndexJsonLd (CollectionPage + ItemList), blogPostJsonLd (BlogPosting with datePublished, citation from sources blocks, FAQPage). Sitemap and llms.txt list every indexable post.
- Variant B: pages/[...lang]/blog/index.astro, pages/[...lang]/blog/[slug].astro, layouts/BlogPost.astro, components/blog/PostCards.astro. PageHero takes `self` (post breadcrumb) and `published`.
- CMS: one folder collection per language (`blog-he`, `blog-ru`, `blog-en`), file name = `{{fields.slug}}`. The SEO panel maps posts to their files and links "edit" to the right collection.
