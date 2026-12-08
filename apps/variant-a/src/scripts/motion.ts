import { initScroll, initCursor, magnetic, env } from '@flywed/core/motion';

export function boot() {
  initScroll({ headerOffset: () => (document.querySelector<HTMLElement>('[data-header]')?.offsetHeight ?? 0) + 8 });
  if (initCursor()) document.documentElement.classList.add('has-cursor');
  magnetic();
  if (env.reducedMotion()) return;
}
