import { initScroll, initCursor, magnetic, env } from '@flywed/core/motion';

/* In-page links should land where a deep link lands: the html scroll-padding-top (header + 12px).
   Lenis already subtracts that scroll-padding itself, so with Lenis the extra offset is 0 (passing the
   header height as well landed sections 80px too low); the native fallback (reduced motion) gets it in full. */
const scrollPad = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;

export function boot() {
  initScroll({ headerOffset: () => (document.documentElement.classList.contains('has-smooth-scroll') ? 0 : scrollPad()) });
  if (initCursor()) document.documentElement.classList.add('has-cursor');
  magnetic();
  if (env.reducedMotion()) return;
}
