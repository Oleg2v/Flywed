/** Reveal-on-scroll ([data-reveal]) and the highlighter marker ([data-mark]). */
import { env } from '@flywed/core/motion/env';

const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

const reveals = $$('[data-reveal], [data-mark]');
if ('IntersectionObserver' in window && !env.reducedMotion()) {
  const rio = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  reveals.forEach((el) => rio.observe(el));
} else reveals.forEach((el) => el.classList.add('is-in'));
