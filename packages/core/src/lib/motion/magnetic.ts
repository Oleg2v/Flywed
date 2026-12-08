import { gsap } from 'gsap';
import { env } from './env.ts';

/**
 * Magnetic hover: the element (and an optional inner label) drift toward the
 * pointer. Desktop fine pointers only; no-op for touch and reduced motion.
 */
export function magnetic(root: ParentNode = document, selector = '[data-magnetic]'): void {
  if (!env.finePointer() || env.reducedMotion()) return;
  root.querySelectorAll<HTMLElement>(selector).forEach((el) => {
    const strength = Number(el.dataset.magnetic || 0.35);
    const inner = el.querySelector<HTMLElement>('[data-magnetic-inner]');
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
    const ixTo = inner ? gsap.quickTo(inner, 'x', { duration: 0.6, ease: 'power3.out' }) : null;
    const iyTo = inner ? gsap.quickTo(inner, 'y', { duration: 0.6, ease: 'power3.out' }) : null;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      xTo(dx * strength);
      yTo(dy * strength);
      ixTo?.(dx * strength * 0.35);
      iyTo?.(dy * strength * 0.35);
    });
    el.addEventListener('pointerleave', () => {
      xTo(0); yTo(0); ixTo?.(0); iyTo?.(0);
    });
  });
}
