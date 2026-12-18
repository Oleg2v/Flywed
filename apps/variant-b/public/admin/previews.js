/* FlyWed CMS: the preview pane beside every page, per language.
   - how the page looks in Google (address, title, description) with length counters;
   - the focus keyword: is it in the SEO title, the description, the H1 and the first paragraph;
   - the other keywords: are they anywhere on the page;
   - how the link looks when shared in WhatsApp;
   - a warning when the page is hidden from Google (noindex);
   - then the page's own texts in order (Hebrew right to left).
   Plain script, no build step: `h` is React.createElement as provided by Sveltia CMS. Page addresses
   come from cms-data.js (scripts/cms-config.mjs), the rules from seo-rules.js, photo addresses from
   site-data.js (written after each build by scripts/admin-panels.mjs). */
(function () {
  var CMS = window.CMS;
  var h = window.h;
  var DATA = window.FLYWED_CMS;
  var SEO = window.FLYWED_SEO;
  if (!CMS || !h || !DATA || !SEO) return;
  var SITE = window.FLYWED_SITE || {};

  CMS.registerPreviewStyle('/admin/fonts.css');
  CMS.registerPreviewStyle('/admin/preview.css');

  var LOCALES = Object.keys(DATA.locales);
  var STATUS_CLASS = { empty: 'bad', short: 'warn', good: 'ok', edge: 'warn', long: 'bad' };
  var MATCH_CLASS = { exact: 'ok', partial: 'warn', none: 'bad' };

  function plain(value) {
    return value && typeof value.toJS === 'function' ? value.toJS() : value;
  }
  /** The language of the previewed file: from its path (data/<locale>/...), else the missing one in i18n. */
  function localeOf(entry) {
    var path = String(entry.get('path') || '');
    var m = path.match(/\/data\/([a-z]{2})\/[^/]+\.json$/);
    if (m && DATA.locales[m[1]]) return m[1];
    var others = Object.keys(plain(entry.get('i18n')) || {});
    var rest = LOCALES.filter(function (l) { return others.indexOf(l) < 0; });
    return rest.length === 1 ? rest[0] : DATA.defaultLocale;
  }
  function pageOf(entry) {
    var path = String(entry.get('path') || '');
    var m = path.match(/\/([^/]+)\.json$/);
    return m && DATA.pages[m[1]] ? m[1] : null;
  }

  /** Every visible string of the page in reading order (ids, links, codes and photo keys left out). */
  var SKIP = ['seo', 'id', 'href', 'hash', 'fallback', 'type', 'photo', 'photos', 'tone', 'package', 'pages', 'url', 'checked', 'updated', 'value', 'citizenship', 'status', 'whatsappMessage', 'message', 'liveTemplate'];
  function texts(value, out, key) {
    if (typeof value === 'string') {
      if (value.trim()) out.push({ key: key, text: value });
    } else if (Array.isArray(value)) {
      value.forEach(function (item) { texts(item, out, key); });
    } else if (value && typeof value === 'object') {
      Object.keys(value).forEach(function (k) {
        if (k.charAt(0) !== '_' && SKIP.indexOf(k) < 0) texts(value[k], out, k);
      });
    }
    return out;
  }

  function addressParts(page, locale) {
    var info = DATA.pages[page];
    var path = info && info.path ? info.path[locale] : '/';
    return { path: path, crumbs: [DATA.domain].concat(path.split('/').filter(Boolean)) };
  }

  function Count(props) {
    var n = String(props.value || '').trim().length;
    var state = SEO.lengthStatus(props.kind, props.value);
    var limit = SEO.LIMITS[props.kind];
    return h('li', { className: 'fw-count fw-' + STATUS_CLASS[state] },
      h('span', { className: 'fw-count__label' }, props.label),
      h('strong', null, n + ' / ' + limit.max),
      h('em', null, SEO.LENGTH_WORDS[state] + (state === 'short' ? ' (от ' + limit.min + ')' : state === 'edge' || state === 'long' ? ' (Google обрежет)' : '')));
  }

  function Check(props) {
    var level = SEO.keywordMatch(props.keyword, props.text);
    return h('li', { className: 'fw-check fw-' + MATCH_CLASS[level] },
      h('span', { className: 'fw-check__mark', 'aria-hidden': 'true' }),
      h('span', null, props.label),
      h('em', null, SEO.MATCH_WORDS[level]));
  }

  function photoUrl(key) {
    if (!key) return null;
    if (/^\//.test(key)) return key;
    return (SITE.photos && SITE.photos[key]) || null;
  }

  function SeoPanel(props) {
    var seo = props.seo;
    var dir = DATA.locales[props.locale].dir;
    var address = addressParts(props.page, props.locale);
    var keyword = (seo.focusKeyword || '').trim();
    var allText = props.all.map(function (t) { return t.text; }).join(' \n ');
    var image = photoUrl(seo.ogImage) || '/og.jpg';
    var others = (seo.keywords || []).filter(function (k) { return k && String(k).trim(); });

    return h('section', { className: 'fw-seo' },
      h('header', { className: 'fw-head' },
        h('span', { className: 'fw-lang' }, DATA.locales[props.locale].name),
        h('a', { className: 'fw-live', href: DATA.siteUrl + address.path, target: '_blank', rel: 'noopener' }, 'Открыть на сайте ' + address.path)),
      seo.noindex ? h('p', { className: 'fw-alert' }, 'Страница скрыта от Google (noindex): её не будет в поиске и в sitemap.xml.') : null,

      h('h2', { className: 'fw-label' }, 'Так страница выглядит в Google'),
      h('div', { className: 'fw-serp', dir: dir, lang: props.locale },
        h('div', { className: 'fw-serp__site' },
          h('span', { className: 'fw-serp__icon', 'aria-hidden': 'true' }, 'F'),
          h('span', { className: 'fw-serp__name' },
            h('strong', null, 'FlyWed'),
            h('span', { dir: 'ltr' }, address.crumbs.join(' › ')))),
        h('div', { className: 'fw-serp__title' }, seo.title || 'Нет SEO-заголовка'),
        h('div', { className: 'fw-serp__desc' }, seo.description || 'Нет описания: Google возьмёт случайный кусок текста страницы.')),
      h('ul', { className: 'fw-counts' },
        h(Count, { label: 'SEO-заголовок', value: seo.title, kind: 'title' }),
        h(Count, { label: 'Описание', value: seo.description, kind: 'description' })),

      h('h2', { className: 'fw-label' }, keyword ? 'Фокусное слово: ' : 'Фокусное слово не задано',
        keyword ? h('bdi', { lang: props.locale }, '«' + keyword + '»') : null),
      keyword ? h('ul', { className: 'fw-checks' },
        h(Check, { label: 'в SEO-заголовке', keyword: keyword, text: seo.title }),
        h(Check, { label: 'в описании', keyword: keyword, text: seo.description }),
        h(Check, { label: 'в H1', keyword: keyword, text: props.h1 }),
        h(Check, { label: 'в первом абзаце', keyword: keyword, text: props.lead })) : null,
      keyword ? h('p', { className: 'fw-note' }, '«Частично» — все слова есть, но в другой форме или порядке. Это нормально, если фраза звучит естественно.') : null,

      others.length ? h('h2', { className: 'fw-label' }, 'Дополнительные слова на странице') : null,
      others.length ? h('ul', { className: 'fw-checks' }, others.map(function (k, i) {
        return h(Check, { key: i, label: h('bdi', { lang: props.locale }, k), keyword: k, text: allText });
      })) : null,

      h('h2', { className: 'fw-label' }, 'Так ссылка выглядит в WhatsApp'),
      h('div', { className: 'fw-share', dir: dir, lang: props.locale },
        h('img', { src: image, alt: seo.ogImageAlt || 'Картинка превью ссылки', loading: 'lazy' }),
        h('div', { className: 'fw-share__body' },
          h('strong', null, seo.title || '—'),
          h('span', null, seo.description || ''),
          h('span', { className: 'fw-share__host', dir: 'ltr' }, DATA.domain))),
      seo.ogImage && !photoUrl(seo.ogImage) ? h('p', { className: 'fw-note' }, 'Фото «' + seo.ogImage + '» появится в превью после следующей сборки сайта.') : null);
  }

  function PagePreview(props) {
    var entry = props.entry;
    var data = plain(entry.get('data')) || {};
    var locale = localeOf(entry);
    var page = pageOf(entry) || 'home';
    var hero = data.hero || {};
    var all = texts(data, [], '');
    var rest = texts(Object.assign({}, data, { hero: null }), [], '');
    return h('div', { className: 'fw-preview' },
      h(SeoPanel, { seo: data.seo || {}, locale: locale, page: page, h1: hero.h1, lead: hero.lead, all: all }),
      h('section', { className: 'fw-page', dir: DATA.locales[locale].dir, lang: locale },
        h('h2', { className: 'fw-label', dir: 'ltr', lang: 'ru' }, 'Тексты страницы'),
        hero.kicker || hero.eyebrow ? h('p', { className: 'fw-kicker' }, hero.kicker || hero.eyebrow) : null,
        hero.h1 ? h('h1', null, hero.h1) : null,
        hero.lead ? h('p', { className: 'fw-lead' }, hero.lead) : null,
        rest.map(function (t, i) {
          return t.key === 'title' || t.key === 'h2'
            ? h('h3', { key: i }, t.text)
            : h('p', { key: i, className: t.key === 'kicker' ? 'fw-kicker' : null }, t.text);
        })));
  }

  Object.keys(DATA.pages).forEach(function (name) { CMS.registerPreviewTemplate(name, PagePreview); });
})();
