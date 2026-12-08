import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
const dir = process.argv[2], out = process.argv[3];
const files = fs.readdirSync(dir).filter(f => /\.(webp|jpg)$/.test(f) && !/-1024x68/.test(f)).sort();
const W = 300, H = 300, cols = 7;
const tiles = [];
for (const [i, f] of files.entries()) {
  const buf = await sharp(path.join(dir, f)).resize(W, H, { fit: 'cover' }).toBuffer();
  const label = Buffer.from(`<svg width="${W}" height="26"><rect width="${W}" height="26" fill="black" opacity="0.7"/><text x="6" y="18" font-size="15" fill="white" font-family="sans-serif">${f.slice(0, 2)} ${f.slice(3, 30)}</text></svg>`);
  const tile = await sharp(buf).composite([{ input: label, top: 0, left: 0 }]).toBuffer();
  tiles.push({ input: tile, left: (i % cols) * W, top: Math.floor(i / cols) * H });
}
const rows = Math.ceil(files.length / cols);
await sharp({ create: { width: cols * W, height: rows * H, channels: 3, background: '#222' } }).composite(tiles).jpeg({ quality: 70 }).toFile(out);
console.log(files.length, 'tiles');
