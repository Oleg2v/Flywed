// PNG + ICO icons from the SVGs written by build-brand.py.  Usage: node tools/brand/rasterize.mjs
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function ico(pngs) {
  // ICO container with embedded PNGs (supported by every current browser and OS).
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(pngs.length, 4);
  const dir = Buffer.alloc(16 * pngs.length);
  let offset = 6 + dir.length;
  pngs.forEach(({ size, buf }, i) => {
    const o = i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, o); dir.writeUInt8(size >= 256 ? 0 : size, o + 1);
    dir.writeUInt8(0, o + 2); dir.writeUInt8(0, o + 3);
    dir.writeUInt16LE(1, o + 4); dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(buf.length, o + 8); dir.writeUInt32LE(offset, o + 12);
    offset += buf.length;
  });
  return Buffer.concat([header, dir, ...pngs.map((p) => p.buf)]);
}

const render = (svg, size) => sharp(svg, { density: 72 * (size / 64) * 4 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

for (const v of ['a', 'b']) {
  const pub = path.join(root, `apps/variant-${v}/public`);
  let fav, app;
  try {
    fav = await readFile(path.join(pub, 'favicon.svg'));
    app = await readFile(path.join(pub, 'brand/app-icon.svg'));
  } catch { console.log(`variant-${v}: no SVGs yet, skipped`); continue; }
  const icoPngs = await Promise.all([16, 32, 48].map(async (size) => ({ size, buf: await render(fav, size) })));
  await writeFile(path.join(pub, 'favicon.ico'), ico(icoPngs));
  await writeFile(path.join(pub, 'apple-touch-icon.png'), await render(app, 180));
  await writeFile(path.join(pub, 'brand/icon-192.png'), await render(app, 192));
  await writeFile(path.join(pub, 'brand/icon-512.png'), await render(app, 512));
  console.log(`variant-${v}: icons written`);
}
