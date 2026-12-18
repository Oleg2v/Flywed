/** data/<locale>/photos.json: alt text for every photo of the library, keyed by photo key. */
import { z } from 'astro/zod';
import { PHOTO_KEYS } from '../photos.ts';
import { text } from './common.ts';

export const photosSchema = z
  .strictObject({
    alt: z.record(z.string(), text(), { error: 'expected an object of photo key: alt text' }),
  })
  .superRefine((d, ctx) => {
    const known = PHOTO_KEYS as readonly string[];
    for (const k of Object.keys(d.alt)) {
      if (!known.includes(k)) ctx.addIssue({ code: 'custom', path: ['alt', k], message: 'no such photo in packages/core/src/content/photos.ts' });
    }
    const missing = known.filter((k) => !(k in d.alt));
    if (missing.length) ctx.addIssue({ code: 'custom', path: ['alt'], message: `missing alt text for: ${missing.join(', ')}` });
  });

export type PhotosFile = z.output<typeof photosSchema>;
