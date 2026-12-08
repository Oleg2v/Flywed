/**
 * Variant B motion (lazy). Lenis + GSAP ScrollTrigger:
 * - hero: two passports slide into the seam, the certificate unfolds, the apostille lands;
 * - section headings rise line by line (text stays real HTML);
 * - "how" rail fills with air-mail stripes; gallery diptychs close their gap;
 * - final CTA lines rise; magnetic buttons and the desktop cursor.
 */
import { initScroll, initCursor, magnetic, env, gsap, ScrollTrigger, dirSign } from '@flywed/core/motion';
import { SplitText } from 'gsap/SplitText';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

function common() {
  initScroll({ headerOffset: () => ($('[data-header]')?.offsetHeight ?? 0) + 8 });
  if (initCursor()) document.documentElement.classList.add('has-cursor');
  magnetic();
}

/** Reduced motion: smooth anchors, cursor and magnet only (both no-op when reduced). */
export function bootLite() {
  common();
}

/** Hand the main thread back between setup steps so no single task blocks input for long. */
const yieldToMain = () =>
  new Promise<void>((resolve) => {
    const sch = (window as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
    if (sch && sch.yield) sch.yield().then(resolve);
    else setTimeout(resolve, 0);
  });

export async function boot() {
  common();
  document.documentElement.classList.add('mo-live');
  if (env.reducedMotion()) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);

  // hero first: it is on screen; the rest is below the fold
  hero();
  for (const step of [rail, diptychs, ctaLines]) {
    await yieldToMain();
    step();
  }
  for (const el of $$('[data-split]')) {
    await yieldToMain();
    heading(el);
  }

  // fonts can change line breaks; recalc once they are ready
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

/* ---------- Hero: passports -> certificate ---------- */
function hero() {
  const root = $('[data-hero]');
  if (!root) return;
  const stage = $('.stage', root)!;
  const ppA = $('[data-pp="0"]', root)!;
  const ppB = $('[data-pp="1"]', root)!;
  const cert = $('[data-cert]', root)!;
  const seal = $('[data-seal]', root)!;
  const seam = $('[data-seam]', root)!;
  const steps = $$('[data-step]', root);

  const toCenter = (el: HTMLElement, side: 1 | -1) => () => {
    const s = stage.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const gs = gsap.getProperty(el, 'x') as number;
    const cx = s.left + s.width / 2;
    const ex = r.left - gs + r.width / 2;
    // stop a little short of the centre so each passport peeks out from behind the certificate
    return cx - ex + side * Math.min(s.width * 0.2, 112);
  };
  // in RTL passport A sits on the right; its resting spot is right of centre
  const sideA = (dirSign() === -1 ? 1 : -1) as 1 | -1;

  const mm = gsap.matchMedia();
  mm.add({ wide: '(min-width: 981px) and (min-height: 600px)', narrow: '(max-width: 980px), (max-height: 599px)' }, (ctx) => {
    const { wide } = ctx.conditions as { wide: boolean };
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: wide
        ? { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true }
        : { trigger: stage, start: 'top 85%', end: 'bottom 45%', scrub: 0.6, invalidateOnRefresh: true },
    });
    tl.to(ppA, { x: toCenter(ppA, sideA), rotate: -3, scale: 0.9, duration: 0.42, ease: 'power2.inOut' }, 0)
      .to(ppB, { x: toCenter(ppB, -sideA as 1 | -1), rotate: 4, scale: 0.9, duration: 0.42, ease: 'power2.inOut' }, 0.03)
      .to(seam, { scaleY: 0.6, opacity: 0, duration: 0.4 }, 0.14)
      .fromTo(cert, { clipPath: 'inset(0% 50% 0% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.34, ease: 'power2.inOut' }, 0.34)
      .fromTo(cert, { y: 18 }, { y: 0, duration: 0.34, ease: 'power2.out' }, 0.34)
      .to(seal, { opacity: 1, scale: 1, duration: 0.14, ease: 'back.out(2.4)' }, 0.72)
      .to({}, { duration: 0.14 });

    const marks = [0.02, 0.26, 0.5, 0.76];
    const onUpdate = () => {
      const p = tl.progress();
      steps.forEach((s, i) => s.classList.toggle('is-on', p >= marks[i]));
    };
    tl.eventCallback('onUpdate', onUpdate);
    onUpdate();
    return () => { steps.forEach((s) => s.classList.remove('is-on')); };
  });
}

/* ---------- Headings: line reveal ---------- */
function heading(el: HTMLElement) {
  SplitText.create(el, {
    type: 'lines',
    mask: 'lines',
    autoSplit: true,
    onSplit(self) {
      return gsap.from(self.lines, {
        yPercent: 105, duration: 1.05, ease: 'expo.out', stagger: 0.09,
        scrollTrigger: { trigger: el, start: 'top 86%', once: true },
      });
    },
  });
}

/* ---------- How: rail fills with scroll ---------- */
function rail() {
  const list = $('[data-how]');
  const fill = $('[data-how-fill]');
  if (!list || !fill) return;
  gsap.fromTo(fill, { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: list, start: 'top 75%', end: 'bottom 55%', scrub: 0.5 } });
}

/* ---------- Gallery: the two halves of each diptych meet ---------- */
function diptychs() {
  const out = -dirSign(); // first half sits at the inline start
  $$('[data-dip]').forEach((dip) => {
    const a = $('[data-dip-a]', dip);
    const b = $('[data-dip-b]', dip);
    if (!a || !b) return;
    const gap = () => Math.min(window.innerWidth * 0.07, 120);
    const tl = gsap.timeline({ scrollTrigger: { trigger: dip, start: 'top 95%', end: 'center 55%', scrub: 0.7, invalidateOnRefresh: true } });
    tl.fromTo(a, { x: () => out * gap() }, { x: 0, ease: 'power2.out' }, 0)
      .fromTo(b, { x: () => -out * gap() }, { x: 0, ease: 'power2.out' }, 0)
      .fromTo($$('img', dip), { scale: 1.12 }, { scale: 1, ease: 'power1.out' }, 0);
  });
}

/* ---------- Final CTA: display lines rise ---------- */
function ctaLines() {
  const lines = $$('[data-cta-line]');
  if (!lines.length) return;
  lines.forEach((l) => {
    const inner = document.createElement('span');
    inner.style.display = 'block';
    inner.append(...l.childNodes);
    l.style.overflow = 'clip';
    l.append(inner);
  });
  gsap.from(lines.map((l) => l.firstElementChild), {
    yPercent: 104, duration: 1.1, ease: 'expo.out', stagger: 0.12,
    scrollTrigger: { trigger: lines[0], start: 'top 85%', once: true },
  });
}
