/**
 * After `astro build`: the editors' panels, made from the BUILT site (dist), so they show what visitors
 * and Google get, not what the files say.
 *
 *   dist/admin/start/index.html  start page in Russian: what to edit, three steps, every page and language
 *   dist/admin/seo/index.html    SEO report: every built page in every language
 *   dist/admin/fonts.css         the site's own fonts for the CMS and the panels
 *   dist/admin/site-data.js      photo addresses for the CMS previews
 *
 * Pages come from dist (every index.html) and dist/sitemap.xml; content files are matched through the
 * routes in packages/core (i18n/routes.ts). Nothing is listed by hand.
 *
 *   node scripts/admin-panels.mjs           part of `pnpm build`: never fails the build (the site is
 *                                           already built; findings go to the report and the log)
 *   node scripts/admin-panels.mjs --strict  exit 1 when the report has errors
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  loadCore, readContent, CONTENT, builtPages, sitemapPaths, safePath, originOf, textOf, attrs, tags, decode, DIST, PUBLIC_ADMIN,
} from './lib.mjs';
import { PAGE_LABELS, FILE_LABELS } from './cms-labels.mjs';

const STRICT = process.argv.includes('--strict');
const ADMIN = join(DIST, 'admin');

// ── Reading a built page ──────────────────────────────────────────────────────────────────────────

/** Text without bidi control marks (LRM, RLM, isolates): invisible, not counted. */
const unmark = (s) => s.replace(/[\u200e\u200f\u2066-\u2069]/g, '');

function firstMatch(html, re) {
  const m = html.match(re);
  return m ? m[1] : null;
}

/** JSON-LD types of a page: top-level items and @graph items. */
function jsonLdOf(html) {
  const out = { types: [], invalid: 0 };
  for (const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1]);
      const items = [].concat(data).flatMap((d) => (d && d['@graph'] ? d['@graph'] : [d]));
      for (const item of items) for (const t of [].concat(item?.['@type'] ?? [])) out.types.push(String(t));
    } catch {
      out.invalid += 1;
    }
  }
  out.types = [...new Set(out.types)];
  return out;
}

function analyze(page) {
  const html = readFileSync(page.file, 'utf8');
  const headEnd = html.search(/<\/head>/i);
  const head = headEnd > 0 ? html.slice(0, headEnd) : html;
  const body = headEnd > 0 ? html.slice(headEnd) : html;
  const htmlAttrs = attrs(tags(html, 'html')[0] ?? '<html>');
  const metas = tags(head, 'meta').map(attrs);
  const meta = (key, value) => metas.find((m) => (m[key] ?? '').toLowerCase() === value)?.content;
  const links = tags(head, 'link').map(attrs);
  const relHas = (l, r) => (l.rel ?? '').toLowerCase().split(/\s+/).includes(r);
  const main = firstMatch(body, /<main\b[^>]*>([\s\S]*?)<\/main>/i) ?? body;

  const h1s = [...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => textOf(m[1]));
  // First paragraph: the first <p> after the H1 with a real sentence in it.
  const afterH1 = body.slice(Math.max(0, body.search(/<\/h1>/i)));
  const firstParagraph = [...afterH1.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => textOf(m[1])).find((t) => t.length >= 40) ?? '';
  const images = tags(body, 'img').map(attrs);
  const robots = (meta('name', 'robots') ?? '').toLowerCase();

  return {
    ...page,
    lang: htmlAttrs.lang ?? '',
    dir: htmlAttrs.dir ?? '',
    // Without the invisible direction marks that keep Hebrew number ranges left to right (core i18n/bidi.ts):
    // lengths and keyword checks count what readers see, as the editor's own checks do.
    title: unmark(textOf(firstMatch(head, /<title\b[^>]*>([\s\S]*?)<\/title>/i) ?? '')),
    description: unmark(decode(meta('name', 'description') ?? '').trim()),
    noindex: /noindex/.test(robots),
    canonical: links.find((l) => relHas(l, 'canonical'))?.href ?? '',
    alternates: links.filter((l) => relHas(l, 'alternate') && l.hreflang).map((l) => ({ hreflang: l.hreflang, href: l.href })),
    ogImage: meta('property', 'og:image') ?? '',
    h1s,
    firstParagraph,
    imagesTotal: images.length,
    imagesNoAlt: images.filter((i) => !('alt' in i)).map((i) => i.src ?? ''),
    imagesEmptyAlt: images.filter((i) => 'alt' in i && !i.alt.trim() && i['aria-hidden'] !== 'true').map((i) => i.src ?? ''),
    words: textOf(main).split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length,
    jsonLd: jsonLdOf(html),
  };
}

// ── Checks ────────────────────────────────────────────────────────────────────────────────────────

/** Post files of a language: [{ file, slug }] (data/<locale>/blog/*.json, drafts included). */
function blogFiles(locale) {
  const dir = join(CONTENT, locale, 'blog');
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => {
    const file = f.replace(/\.json$/, '');
    try { return { file, slug: JSON.parse(readFileSync(join(dir, f), 'utf8')).slug ?? file }; } catch { return { file, slug: file }; }
  });
}

/** Editor link of a page: its page file, or its post in that language's blog collection. */
function editHref(p) {
  if (p.post) return `/admin/#/collections/blog-${p.locale}/entries/${p.content.slice('blog/'.length)}`;
  return `/admin/#/collections/pages/entries/${p.content}`;
}

function check(core, SEO, pages, sitemap) {
  const byUrl = new Map(pages.map((p) => [p.url, p]));
  const inSitemap = new Set(sitemap.paths);
  const routeOf = new Map();
  for (const route of Object.keys(core.ROUTES)) {
    for (const locale of core.ALL_LOCALES) routeOf.set(core.localePath(route, locale), { route, locale, content: core.ROUTE_FILES[route] });
  }
  // Blog posts: /<prefix>/blog/<slug>/ -> data/<locale>/blog/<file>.json
  for (const locale of core.ALL_LOCALES) {
    for (const { file, slug } of blogFiles(locale)) {
      routeOf.set(core.localePath('blog', locale) + slug + '/', { route: 'blog', locale, content: `blog/${file}`, post: true });
    }
  }
  const indexable = pages.filter((p) => !p.notFound && !p.noindex);
  const dupes = (key) => {
    const seen = new Map();
    for (const p of indexable) if (p[key]) seen.set(p[key], [...(seen.get(p[key]) ?? []), p.url]);
    return seen;
  };
  const titles = dupes('title');
  const descriptions = dupes('description');

  for (const p of pages) {
    const errors = [];
    const warnings = [];
    const notes = [];
    p.errors = errors;
    p.warnings = warnings;
    p.notes = notes;
    p.focusKeyword = '';
    p.keywords = [];
    p.keywordChecks = [];
    Object.assign(p, routeOf.get(p.url) ?? { route: null, locale: null, content: null });
    if (!p.locale) p.locale = core.ALL_LOCALES.find((l) => core.LOCALES[l].htmlLang === p.lang) ?? '';
    p.titleStatus = SEO.lengthStatus('title', p.title);
    p.descriptionStatus = SEO.lengthStatus('description', p.description);

    if (!p.title) errors.push('Нет title (SEO-заголовка).');
    if (p.notFound) {
      if (!p.noindex) warnings.push('Страница 404 должна быть закрыта от индексации (noindex).');
      continue;
    }
    if (!p.description) errors.push('Нет meta description (описания).');
    if (p.titleStatus === 'short') warnings.push(`SEO-заголовок короткий: ${p.title.length} знаков (нужно ${SEO.LIMITS.title.min}–${SEO.LIMITS.title.max}).`);
    if (p.titleStatus === 'long') warnings.push(`SEO-заголовок длинный: ${p.title.length} знаков, Google обрежет (нужно до ${SEO.LIMITS.title.max}).`);
    if (p.titleStatus === 'edge') notes.push(`SEO-заголовок ${p.title.length} знаков: на грани, Google может обрезать.`);
    if (p.descriptionStatus === 'short') warnings.push(`Описание короткое: ${p.description.length} знаков (нужно ${SEO.LIMITS.description.min}–${SEO.LIMITS.description.max}).`);
    if (p.descriptionStatus === 'long') warnings.push(`Описание длинное: ${p.description.length} знаков, Google обрежет (нужно до ${SEO.LIMITS.description.max}).`);
    if (p.descriptionStatus === 'edge') notes.push(`Описание ${p.description.length} знаков: на грани, Google может обрезать.`);
    if (p.h1s.length !== 1) errors.push(p.h1s.length ? `${p.h1s.length} заголовка H1, нужен ровно один.` : 'Нет заголовка H1.');
    if (p.imagesNoAlt.length) errors.push(`Картинки без alt: ${p.imagesNoAlt.length}.`);
    if (p.imagesEmptyAlt.length) warnings.push(`Картинки с пустым alt: ${p.imagesEmptyAlt.length}.`);
    if (p.jsonLd.invalid) errors.push(`Разметка JSON-LD не читается: ${p.jsonLd.invalid} блок(а).`);

    // Language and direction of the page match its address.
    if (p.route) {
      const info = core.LOCALES[p.locale];
      if (p.lang !== info.htmlLang) errors.push(`html lang="${p.lang}", а адрес — версия «${info.nativeName}» (${info.htmlLang}).`);
      if (p.dir !== info.dir) errors.push(`html dir="${p.dir}", нужно "${info.dir}".`);
    } else {
      notes.push('Страница не найдена в маршрутах (packages/core/src/i18n/routes.ts): проверки ключевого слова пропущены.');
    }

    // Focus keyword, as Google reads the built page.
    const seo = p.content ? readContent(p.locale, p.content)?.seo : null;
    p.focusKeyword = (seo?.focusKeyword ?? '').trim();
    p.keywords = (seo?.keywords ?? []).filter((k) => typeof k === 'string' && k.trim());
    p.keywordChecks = p.focusKeyword
      ? [
        ['SEO-заголовок', SEO.keywordMatch(p.focusKeyword, p.title)],
        ['описание', SEO.keywordMatch(p.focusKeyword, p.description)],
        ['H1', SEO.keywordMatch(p.focusKeyword, p.h1s[0] ?? '')],
        ['первый абзац', SEO.keywordMatch(p.focusKeyword, p.firstParagraph)],
      ]
      : [];
    if (p.content && !p.focusKeyword && !p.noindex) warnings.push('Не задано фокусное ключевое слово.');
    for (const [where, level] of p.keywordChecks) {
      if (level === 'none') warnings.push(`Фокусного слова нет: ${where}.`);
      if (level === 'partial') notes.push(`Фокусное слово частично (другая форма или порядок): ${where}.`);
    }

    if (p.noindex) {
      notes.push('Страница скрыта от Google (noindex).');
      if (inSitemap.has(p.url)) errors.push('Страница скрыта от Google (noindex), но есть в sitemap.xml.');
      continue;
    }

    // Indexable pages only from here.
    if (!p.canonical) errors.push('Нет canonical.');
    else if (safePath(p.canonical) !== p.url) errors.push(`canonical ведёт на другой адрес: ${p.canonical}.`);
    if (!p.jsonLd.types.length && !p.jsonLd.invalid) warnings.push('Нет разметки JSON-LD.');
    if (!p.ogImage) warnings.push('Нет картинки для превью ссылки (og:image).');
    // the blog list grows with its posts: short is normal there
    if (p.words < 300 && !(p.route === 'blog' && !p.post)) warnings.push(`Мало текста: ${p.words} слов (лучше от 300).`);
    if (sitemap.exists && !inSitemap.has(p.url)) warnings.push('Страницы нет в sitemap.xml.');
    if ((titles.get(p.title) ?? []).length > 1) warnings.push(`Такой же SEO-заголовок у: ${titles.get(p.title).filter((u) => u !== p.url).join(', ')}.`);
    if ((descriptions.get(p.description) ?? []).length > 1) warnings.push(`Такое же описание у: ${descriptions.get(p.description).filter((u) => u !== p.url).join(', ')}.`);

    // hreflang: every version lists every other, each one exists, answers back and is in its language.
    if (p.alternates.length) {
      if (!p.alternates.some((a) => safePath(a.href) === p.url)) warnings.push('hreflang не содержит ссылку на саму страницу.');
      if (!p.alternates.some((a) => a.hreflang === 'x-default')) warnings.push('Нет hreflang="x-default".');
      for (const a of p.alternates) {
        if (a.hreflang === 'x-default') continue;
        const target = byUrl.get(safePath(a.href));
        if (!target) { errors.push(`hreflang ${a.hreflang} ведёт на несобранную страницу ${safePath(a.href)}.`); continue; }
        if (target.url === p.url) continue;
        if (!target.lang.toLowerCase().startsWith(a.hreflang.toLowerCase().split('-')[0])) errors.push(`hreflang ${a.hreflang} ведёт на страницу с lang="${target.lang}" (${target.url}).`);
        if (!target.alternates.some((b) => safePath(b.href) === p.url)) errors.push(`hreflang не взаимный: ${target.url} не ссылается обратно.`);
      }
    }
  }
}

function siteChecks(pages, sitemap) {
  const errors = [];
  const warnings = [];
  const built = new Set(pages.map((p) => p.url));
  if (!sitemap.exists) errors.push('Нет sitemap.xml.');
  for (const path of sitemap.paths) {
    if (path.startsWith('/admin')) errors.push(`Админка в sitemap.xml: ${path}.`);
    else if (!built.has(path)) errors.push(`В sitemap.xml адрес, которого нет на сайте: ${path}.`);
  }
  const robots = existsSync(join(DIST, 'robots.txt')) ? readFileSync(join(DIST, 'robots.txt'), 'utf8') : '';
  if (!robots) errors.push('Нет robots.txt.');
  else if (!/^Disallow:\s*\/admin\/\s*$/m.test(robots)) errors.push('robots.txt не закрывает /admin/.');
  const indexable = pages.filter((p) => !p.notFound && !p.noindex);
  if (!indexable.length) warnings.push('Нет ни одной открытой для Google страницы.');
  return { errors, warnings };
}

// ── Assets for the CMS: fonts and photos ──────────────────────────────────────────────────────────

/** The site's @font-face rules under stable names: "FW Sans" and "FW Mono". */
function fontsCss() {
  const html = readFileSync(join(DIST, 'index.html'), 'utf8');
  const out = [];
  for (const m of html.matchAll(/@font-face\s*\{[^}]*\}/g)) {
    const rule = m[0];
    const family = firstMatch(rule, /font-family:\s*"([^"]+)"/);
    if (!family || /fallback/i.test(family) || !/url\(/.test(rule)) continue;
    if (/^FW Sans-/.test(family)) out.push(rule.replace(`"${family}"`, '"FW Sans"'));
    else if (/^IBM Plex Mono-/.test(family)) out.push(rule.replace(`"${family}"`, '"FW Mono"'));
  }
  return `/* The site's fonts, from the built homepage (scripts/admin-panels.mjs). */\n${out.join('\n')}\n`;
}

/** Photo key -> an address of that photo on the built site (about 860px wide), for the CMS previews. */
function photoUrls(core, pages) {
  const widths = new Map();
  for (const p of pages) {
    const html = readFileSync(p.file, 'utf8');
    for (const m of html.matchAll(/srcset="([^"]+)"/g)) {
      for (const part of decode(m[1]).split(',')) {
        const [url, w] = part.trim().split(/\s+/);
        if (url && /w$/.test(w ?? '')) widths.set(url, parseInt(w, 10));
      }
    }
  }
  const astro = existsSync(join(DIST, '_astro')) ? readdirSync(join(DIST, '_astro')) : [];
  const out = {};
  for (const key of core.PHOTO_KEYS) {
    const src = String(core.PHOTO_FILES[key].src?.src ?? '');
    const base = src.split('/').pop().replace(/\.[^.]+$/, '');
    if (!base) continue;
    const prefix = `/_astro/${base}.`;
    const sized = [...widths].filter(([u]) => u.startsWith(prefix) && /\.(webp|jpe?g)$/.test(u)).sort((a, b) => Math.abs(a[1] - 860) - Math.abs(b[1] - 860));
    if (sized.length) out[key] = sized[0][0];
    else {
      const file = astro.find((f) => f.startsWith(`${base}.`) && /\.(webp|jpe?g|png)$/.test(f));
      if (file) out[key] = `/_astro/${file}`;
    }
  }
  return out;
}

// ── HTML ──────────────────────────────────────────────────────────────────────────────────────────

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const STATUS_CLASS = { empty: 'bad', short: 'warn', good: 'ok', edge: 'warn', long: 'bad' };
const MATCH_CLASS = { exact: 'ok', partial: 'warn', none: 'bad' };

function shell({ title, active, body, script = '' }) {
  const nav = [['/admin/', 'Редактор'], ['/admin/start/', 'Начало'], ['/admin/seo/', 'SEO-отчёт']]
    .map(([href, label]) => `<a href="${href}"${href === active ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  return `<!doctype html>
<html lang="ru" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)} · FlyWed</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/admin/fonts.css">
<link rel="stylesheet" href="/admin/panel.css">
</head>
<body>
<header class="bar">
  <a class="bar__brand" href="/admin/start/"><img src="/brand/logo-dark.svg" alt="FlyWed" width="89" height="28"><span>управление сайтом</span></a>
  <nav class="bar__nav" aria-label="Разделы админки">${nav}</nav>
</header>
<main id="main">
${body}
</main>
${script}
</body>
</html>
`;
}

function builtLine(info) {
  const when = new Date(info.builtAt).toLocaleString('ru-RU', { timeZone: 'Asia/Jerusalem', dateStyle: 'long', timeStyle: 'short' });
  return `Собрано ${esc(when)} (время Израиля)${info.commit ? `, версия ${esc(info.commit.slice(0, 7))}` : ''}.`;
}

function startPage(core, pages, report, info) {
  const builtUrls = new Set(pages.map((p) => p.url));
  const fileKeys = Object.keys(core.PAGE_SCHEMAS);
  const routeOfFile = Object.fromEntries(Object.entries(core.ROUTE_FILES).map(([r, f]) => [f, r]));
  const cards = fileKeys.map((file) => {
    const route = routeOfFile[file];
    const langs = core.ALL_LOCALES.map((l) => {
      const url = route ? core.localePath(route, l) : null;
      const live = url && builtUrls.has(url);
      const hasFile = Boolean(readContent(l, file));
      const missing = l === core.DEFAULT_LOCALE ? 'текста ещё нет' : 'ещё не переведена';
      const state = live ? `<a href="${esc(url)}">на сайте</a>` : hasFile ? 'текст есть, на сайте пока нет' : missing;
      return `<li class="lang lang--${live ? 'live' : 'off'}"><span class="lang__code">${esc(core.LOCALES[l].short)}</span><span>${state}</span></li>`;
    }).join('');
    return `<li class="card">
  <h3>${esc(PAGE_LABELS[file] ?? file)}</h3>
  <p class="card__path" dir="ltr">${esc(route ? core.localePath(route, core.DEFAULT_LOCALE) : file)}</p>
  <ul class="langs">${langs}</ul>
  <a class="btn" href="/admin/#/collections/pages/entries/${esc(file)}">Изменить</a>
</li>`;
  }).join('\n');

  const sharedOrder = ['packages', 'site', 'photos'];
  const shared = [...sharedOrder.map((k) => ['common', k]), ['reviews', 'reviews']].map(([collection, key]) => `<li class="card card--small">
  <h3>${esc(FILE_LABELS[key]?.label ?? key)}</h3>
  <p>${esc(FILE_LABELS[key]?.description ?? '')}</p>
  <a class="btn btn--quiet" href="/admin/#/collections/${collection}/entries/${key}">Изменить</a>
</li>`).join('\n');

  const body = `
<section class="intro">
  <p class="kicker">FlyWed · управление сайтом</p>
  <h1>Что обновим сегодня?</h1>
  <p class="lead">Тексты, заголовки и SEO каждой страницы на иврите, русском и английском. Изменения публикуются сами, без разработчика.</p>
</section>

<ol class="steps">
  <li><strong>Измените</strong><span>Откройте страницу ниже. Слева поля, справа превью: как страница выглядит в Google и в WhatsApp, и есть ли в ней фокусное слово. Язык переключается вверху редактора.</span></li>
  <li><strong>Сохраните</strong><span>Кнопка «Сохранить» отправляет изменение в репозиторий сайта (GitHub). Каждое сохранение можно отменить: история хранится вся.</span></li>
  <li><strong>Через 1–2 минуты — на сайте</strong><span>Сайт пересобирается сам. Если в тексте ошибка (например, пустое обязательное поле), сборка остановится и останется прежняя версия сайта: ничего не сломается.</span></li>
</ol>

<section class="block">
  <div class="block__head"><h2>Страницы</h2><p>Адреса страниц заданы в коде и не меняются: от них зависят ссылки из Google и связи между языками (hreflang).</p></div>
  <ul class="cards">${cards}</ul>
</section>

<section class="block">
  <div class="block__head"><h2>Общее для всех страниц</h2><p>Цены и состав пакетов, меню и подвал, описания фотографий, отзывы.</p></div>
  <ul class="cards">${shared}</ul>
</section>

<section class="block seo-teaser">
  <div class="block__head"><h2>SEO-отчёт</h2><p>Проверка каждой собранной страницы на каждом языке: длина заголовка и описания, фокусное слово, H1, hreflang, canonical, alt у картинок.</p></div>
  <p class="totals"><span class="pill pill--bad">Ошибки: ${report.errors}</span> <span class="pill pill--warn">Замечания: ${report.warnings}</span> <span class="pill pill--ok">Без замечаний: ${report.clean} из ${report.pages}</span></p>
  <a class="btn" href="/admin/seo/">Открыть SEO-отчёт</a>
</section>

<section class="block rules">
  <div class="block__head"><h2>Важно</h2></div>
  <ul>
    <li>Цены и состав пакетов не меняйте без согласования с клиентом.</li>
    <li>Номера WhatsApp и Instagram меняются только в коде (через разработчика).</li>
    <li>Отзывы публикуются дословно, ничего не дописывайте и не «улучшайте».</li>
    <li>Факты, цифры и сроки — только проверенные. Ничего не придумывать.</li>
    <li>ID разделов и вопросов (латиницей) у существующих блоков не меняйте: на них ведут ссылки.</li>
  </ul>
  <p class="muted">Подробная инструкция: docs/CMS.md в репозитории.</p>
</section>

<p class="muted foot">${builtLine(info)}</p>`;
  return shell({ title: 'Начало', active: '/admin/start/', body });
}

function serp(p, domain) {
  const crumbs = [domain, ...p.url.split('/').filter(Boolean)].join(' › ');
  return `<div class="serp" dir="${esc(p.dir || 'auto')}" lang="${esc(p.lang)}">
  <div class="serp__site"><span class="serp__icon" aria-hidden="true">F</span><span class="serp__name"><strong>FlyWed</strong><span dir="ltr">${esc(crumbs)}</span></span></div>
  <div class="serp__title">${esc(p.title || 'Нет SEO-заголовка')}</div>
  <div class="serp__desc">${esc(p.description || 'Нет описания')}</div>
</div>`;
}

function count(label, text, status, limit, words) {
  return `<li class="count count--${STATUS_CLASS[status]}"><span>${label}</span><strong>${text.length} / ${limit.max}</strong><em>${words[status]}</em></li>`;
}

function seoRow(p, SEO, domain) {
  const level = p.errors.length ? 'error' : p.warnings.length ? 'warn' : 'ok';
  const pill = level === 'error' ? `<span class="pill pill--bad">Ошибки: ${p.errors.length}</span>` : level === 'warn' ? `<span class="pill pill--warn">Замечания: ${p.warnings.length}</span>` : '<span class="pill pill--ok">Всё хорошо</span>';
  const issues = [...p.errors.map((t) => ['bad', t]), ...p.warnings.map((t) => ['warn', t]), ...p.notes.map((t) => ['note', t])]
    .map(([c, t]) => `<li class="issue issue--${c}">${esc(t)}</li>`).join('');
  const kw = p.focusKeyword
    ? `<div class="kw"><p class="kw__title">Фокусное слово: <bdi lang="${esc(p.lang)}">«${esc(p.focusKeyword)}»</bdi></p><ul class="checks">${p.keywordChecks.map(([where, lvl]) => `<li class="check check--${MATCH_CLASS[lvl]}"><span>${esc(where)}</span><em>${SEO.MATCH_WORDS[lvl]}</em></li>`).join('')}</ul></div>`
    : '';
  const others = p.keywords.length
    ? `<p class="muted small">Дополнительные слова: ${p.keywords.map((k) => `<bdi lang="${esc(p.lang)}">${esc(k)}</bdi>`).join(', ')}</p>`
    : '';
  const edit = p.content ? `<a href="${esc(editHref(p))}">Изменить в редакторе</a>` : '';
  const facts = [
    ['H1', p.h1s.length ? p.h1s.map((t) => `<bdi lang="${esc(p.lang)}">${esc(t)}</bdi>`).join(' / ') : '—'],
    ['Первый абзац', p.firstParagraph ? `<bdi lang="${esc(p.lang)}">${esc(p.firstParagraph.slice(0, 220))}${p.firstParagraph.length > 220 ? '…' : ''}</bdi>` : '—'],
    ['Слов на странице', String(p.words)],
    ['Картинки', `${p.imagesTotal}, без alt: ${p.imagesNoAlt.length}, с пустым alt: ${p.imagesEmptyAlt.length}`],
    ['JSON-LD', esc(p.jsonLd.types.join(', ') || '—')],
    ['canonical', `<span dir="ltr">${esc(p.canonical || '—')}</span>`],
    ['hreflang', p.alternates.length ? p.alternates.map((a) => `<span dir="ltr">${esc(a.hreflang)} → ${esc(safePath(a.href))}</span>`).join('<br>') : '—'],
    ['Индексация', p.noindex ? 'скрыта от Google (noindex)' : 'открыта'],
  ].map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('');
  const search = [p.url, p.title, p.description, p.focusKeyword, p.content].join(' ').toLowerCase();
  return `<article class="row" data-level="${level}" data-lang="${esc(p.locale || 'other')}" data-search="${esc(search)}">
  <header class="row__head">
    <span class="lang-badge">${esc((p.locale || p.lang || '?').toUpperCase())}</span>
    <a class="row__url" href="${esc(p.url)}" dir="ltr">${esc(p.url)}</a>
    <span class="row__name">${esc(p.post ? 'Статья блога' : p.content ? PAGE_LABELS[p.content] ?? p.content : p.notFound ? 'Страница 404' : '')}</span>
    ${pill}
  </header>
  <div class="row__body">
    <div class="row__google">
      ${serp(p, p.domain)}
      <ul class="counts">${count('SEO-заголовок', p.title, p.titleStatus, SEO.LIMITS.title, SEO.LENGTH_WORDS)}${p.notFound ? '' : count('Описание', p.description, p.descriptionStatus, SEO.LIMITS.description, SEO.LENGTH_WORDS)}</ul>
      ${kw}${others}
    </div>
    <div class="row__issues">
      ${issues ? `<ul class="issues">${issues}</ul>` : '<p class="muted">Замечаний нет.</p>'}
      <details><summary>Подробности</summary><table class="facts">${facts}</table></details>
      <p class="row__links">${edit}</p>
    </div>
  </div>
</article>`;
}

function seoPage(core, SEO, pages, site, report, info) {
  const langs = core.ALL_LOCALES.map((l) => `<option value="${l}">${esc(core.LOCALES[l].nativeName)}</option>`).join('');
  const siteIssues = [...site.errors.map((t) => ['bad', t]), ...site.warnings.map((t) => ['warn', t])];
  const body = `
<section class="intro">
  <p class="kicker">FlyWed · SEO-отчёт</p>
  <h1>Как Google видит каждую страницу</h1>
  <p class="lead">Проверено по собранному сайту: ${report.pages} ${plural(report.pages, 'страница', 'страницы', 'страниц')} на ${report.languages} ${plural(report.languages, 'языке', 'языках', 'языках')}. ${builtLine(info)}</p>
  <p class="totals"><span class="pill pill--bad">Ошибки: ${report.errors}</span> <span class="pill pill--warn">Замечания: ${report.warnings}</span> <span class="pill pill--ok">Без замечаний: ${report.clean} из ${report.pages}</span></p>
</section>

<details class="legend">
  <summary>Что проверяется и как читать отчёт</summary>
  <ul>
    <li><strong>SEO-заголовок</strong> (title): ${SEO.LIMITS.title.min}–${SEO.LIMITS.title.max} знаков. До ${SEO.LIMITS.title.hard} — «на грани», дальше Google обрежет.</li>
    <li><strong>Описание</strong> (meta description): ${SEO.LIMITS.description.min}–${SEO.LIMITS.description.max} знаков. До ${SEO.LIMITS.description.hard} — «на грани».</li>
    <li><strong>Фокусное слово</strong> ищется в SEO-заголовке, описании, H1 и первом абзаце. «Есть» — фраза целиком (с приставками иврита ב, ל, ה…); «частично» — все слова есть, но в другой форме или порядке; «нет» — стоит добавить.</li>
    <li><strong>H1</strong> — ровно один на странице. <strong>alt</strong> — у каждой картинки. <strong>canonical</strong> — на саму страницу.</li>
    <li><strong>hreflang</strong> — версии на других языках ссылаются друг на друга, и каждая открыта в своём языке.</li>
    <li><strong>Дубли</strong> — одинаковые заголовки или описания у разных страниц. <strong>Мало текста</strong> — меньше 300 слов.</li>
    <li>Ошибки и замечания не мешают публикации: сайт собирается, отчёт показывает, что улучшить.</li>
  </ul>
</details>

${siteIssues.length ? `<section class="site-issues"><h2>Сайт целиком</h2><ul class="issues">${siteIssues.map(([c, t]) => `<li class="issue issue--${c}">${esc(t)}</li>`).join('')}</ul></section>` : ''}

<form class="filters" role="search" onsubmit="return false">
  <fieldset class="filters__level">
    <legend class="sr-only">Показать</legend>
    <label><input type="radio" name="level" value="all" checked> Все</label>
    <label><input type="radio" name="level" value="error"> Ошибки</label>
    <label><input type="radio" name="level" value="warn"> Замечания</label>
    <label><input type="radio" name="level" value="ok"> Без замечаний</label>
  </fieldset>
  <label class="filters__lang">Язык <select name="lang"><option value="all">все</option>${langs}</select></label>
  <label class="filters__search">Поиск <input type="search" name="q" placeholder="адрес, заголовок, слово" autocomplete="off"></label>
  <p class="filters__count" aria-live="polite"></p>
</form>

<div class="rows">
${pages.map((p) => seoRow(p, SEO, p.domain)).join('\n')}
</div>
<p class="empty" hidden>Ничего не найдено.</p>`;

  const script = `<script>
(function () {
  var form = document.querySelector('.filters');
  var rows = [].slice.call(document.querySelectorAll('.row'));
  var count = document.querySelector('.filters__count');
  var empty = document.querySelector('.empty');
  function apply() {
    var level = form.querySelector('input[name=level]:checked').value;
    var lang = form.lang.value;
    var q = form.q.value.trim().toLowerCase();
    var shown = 0;
    rows.forEach(function (row) {
      var ok = (level === 'all' || row.dataset.level === level) && (lang === 'all' || row.dataset.lang === lang) && (!q || row.dataset.search.indexOf(q) >= 0);
      row.hidden = !ok;
      if (ok) shown++;
    });
    count.textContent = 'Показано: ' + shown + ' из ' + rows.length;
    empty.hidden = shown > 0;
  }
  form.addEventListener('input', apply);
  form.addEventListener('change', apply);
  apply();
})();
</script>`;
  return shell({ title: 'SEO-отчёт', active: '/admin/seo/', body, script });
}

function plural(n, one, few, many) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

// ── Run ───────────────────────────────────────────────────────────────────────────────────────────

async function main() {
  if (!existsSync(join(DIST, 'index.html'))) throw new Error('dist/index.html not found: run astro build first');
  const core = await loadCore();
  await import(pathToFileURL(join(PUBLIC_ADMIN, 'seo-rules.js')).href);
  const SEO = globalThis.FLYWED_SEO;

  const pages = builtPages().map(analyze);
  const sitemap = sitemapPaths();
  for (const p of pages) p.domain = core.BRAND.domain;
  check(core, SEO, pages, sitemap);
  const site = siteChecks(pages, sitemap);
  // Order: by language (he, ru, en), then by address.
  const order = (p) => (core.ALL_LOCALES.indexOf(p.locale) + 1 || 9) * 1000 + (p.notFound ? 999 : 0);
  pages.sort((a, b) => order(a) - order(b) || a.url.localeCompare(b.url));

  const report = {
    pages: pages.length,
    languages: new Set(pages.map((p) => p.locale).filter(Boolean)).size,
    errors: pages.reduce((n, p) => n + p.errors.length, 0) + site.errors.length,
    warnings: pages.reduce((n, p) => n + p.warnings.length, 0) + site.warnings.length,
    clean: pages.filter((p) => !p.errors.length && !p.warnings.length).length,
  };
  const info = { builtAt: new Date().toISOString(), commit: process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || '' };

  mkdirSync(join(ADMIN, 'start'), { recursive: true });
  mkdirSync(join(ADMIN, 'seo'), { recursive: true });
  writeFileSync(join(ADMIN, 'start/index.html'), startPage(core, pages, report, info));
  writeFileSync(join(ADMIN, 'seo/index.html'), seoPage(core, SEO, pages, site, report, info));
  writeFileSync(join(ADMIN, 'fonts.css'), fontsCss());
  const siteData = { builtAt: info.builtAt, commit: info.commit, photos: photoUrls(core, pages) };
  writeFileSync(join(ADMIN, 'site-data.js'), `// Written by scripts/admin-panels.mjs after the build: photo addresses for the CMS previews.\nwindow.FLYWED_SITE = ${JSON.stringify(siteData)};\n`);

  console.log(`Admin panels: ${report.pages} pages checked, ${report.errors} errors, ${report.warnings} warnings -> /admin/seo/ (start page: /admin/start/)`);
  for (const p of pages) for (const e of p.errors) console.log(`  error ${p.url}: ${e}`);
  for (const e of site.errors) console.log(`  error (site): ${e}`);
  if (STRICT && report.errors) process.exit(1);
}

main().catch((error) => {
  console.warn(`\nAdmin panels were NOT generated (the site itself is built and fine):\n  ${error.stack ?? error}\n`);
  process.exit(STRICT ? 1 : 0);
});
