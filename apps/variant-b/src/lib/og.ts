/**
 * Share image of a page (Open Graph / Twitter / JSON-LD primaryImageOfPage) from its seo block:
 * a library photo is cropped to 1200x630 JPEG at build time; a "/path" is used as is (it must be a
 * 1200x630 image in public/); nothing set: the site image /og.jpg.
 */
import { getImage } from 'astro:assets';
import { resolveOgImage, type SeoCopy } from '@flywed/core/content';
import type { Locale } from '@flywed/core/i18n';
import type { OgImageProps } from '../layouts/Base.astro';

const W = 1200;
const H = 630;

export async function ogImageFor(seo: SeoCopy, locale: Locale): Promise<OgImageProps> {
  const r = resolveOgImage(seo, locale);
  if (r.kind === 'photo') {
    const img = await getImage({ src: r.photo.src, width: W, height: H, fit: 'cover', format: 'jpg', quality: 78 });
    return { src: img.src, width: W, height: H, alt: r.alt, type: 'image/jpeg' };
  }
  if (r.kind === 'path') {
    const type = /\.png$/i.test(r.src) ? 'image/png' : /\.webp$/i.test(r.src) ? 'image/webp' : 'image/jpeg';
    return { src: r.src, width: W, height: H, alt: r.alt, type };
  }
  return { src: '/og.jpg', width: W, height: H, alt: r.alt, type: 'image/jpeg' };
}
