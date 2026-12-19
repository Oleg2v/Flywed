/**
 * Builds public/admin/config.yml (Sveltia CMS) and public/admin/cms-data.js from the content schemas,
 * so the CMS always offers exactly the fields the build validates: every visible text is a field,
 * required/optional, option lists and list sizes come from packages/core/src/content/schema.
 * Labels and hints (Russian) are in cms-labels.mjs; repository, branch and sign-in in cms-settings.mjs.
 *
 *   pnpm cms:config             write both files (lists fields that still need a Russian label)
 *   pnpm check:cms              exit 1 when the files are out of date or a field has no label
 *   node scripts/cms-config.mjs --build
 *                               used by `pnpm build`: writes the files; if the schemas cannot be read,
 *                               it keeps the current files and warns (the admin never blocks a deploy)
 *
 * i18n (one folder per language: data/he, data/ru, data/en):
 * - text is translated (i18n: true);
 * - codes, numbers, flags and photo choices are shared (i18n: duplicate): edited in Hebrew only,
 *   read-only and copied in the other languages. A list holding shared values is shared as a whole:
 *   items are added, removed and reordered in Hebrew, their texts are translated in each language.
 * The output depends only on the schemas, the labels and the package ids, never on the texts,
 * so editing content in the CMS never makes the config out of date.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadCore, readContent, CONTENT_REPO_PATH, PUBLIC_ADMIN } from './lib.mjs';
import { CMS_SETTINGS } from './cms-settings.mjs';
import {
  PAGE_LABELS, FILE_LABELS, LABELS, PATH_LABELS, HINTS, OPTION_LABELS, SUMMARIES, MULTILINE_PATHS, MULTILINE_KEYS, BLOCK_LABELS,
} from './cms-labels.mjs';

const MODE = process.argv.includes('--check') ? 'check' : process.argv.includes('--build') ? 'build' : 'write';
const CONFIG_FILE = join(PUBLIC_ADMIN, 'config.yml');
const DATA_FILE = join(PUBLIC_ADMIN, 'cms-data.js');
/** Uploads from the CMS media library (no field uses them yet; reserved for the blog). */
const MEDIA_FOLDER = 'packages/core/src/photos/uploads';
const MEDIA_PUBLIC = '/photos/uploads';

// ── Rules that belong to the code, not to the labels ────────────────────────────────────────────────

/** Shared values that are strings (ids): copied from Hebrew, never translated. */
const DUPLICATE_PATHS = new Set(['packages:packages.id', 'packages:compare.id']);
/** Flags that each language sets for itself. */
const TRANSLATED_FLAGS = new Set(['seo.noindex']);
/** Read-only even in Hebrew: renaming breaks references (packages cannot be added in the CMS either). */
const READONLY_PATHS = new Set(['packages:packages.id']);
/** Lists whose items are fixed by the code (add/remove would break references). */
const FIXED_LISTS = new Set(['packages:packages']);
/**
 * Lists that each language builds on its own (everything inside is translated, nothing copied):
 * the sections of a page may differ between languages (a section only Russian speakers need).
 */
const PER_LANGUAGE_LISTS = new Set(['sections']);
/** Text ids that must be one of the package ids of packages.json (a select in the CMS). */
const PACKAGE_REFS = new Set(['sections[choices].items.package']);
/** Text with {placeholders}: the CMS checks them before saving (the build checks them again). */
const ANCHOR = '^#[A-Za-z][\\w-]*$';
const ONLY = (allowed) => `(?:[^{}]|\\{(?:${allowed.join('|')})\\})*`;
const MUST = (required) => required.map((r) => `(?=[\\s\\S]*\\{${r}\\})`).join('');
const PATTERNS = {
  'documents.liveTemplate': [`^${MUST(['count'])}${ONLY(['name', 'count'])}$`, 'Нужно {count}; можно {name}. Другие {…} не работают'],
  'documents.message': [`^${MUST(['a', 'b'])}${ONLY(['a', 'b'])}$`, 'Нужны {a} и {b}. Другие {…} не работают'],
  'labels.whatsappMessage': [`^${ONLY(['name', 'price'])}$`, 'Можно только {name} и {price}'],
  href: ['^(#[A-Za-z][\\w-]*|/\\S*|https://\\S+|mailto:\\S+|tel:\\S+)$', '#раздел, /адрес/ или полный адрес https://…'],
  'hero.secondary.href': [ANCHOR, 'Решётка и ID раздела, например #faq'],
  hash: [ANCHOR, 'Решётка и ID раздела, например #faq'],
  fallback: [ANCHOR, 'Решётка и ID раздела главной, например #how'],
  'pageUi.readingTime': [`^${MUST(['min'])}${ONLY(['min'])}$`, 'Нужно {min}. Другие {…} не работают'],
  url: ['^https://\\S+$', 'Полный адрес https://…'],
};
const REGEX_MESSAGES = {
  '^[a-z0-9]+(?:-[a-z0-9]+)*$': 'Латиница в нижнем регистре, цифры и дефисы, например town-hall',
  '^[a-z0-9-]+$': 'Латиница в нижнем регистре, цифры и дефисы',
  '^\\d{4}-\\d{2}-\\d{2}$': 'Дата в формате 2026-12-31',
  '^https:\\/\\/\\S+$': 'Полный адрес https://…',
};
const SINGULAR = {
  items: 'пункт', points: 'пункт', steps: 'шаг', days: 'день', stats: 'цифру', tagline: 'строку', lines: 'строку',
  keywords: 'ключевое слово', nav: 'пункт меню', links: 'ссылку', packages: 'пакет', compare: 'строку', reviews: 'отзыв',
  photos: 'фото', passports: 'паспорт', citizenship: 'вариант', status: 'вариант', sections: 'раздел', groups: 'группу',
  columns: 'столбец', rows: 'строку', cells: 'ячейку', body: 'абзац', pages: 'страницу', facts: 'цифру',
};
const AUTO_SUMMARY = [['value', 'label'], ['when', 'what'], ['title'], ['q'], ['label'], ['name'], ['caption'], ['text'], ['id']];
const SHARED_HINT = 'Общее для всех языков: меняется только в иврите.';

// ── Reading zod 4 schemas ───────────────────────────────────────────────────────────────────────────

const defOf = (s) => s?._zod?.def;
/** Unwrap optional/default/preprocess wrappers: the schema that describes the stored value. */
function inspect(schema) {
  let s = schema;
  let optional = false;
  for (let guard = 0; guard < 20; guard++) {
    const d = defOf(s);
    if (!d) throw new Error('not a zod schema');
    if (d.type === 'optional' || d.type === 'default' || d.type === 'prefault') { optional = true; s = d.innerType; continue; }
    if (d.type === 'nullable' || d.type === 'readonly' || d.type === 'catch') { s = d.innerType; continue; }
    if (d.type === 'lazy') { s = d.getter(); continue; }
    if (d.type === 'pipe') { s = defOf(d.in)?.type === 'transform' ? d.out : d.in; continue; }
    const checks = (d.checks ?? []).map((c) => defOf(c) ?? c._zod?.def ?? {});
    return { schema: s, def: d, type: d.type, optional, checks };
  }
  throw new Error('schema nests too deep');
}
const enumValues = (d) => (d.type === 'enum' ? Object.values(d.entries) : d.type === 'literal' ? [...d.values] : null);
const checkOf = (info, name) => info.checks.find((c) => c.check === name);

// ── Labels ──────────────────────────────────────────────────────────────────────────────────────────

// Paths of block fields carry the block type: "sections[steps].items.title". Lookups try the exact
// path first, then the path without block types ("sections.items.title"), then the key.
const generic = (path) => path.replace(/\[[^\]]+\]/g, '');
const lookup = (table, file, path) => table[`${file}:${path}`] ?? table[path] ?? table[`${file}:${generic(path)}`] ?? table[generic(path)];
const missingLabels = new Set();
function labelFor(file, path, key) {
  const label = lookup(PATH_LABELS, file, path) ?? LABELS[key];
  if (label) return label;
  missingLabels.add(`${file}:${path}`);
  return key.replace(/([a-z])([A-Z])/g, '$1 $2');
}
const hintFor = (file, path) => lookup(HINTS, file, path);
const optionLabel = (path, value) => OPTION_LABELS[path]?.[value] ?? OPTION_LABELS[generic(path)]?.[value] ?? value;

// ── Fields ──────────────────────────────────────────────────────────────────────────────────────────

/** Does this value (or anything inside it) hold a shared (non-translated) value? */
function holdsShared(schema, file, path) {
  const info = inspect(schema);
  const d = info.def;
  if (DUPLICATE_PATHS.has(`${file}:${path}`)) return true;
  if (enumValues(d) || d.type === 'number') return true;
  if (d.type === 'boolean') return !TRANSLATED_FLAGS.has(path);
  if (d.type === 'object') return Object.entries(d.shape).some(([k, v]) => holdsShared(v, file, `${path}.${k}`));
  if (d.type === 'array') return holdsShared(d.element, file, path);
  if (d.type === 'tuple') return d.items.some((it) => holdsShared(it, file, path));
  if (d.type === 'record') return holdsShared(d.valueType, file, `${path}.*`);
  if (d.type === 'union') return unionTypes(d, path).some((t) => t.entries.some(([k, v]) => holdsShared(v, file, `${t.path}.${k}`)));
  return false;
}

/**
 * The variants of a discriminated union of objects (page sections): one CMS "type" each.
 * Returns [{ name, path, entries }] where entries are the object fields without the discriminator.
 */
function unionTypes(d, path) {
  const key = d.discriminator;
  if (!key) throw new Error(`unsupported union at "${path}": only z.discriminatedUnion of objects is supported`);
  return d.options.map((option) => {
    const o = inspect(option);
    const name = enumValues(inspect(o.def.shape[key]).def)?.[0];
    if (o.type !== 'object' || !name) throw new Error(`union at "${path}": every option must be an object with a literal "${key}"`);
    return { name, path: `${path}[${name}]`, entries: Object.entries(o.def.shape).filter(([k]) => k !== key) };
  });
}

function stringWidget(file, path, key, info) {
  const out = { widget: MULTILINE_KEYS.has(key) || MULTILINE_PATHS.has(path) ? 'text' : 'string' };
  const regex = info.checks.find((c) => c.check === 'string_format' && c.pattern);
  const pattern = lookup(PATTERNS, file, path) ?? PATTERNS[key] ?? (regex ? [regex.pattern.source, REGEX_MESSAGES[regex.pattern.source] ?? 'Неверный формат'] : null);
  if (pattern) out.pattern = pattern;
  return out;
}

function selectWidget(ctx, path, values) {
  const same = (list) => values.length === list.length && values.every((v) => list.includes(v));
  const isPhoto = same(ctx.core.PHOTO_KEYS);
  const routes = ctx.core.ROUTE_FILES;
  const isRoute = same(Object.keys(routes));
  const label = (v) => {
    if (isPhoto) return photoOption(ctx, v);
    if (isRoute) return PAGE_LABELS[routes[v]] ?? v;
    return optionLabel(path, v);
  };
  const options = values.map((v) => ({ label: label(v), value: v }));
  return { widget: 'select', options, ...(isPhoto ? { dropdown_threshold: 1 } : {}) };
}
function photoOption(ctx, key) {
  const f = ctx.core.PHOTO_FILES[key];
  return `${key} · ${f.orientation === 'portrait' ? 'вертикальное' : 'горизонтальное'}`;
}

/** Keys of a record (an object whose keys are data): package ids, photo keys. */
function recordKeys(ctx, path, d) {
  const keyValues = enumValues(defOf(d.keyType) ?? {});
  if (keyValues) return keyValues;
  if (ctx.file === 'photos' && path === 'alt') return [...ctx.core.PHOTO_KEYS];
  if (ctx.file === 'packages' && path === 'compare.values') return ctx.packageIds;
  throw new Error(`${ctx.file}: no key list for the record at "${path}" (add one in recordKeys())`);
}

/**
 * One CMS field from a schema node.
 * @param ctx {file, core, packageIds}
 * @param path dotted path without list indices (records: "*")
 * @param parentShared the parent list is shared: subfields must state their own i18n
 */
function field(ctx, name, schema, path, depth) {
  const { file } = ctx;
  const info = inspect(schema);
  const d = info.def;
  const f = { name, label: labelFor(file, path, name) };
  let hint = hintFor(file, path);
  if (info.optional) f.required = false;
  if (READONLY_PATHS.has(`${file}:${path}`)) f.readonly = true;

  // i18n: objects always appear in every language; lists and values are shared when they hold codes,
  // except inside a list each language builds on its own (PER_LANGUAGE_LISTS).
  if (PER_LANGUAGE_LISTS.has(path)) ctx = { ...ctx, perLanguage: true };
  const shared = !ctx.perLanguage && d.type !== 'object' && d.type !== 'record' && holdsShared(schema, file, path);
  if (ctx.i18n) f.i18n = shared ? 'duplicate' : true;
  const leafShared = shared && !['array', 'tuple'].includes(d.type);
  if (leafShared && !hint) hint = SHARED_HINT;

  const values = enumValues(d);
  if (values) {
    Object.assign(f, selectWidget(ctx, path, values));
  } else if (d.type === 'string') {
    if (file !== 'site' && path === 'seo.ogImage') Object.assign(f, selectWidget(ctx, path, [...ctx.core.PHOTO_KEYS]));
    else if (PACKAGE_REFS.has(path)) Object.assign(f, selectWidget(ctx, path, ctx.packageIds));
    else Object.assign(f, stringWidget(file, path, name, info));
  } else if (d.type === 'number') {
    f.widget = 'number';
    const int = info.checks.some((c) => c.check === 'number_format' && /int/.test(c.format ?? ''));
    f.value_type = int ? 'int' : 'float';
    const gt = checkOf(info, 'greater_than');
    const lt = checkOf(info, 'less_than');
    if (gt) f.min = gt.inclusive ? Number(gt.value) : Number(gt.value) + (int ? 1 : 0);
    if (lt) f.max = lt.inclusive ? Number(lt.value) : Number(lt.value) - (int ? 1 : 0);
  } else if (d.type === 'boolean') {
    f.widget = 'boolean';
    f.required = false; // a switch has no empty state: off is a value
  } else if (d.type === 'object') {
    f.widget = 'object';
    if (depth === 0) f.collapsed = name !== 'seo';
    f.fields = Object.entries(d.shape).map(([k, v]) => field(ctx, k, v, `${path}.${k}`, depth + 1));
  } else if (d.type === 'record') {
    f.widget = 'object';
    if (depth === 0) f.collapsed = true;
    f.fields = recordKeys(ctx, path, d).map((k) => {
      const sub = field(ctx, k, d.valueType, `${path}.*`, depth + 1);
      sub.label = ctx.file === 'photos' ? photoOption(ctx, k).replace(' · ', ' — ') : k; // named by its key
      return sub;
    });
    missingLabels.delete(`${file}:${path}.*`);
  } else if (d.type === 'array' || d.type === 'tuple') {
    const element = d.type === 'tuple' ? d.items[0] : d.element;
    const el = inspect(element);
    f.widget = 'list';
    const min = d.type === 'tuple' ? d.items.length : checkOf(info, 'length_equals')?.length ?? checkOf(info, 'min_length')?.minimum;
    const max = d.type === 'tuple' ? d.items.length : checkOf(info, 'length_equals')?.length ?? checkOf(info, 'max_length')?.maximum;
    if (min) f.min = min;
    else f.required = false;
    if (max !== undefined) f.max = max;
    if (SINGULAR[name]) f.label_singular = SINGULAR[name];
    if (FIXED_LISTS.has(`${file}:${path}`)) Object.assign(f, { allow_add: false, allow_remove: false });
    if (el.type === 'object') {
      f.collapsed = true;
      f.fields = Object.entries(el.def.shape).map(([k, v]) => field(ctx, k, v, `${path}.${k}`, depth + 1));
      const summary = lookup(SUMMARIES, file, path) ?? autoSummary(f.fields);
      if (summary) f.summary = summary;
    } else if (el.type === 'union') {
      // Variable types: the editor picks the kind of each item (text, steps, table ...).
      f.collapsed = true;
      f.typeKey = el.def.discriminator;
      f.types = unionTypes(el.def, path).map((t) => {
        if (!BLOCK_LABELS[t.name]) missingLabels.add(`block:${t.name}`);
        const fields = t.entries.map(([k, v]) => field(ctx, k, v, `${t.path}.${k}`, depth + 1));
        const summary = lookup(SUMMARIES, file, t.path) ?? autoSummary(fields);
        // A type has no hint of its own in Sveltia: its hint goes on its main field.
        const typeHint = hintFor(file, t.path);
        const main = fields.find((x) => x.name === 'title') ?? fields[0];
        if (typeHint && main) main.hint = main.hint ? `${typeHint} ${main.hint}` : typeHint;
        return { name: t.name, label: BLOCK_LABELS[t.name] ?? t.name, widget: 'object', ...(summary ? { summary } : {}), fields };
      });
    } else {
      // A list of single values: one input per item.
      const item = field(ctx, 'item', element, path, depth + 1);
      item.label = f.label_singular ?? f.label;
      delete item.hint;
      if (f.i18n === 'duplicate') delete item.i18n; // follows the list
      f.field = item;
    }
  } else {
    throw new Error(`${file}: unsupported schema type "${d.type}" at "${path}" (teach cms-config.mjs field())`);
  }
  if (hint) f.hint = hint;
  // Key order as Sveltia writes it: name, label, widget first (readable YAML), the rest after.
  const { name: n, label, widget, ...rest } = f;
  return { name: n, label, widget: widget ?? 'string', ...rest };
}

function autoSummary(fields) {
  const plain = new Set(fields.filter((x) => x.widget === 'string' || x.widget === 'text' || x.widget === 'select').map((x) => x.name));
  for (const keys of AUTO_SUMMARY) if (keys.every((k) => plain.has(k))) return keys.map((k) => `{{fields.${k}}}`).join(' — ');
  return undefined;
}

function fieldsOf(ctx, schema) {
  const info = inspect(schema);
  if (info.type !== 'object') throw new Error(`${ctx.file}: the top level must be an object`);
  return Object.entries(info.def.shape).map(([k, v]) => field(ctx, k, v, k, 0));
}

// ── The config ──────────────────────────────────────────────────────────────────────────────────────

const BLOG_DESCRIPTION =
  'Статьи блога на этом языке. Адрес статьи (латиницей) задаётся один раз, при создании. Та же статья на другом языке: создайте её в блоге того языка с тем же адресом. Галочка «Черновик» прячет статью с сайта.';

function buildConfig(core) {
  const fileIn = (name) => `${CONTENT_REPO_PATH}/{{locale}}/${name}.json`;
  const base = readContent(core.DEFAULT_LOCALE, 'packages');
  const packageIds = base?.packages?.map((p) => p.id) ?? [];
  const ctxFor = (file, i18n = true) => ({ file, core, packageIds, i18n });

  const pageKeys = Object.keys(core.PAGE_SCHEMAS);
  const pages = {
    name: 'pages',
    label: 'Страницы',
    label_singular: 'страницу',
    icon: 'web',
    description: 'Тексты и SEO каждой страницы на иврите, русском и английском. Адреса страниц заданы в коде и не меняются.',
    i18n: true,
    files: pageKeys.map((key) => ({
      name: key,
      label: PAGE_LABELS[key] ?? key,
      file: fileIn(key),
      format: 'json',
      i18n: true,
      fields: fieldsOf(ctxFor(key), core.PAGE_SCHEMAS[key]),
    })),
  };
  for (const key of pageKeys) if (!PAGE_LABELS[key]) missingLabels.add(`page:${key}`);

  const sharedOrder = ['packages', 'site', 'photos', ...Object.keys(core.SHARED_SCHEMAS).filter((k) => !['packages', 'site', 'photos'].includes(k))];
  const common = {
    name: 'common',
    label: 'Общее: цены, меню, подвал, фото',
    label_singular: 'файл',
    icon: 'tune',
    description: 'Пакеты и цены, тексты шапки и подвала, подписи к фотографиям: общие для всех страниц, на каждом языке.',
    i18n: true,
    editor: { preview: false },
    files: sharedOrder.filter((k) => core.SHARED_SCHEMAS[k]).map((key) => {
      if (!FILE_LABELS[key]) missingLabels.add(`file:${key}`);
      return {
        name: key,
        label: FILE_LABELS[key]?.label ?? key,
        file: fileIn(key),
        format: 'json',
        i18n: true,
        fields: fieldsOf(ctxFor(key), core.SHARED_SCHEMAS[key]),
      };
    }),
  };

  const reviews = {
    name: 'reviews',
    label: 'Отзывы',
    label_singular: 'отзыв',
    icon: 'reviews',
    description: FILE_LABELS.reviews.description,
    editor: { preview: false },
    files: [{
      name: 'reviews',
      label: FILE_LABELS.reviews.label,
      file: `${CONTENT_REPO_PATH}/reviews.json`,
      format: 'json',
      fields: fieldsOf(ctxFor('reviews', false), core.reviewsSchema),
    }],
  };

  // Blog posts: one folder per language (data/<locale>/blog/), one JSON file per post. A post in
  // several languages = the same "slug" (address) in each folder. Not an i18n collection: posts are
  // written per language, and a language's blog appears once it has a published post.
  const blogNames = { he: 'иврит', ru: 'русский', en: 'English' };
  const blog = core.ALL_LOCALES.map((l) => ({
    name: `blog-${l}`,
    label: `Блог: ${blogNames[l] ?? l}`,
    label_singular: 'статью',
    icon: 'article',
    description: BLOG_DESCRIPTION,
    folder: `${CONTENT_REPO_PATH}/${l}/blog`,
    format: 'json',
    extension: 'json',
    create: true,
    delete: true,
    slug: '{{fields.slug}}',
    identifier_field: 'card.title',
    summary: '{{card.title}} · {{published}}',
    sortable_fields: { fields: ['published', 'card.title'], default: { field: 'published', direction: 'descending' } },
    fields: fieldsOf(ctxFor('blog-post', false), core.blogPostSchema),
  }));

  return {
    // Every save is a commit to this branch; Cloudflare Pages builds it (1-2 minutes). A content
    // error stops that build, so the live site stays as it was. Settings: scripts/cms-settings.mjs.
    backend: {
      name: 'github',
      repo: CMS_SETTINGS.repo,
      branch: CMS_SETTINGS.branch,
      base_url: CMS_SETTINGS.authUrl,
      commit_messages: {
        create: 'CMS: create {{collection}} “{{slug}}”',
        update: 'CMS: update {{collection}} “{{slug}}”',
        delete: 'CMS: delete {{collection}} “{{slug}}”',
        uploadMedia: 'CMS: upload “{{path}}”',
        deleteMedia: 'CMS: delete “{{path}}”',
      },
    },
    app_title: 'FlyWed · управление сайтом',
    logo: { src: '/favicon.svg' },
    site_url: CMS_SETTINGS.siteUrl,
    display_url: CMS_SETTINGS.siteUrl,
    media_folder: MEDIA_FOLDER,
    public_folder: MEDIA_PUBLIC,
    media_libraries: {
      default: {
        config: {
          max_file_size: 20 * 1024 * 1024,
          slugify_filename: true,
          // Photos are stored ready for the web: WebP, at most 2400px. The site makes the smaller sizes.
          transformations: { raster_image: { format: 'webp', quality: 85, width: 2400, height: 2400 } },
        },
      },
    },
    i18n: {
      structure: 'multiple_folders',
      locales: [...core.ALL_LOCALES],
      default_locale: core.DEFAULT_LOCALE,
      // A language is switched on per page: a page is published in Russian or English only when its
      // whole translation is saved (the build checks every file), so new pages start in Hebrew only.
      initial_locales: 'default',
    },
    output: { omit_empty_optional_fields: true, json: { indent_style: 'space', indent_size: 2 } },
    slug: { encoding: 'ascii', clean_accents: true },
    collections: [pages, ...blog, common, reviews],
  };
}

/** Data for the preview pane (previews.js) and the panels: languages, page files and their addresses. */
function buildData(core) {
  const routeOf = Object.fromEntries(Object.entries(core.ROUTE_FILES).map(([route, file]) => [file, route]));
  return {
    siteUrl: CMS_SETTINGS.siteUrl,
    domain: core.BRAND.domain,
    defaultLocale: core.DEFAULT_LOCALE,
    locales: Object.fromEntries(core.ALL_LOCALES.map((l) => [l, { prefix: core.LOCALES[l].prefix, dir: core.LOCALES[l].dir, name: core.LOCALES[l].nativeName }])),
    pages: Object.fromEntries(Object.keys(core.PAGE_SCHEMAS).map((file) => {
      const route = routeOf[file];
      const path = route ? Object.fromEntries(core.ALL_LOCALES.map((l) => [l, core.localePath(route, l)])) : null;
      return [file, { label: PAGE_LABELS[file] ?? file, route: route ?? null, path }];
    })),
  };
}

// ── YAML (deterministic, no dependency): strings quoted unless they are plain words or paths ────────
// Large repeated nodes (the field list shared by the inner pages, the photo options) are written once
// with an anchor (&r1) and reused with an alias (*r1): the file stays small and loads fast.

const PLAIN = /^[A-Za-z_\/][\w./{}-]*$/;
const RESERVED = /^(true|false|yes|no|on|off|null|~|y|n)$/i;
function scalar(v) {
  if (typeof v === 'string') return PLAIN.test(v) && !RESERVED.test(v) && !v.includes('{{') ? v : JSON.stringify(v);
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (v === null) return 'null';
  throw new Error(`cannot write ${typeof v} to YAML`);
}
const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);
const REPEAT_MIN = 1500; // characters of JSON: smaller nodes are cheaper to repeat than to alias

function yamlDocument(root) {
  const seen = new Map();
  const count = (v) => {
    if (!v || typeof v !== 'object') return;
    const key = JSON.stringify(v);
    if (key.length >= REPEAT_MIN) seen.set(key, (seen.get(key) ?? 0) + 1);
    for (const child of Object.values(v)) count(child);
  };
  count(root);
  const anchors = new Map(); // key -> anchor name, once written
  const repeated = (v) => {
    if (!v || typeof v !== 'object' || (Array.isArray(v) && !v.length)) return null;
    const key = JSON.stringify(v);
    return key.length >= REPEAT_MIN && seen.get(key) > 1 ? key : null;
  };

  function node(value, indent) {
    const pad = '  '.repeat(indent);
    if (Array.isArray(value)) {
      return value.map((item) => {
        if (isObject(item)) {
          const body = node(item, indent + 1);
          return `${pad}- ${body.slice(pad.length + 2)}`;
        }
        if (Array.isArray(item)) return `${pad}-\n${node(item, indent + 1)}`;
        return `${pad}- ${scalar(item)}\n`;
      }).join('');
    }
    return Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => {
      const key = repeated(v);
      if (key && anchors.has(key)) return `${pad}${k}: *${anchors.get(key)}\n`;
      let tag = '';
      if (key) {
        anchors.set(key, `r${anchors.size + 1}`);
        tag = ` &${anchors.get(key)}`;
      }
      if (Array.isArray(v)) {
        if (!v.length) return `${pad}${k}: []\n`;
        if (!tag && v.every((x) => !isObject(x) && !Array.isArray(x)) && v.length <= 6) return `${pad}${k}: [${v.map(scalar).join(', ')}]\n`;
        return `${pad}${k}:${tag}\n${node(v, indent + 1)}`;
      }
      if (isObject(v)) return Object.keys(v).length ? `${pad}${k}:${tag}\n${node(v, indent + 1)}` : `${pad}${k}: {}\n`;
      return `${pad}${k}: ${scalar(v)}\n`;
    }).join('');
  }
  return node(root, 0);
}

// ── Run ─────────────────────────────────────────────────────────────────────────────────────────────

const HEADER = '# Generated by apps/variant-b/scripts/cms-config.mjs from the content schemas. Do not edit by hand:\n'
  + '# change scripts/cms-labels.mjs (labels) or scripts/cms-settings.mjs (repo, branch, sign-in), then run pnpm cms:config.\n';

async function main() {
  const core = await loadCore();
  const config = buildConfig(core);
  const configText = HEADER + yamlDocument(config);
  const dataText = '// Generated by scripts/cms-config.mjs: what the CMS preview pane (previews.js) needs to know.\n'
    + `window.FLYWED_CMS = ${JSON.stringify(buildData(core), null, 2)};\n`;
  const missing = [...missingLabels].sort();

  if (MODE === 'check') {
    const same = (file, text) => existsSync(file) && readFileSync(file, 'utf8') === text;
    const problems = [];
    if (!same(CONFIG_FILE, configText) || !same(DATA_FILE, dataText)) problems.push('public/admin/config.yml is out of date with the content schemas: run pnpm cms:config and commit the result');
    if (missing.length) problems.push(`fields without a Russian label (add them to scripts/cms-labels.mjs): ${missing.join(', ')}`);
    if (problems.length) {
      console.error(`CMS check failed:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
      process.exit(1);
    }
    console.log('CMS config is up to date');
    return;
  }
  mkdirSync(PUBLIC_ADMIN, { recursive: true });
  writeFileSync(CONFIG_FILE, configText);
  writeFileSync(DATA_FILE, dataText);
  const by = (name) => config.collections.find((c) => c.name === name);
  const pages = by('pages').files.length;
  const blogs = config.collections.filter((c) => c.name.startsWith('blog-')).length;
  console.log(`CMS config: ${pages} page${pages === 1 ? '' : 's'}, ${blogs} blog folders, ${by('common').files.length} shared files, reviews; languages ${config.i18n.locales.join(', ')}`);
  if (missing.length) console.warn(`CMS config: fields without a Russian label (scripts/cms-labels.mjs): ${missing.join(', ')}`);
}

main().catch((error) => {
  if (MODE === 'build') {
    console.warn(`\nCMS config was NOT regenerated (the site build goes on with the current public/admin/config.yml):\n  ${error.stack ?? error}\n`);
    process.exit(0);
  }
  console.error(error);
  process.exit(1);
});
