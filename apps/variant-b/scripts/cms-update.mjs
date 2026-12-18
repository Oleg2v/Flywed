/**
 * Copies Sveltia CMS from node_modules into public/admin (self-hosted: the admin never depends on a CDN).
 *
 *   pnpm cms:update            copy the installed version
 *
 * To move to a newer Sveltia: pnpm --filter @flywed/variant-b add -D --save-exact @sveltia/cms@<version>,
 * then pnpm cms:update, then open /admin/ locally and check the editor and the previews.
 * Copied: dist/sveltia-cms.js, every dist/chunks/*.js (loaded on demand, relative to the script),
 * the Russian interface strings (locales/ru.json: Sveltia would download them from a CDN otherwise,
 * see public/admin/index.html) and the license. Source maps are left out. The version is written
 * into public/admin/index.html (meta sveltia-version), which keys Sveltia's cache of those strings.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP, PUBLIC_ADMIN } from './lib.mjs';

// The package does not export its package.json: read it from the app's node_modules link.
const pkgDir = join(APP, 'node_modules/@sveltia/cms');
if (!existsSync(join(pkgDir, 'dist/sveltia-cms.js'))) {
  console.error('@sveltia/cms is not installed: run pnpm install first');
  process.exit(1);
}
const { version } = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));
const dist = join(pkgDir, 'dist');

mkdirSync(PUBLIC_ADMIN, { recursive: true });
// The source map is not copied: drop its reference so the browser does not ask for it.
const withoutSourceMap = (code) => code.replace(/\n\/\/# sourceMappingURL=\S+\s*$/, '\n');
writeFileSync(join(PUBLIC_ADMIN, 'sveltia-cms.js'), withoutSourceMap(readFileSync(join(dist, 'sveltia-cms.js'), 'utf8')));

// Chunks: replace the whole folder so files of an older version do not linger.
rmSync(join(PUBLIC_ADMIN, 'chunks'), { recursive: true, force: true });
mkdirSync(join(PUBLIC_ADMIN, 'chunks'));
const chunkDir = join(dist, 'chunks');
const chunks = existsSync(chunkDir) ? readdirSync(chunkDir).filter((f) => f.endsWith('.js')) : [];
for (const f of chunks) writeFileSync(join(PUBLIC_ADMIN, 'chunks', f), withoutSourceMap(readFileSync(join(chunkDir, f), 'utf8')));

// Interface strings served from this site (the list matches LOCAL_UI in public/admin/index.html).
const UI_LOCALES = ['ru'];
mkdirSync(join(PUBLIC_ADMIN, 'locales'), { recursive: true });
for (const l of UI_LOCALES) copyFileSync(join(pkgDir, 'locales', `${l}.json`), join(PUBLIC_ADMIN, 'locales', `${l}.json`));

const indexFile = join(PUBLIC_ADMIN, 'index.html');
const index = readFileSync(indexFile, 'utf8');
const versioned = index.replace(/(<meta name="sveltia-version" content=")[^"]*(")/, `$1${version}$2`);
if (versioned === index && !index.includes(`content="${version}"`)) throw new Error('public/admin/index.html has no <meta name="sveltia-version"> to update');
writeFileSync(indexFile, versioned);

const license = ['LICENSE.txt', 'LICENSE', 'LICENSE.md'].map((f) => join(pkgDir, f)).find(existsSync);
if (license) copyFileSync(license, join(PUBLIC_ADMIN, 'sveltia-cms.LICENSE.txt'));


console.log(`Sveltia CMS ${version} copied to public/admin (sveltia-cms.js, ${chunks.length} chunk${chunks.length === 1 ? '' : 's'}, interface strings: ${UI_LOCALES.join(', ')}, license)`);
