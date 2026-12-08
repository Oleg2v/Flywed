import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { env } from './env.ts';

export interface ScrollKit {
  lenis: Lenis | null;
  scrollTo: (target: string | number | HTMLElement, offset?: number) => void;
}

let kit: ScrollKit | null = null;

/**
 * Smooth scrolling (Lenis) driven by the GSAP ticker so ScrollTrigger and
 * Lenis share one RAF. Native scrolling on touch devices and when the user
 * prefers reduced motion. Anchor links keep working (with header offset).
 */
export function initScroll(opts: { headerOffset?: () => number; lerp?: number } = {}): ScrollKit {
  if (kit) return kit;
  gsap.registerPlugin(ScrollTrigger);
  const headerOffset = opts.headerOffset ?? (() => 0);
  let lenis: Lenis | null = null;

  if (!env.reducedMotion()) {
    lenis = new Lenis({
      lerp: opts.lerp ?? 0.11,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: false,
      anchors: false,
      allowNestedScroll: true,
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis!.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    document.documentElement.classList.add('has-smooth-scroll');
  }

  const scrollTo: ScrollKit['scrollTo'] = (target, offset) => {
    const off = -(offset ?? headerOffset());
    if (lenis) {
      lenis.scrollTo(target as never, { offset: off, duration: 1.4 });
      return;
    }
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (typeof el === 'number') window.scrollTo({ top: el + off, behavior: env.reducedMotion() ? 'auto' : 'smooth' });
    else if (el instanceof HTMLElement) {
      const top = el.getBoundingClientRect().top + window.scrollY + off;
      window.scrollTo({ top, behavior: env.reducedMotion() ? 'auto' : 'smooth' });
    }
  };

  // In-page anchors: smooth scroll + move focus for keyboard/screen-reader users.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
    if (!a || a.hasAttribute('data-no-smooth')) return;
    const id = a.getAttribute('href')!;
    if (id.length < 2) return;
    const el = document.getElementById(decodeURIComponent(id.slice(1)));
    if (!el) return;
    e.preventDefault();
    scrollTo(el);
    history.pushState(null, '', id);
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  });

  kit = { lenis, scrollTo };
  return kit;
}

export { gsap, ScrollTrigger };
