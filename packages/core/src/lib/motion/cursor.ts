import { gsap } from 'gsap';
import { env } from './env.ts';

/**
 * Custom cursor follower for desktop. Purely decorative (aria-hidden), the
 * native cursor stays available. Elements can set data-cursor="label" to
 * morph the follower into a labelled bubble (e.g. "WhatsApp", "צפייה").
 * Returns the cursor element or null when not applicable.
 */
export function initCursor(opts: { className?: string } = {}): HTMLElement | null {
  if (!env.finePointer() || env.reducedMotion()) return null;
  const el = document.createElement('div');
  el.className = opts.className ?? 'fw-cursor';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<span class="fw-cursor__dot"></span><span class="fw-cursor__label"></span>';
  document.body.appendChild(el);
  const label = el.querySelector<HTMLElement>('.fw-cursor__label')!;
  gsap.set(el, { xPercent: -50, yPercent: -50, x: -100, y: -100 });
  const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    xTo(e.clientX);
    yTo(e.clientY);
    el.classList.add('is-visible');
  }, { passive: true });
  document.addEventListener('pointerleave', () => el.classList.remove('is-visible'));
  document.addEventListener('pointerover', (e) => {
    const t = (e.target as Element | null)?.closest?.('[data-cursor], a, button, summary, [role="button"]') as HTMLElement | null;
    const text = t?.dataset.cursor ?? '';
    el.classList.toggle('is-hover', Boolean(t));
    el.classList.toggle('has-label', Boolean(text));
    label.textContent = text;
  });
  window.addEventListener('pointerdown', () => el.classList.add('is-down'));
  window.addEventListener('pointerup', () => el.classList.remove('is-down'));
  return el;
}
