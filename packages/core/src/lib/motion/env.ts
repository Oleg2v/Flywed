/** Runtime capability checks. Call only in the browser. */
const mm = (q: string) => typeof window !== 'undefined' && window.matchMedia(q).matches;

export const env = {
  reducedMotion: () => mm('(prefers-reduced-motion: reduce)'),
  finePointer: () => mm('(hover: hover) and (pointer: fine)'),
  narrow: () => mm('(max-width: 767px)'),
  saveData: () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData),
  /** rough low-end heuristic: few cores or little memory */
  lowEnd: () => {
    const n = navigator as Navigator & { deviceMemory?: number };
    return (n.hardwareConcurrency ?? 8) <= 4 || (n.deviceMemory ?? 8) <= 4;
  },
  /** WebGL should only run when it adds value and the device can afford it */
  allowWebGL: () => !env.reducedMotion() && !env.saveData() && !(env.narrow() && env.lowEnd()),
};

/** Run when the browser is idle (or soon after), never blocking first paint. */
export function onIdle(cb: () => void, timeout = 1200): void {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(cb, { timeout });
  else setTimeout(cb, 120);
}

/** Call cb once when el approaches the viewport (lazy init of heavy sections). */
export function whenNear(el: Element, cb: () => void, rootMargin = '60% 0px'): () => void {
  if (!('IntersectionObserver' in window)) {
    cb();
    return () => {};
  }
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        cb();
      }
    },
    { rootMargin },
  );
  io.observe(el);
  return () => io.disconnect();
}

/** Text direction of the document (RTL for Hebrew). Use to mirror x-motion. */
export const dirSign = () => (document.documentElement.dir === 'rtl' ? -1 : 1);
