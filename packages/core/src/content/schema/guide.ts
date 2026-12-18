/**
 * /guide/ ("how to get married in Cyprus"): the shared inner page (schema/page.ts) plus a
 * day-by-day plan of the trip. The plan is drawn inside the page section whose id is "days"
 * (apps/variant-b/src/components/guide/Timeline.astro, placed by pages/[...lang]/guide.astro).
 *
 *   timeline.stages[]   where the couple is (in Israel before the trip, in Cyprus, back in Israel)
 *     label             stage heading ("בקפריסין: יומיים עד שלושה ימי עבודה")
 *     place?            decorative latin code on the stage ("TLV", "PFO · LCA")
 *     days[]            {when ("יום 1"), title, text}
 *   timeline.note?      honest note under the plan (what is an estimate)
 */
import { z } from 'astro/zod';
import { text, opt, list } from './common.ts';
import { innerPage } from './page.ts';

const day = z.strictObject({ when: text(), title: text(), text: text() });
const stage = z.strictObject({ label: text(), place: opt(text()), days: list(day) });

export const guideSchema = innerPage({
  timeline: z.strictObject({ stages: list(stage), note: opt(text()) }),
});
export type GuideCopy = z.output<typeof guideSchema>;
