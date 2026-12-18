/**
 * Variant B entry. Small and dependency-free: mobile menu, reveals,
 * the documents builder, packages selection, reviews carousel and the
 * "why" photo stack. GSAP/Lenis motion loads lazily after first paint.
 */
import { onIdle } from '@flywed/core/motion/env';
import './ui/menu.ts';
import './ui/reveal.ts';
import './ui/packages.ts';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const pad = (n: number) => String(n).padStart(2, '0');
const io = (cb: IntersectionObserverCallback, opts?: IntersectionObserverInit) => new IntersectionObserver(cb, opts);

/* ---------- Why: sticky photo follows the row in the middle of the screen ---------- */
const why = $('[data-why]');
if (why && 'IntersectionObserver' in window) {
  const items = $$('[data-why-item]', why);
  const imgs = $$('[data-why-img]', why);
  const count = $('[data-why-count]', why);
  const set = (i: number) => {
    items.forEach((el, k) => el.classList.toggle('is-on', k === i));
    imgs.forEach((el, k) => el.classList.toggle('is-on', k === i));
    if (count) count.textContent = pad(i + 1);
  };
  const wio = io((es) => es.forEach((e) => e.isIntersecting && set(Number((e.target as HTMLElement).dataset.whyItem))), { rootMargin: '-42% 0px -52% 0px' });
  items.forEach((el) => wio.observe(el));
  // warm the next photos once the section is near
  const near = io(([e]) => { if (e.isIntersecting) { imgs.forEach((im) => ((im as HTMLImageElement).loading = 'eager')); near.disconnect(); } }, { rootMargin: '50% 0px' });
  near.observe(why);
}

/* ---------- Documents builder ---------- */
const builder = $('[data-builder]');
if (builder) {
  const labels = JSON.parse(builder.dataset.labels || '{}') as Record<string, string>;
  const names = JSON.parse(builder.dataset.names || '[]') as string[];
  const tpl = builder.dataset.tpl || '';
  const liveTpl = builder.dataset.live || '{name}: {count}';
  const send = $<HTMLAnchorElement>('[data-builder-send]', builder);
  const other = $('[data-other]', builder);
  const live = $('[data-doc-live]', builder);
  const forms = $$('[data-pp-form]', builder);
  const state = forms.map((f) => ({
    c: $<HTMLInputElement>('input[data-q="c"]:checked', f)?.value ?? 'il',
    s: $<HTMLInputElement>('input[data-q="s"]:checked', f)?.value ?? 'single',
  }));
  const render = (changed?: number) => {
    forms.forEach((f, p) => {
      const { c, s } = state[p];
      let n = 0;
      $$<HTMLLIElement>('[data-c]', f).forEach((li) => {
        const on = (li.dataset.c === 'any' || li.dataset.c === c) && (li.dataset.s === 'any' || li.dataset.s === s);
        const was = !li.hidden;
        li.hidden = !on;
        li.classList.toggle('is-new', on && !was && changed === p);
        if (on) n++;
      });
      const cnt = $('[data-count]', f);
      if (cnt) cnt.textContent = pad(n);
      if (changed === p && live) live.textContent = liveTpl.replace('{name}', names[p] ?? '').replace('{count}', String(n));
    });
    if (other) other.hidden = !state.some((x) => x.c === 'other');
    if (send && tpl) {
      const d = (x: { c: string; s: string }) => `${labels[x.c]}, ${labels[x.s]}`;
      const url = new URL(send.href);
      url.searchParams.set('text', tpl.replace('{a}', d(state[0])).replace('{b}', d(state[1])));
      send.href = url.toString();
    }
  };
  forms.forEach((f, p) => f.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.dataset.q === 'c' || t.dataset.q === 's') { state[p][t.dataset.q] = t.value; render(p); }
  }));
  render();
}

/* ---------- Reviews carousel ---------- */
const car = $('[data-carousel]');
if (car) {
  const slides = $$('[data-car-slide]', car);
  const prev = $<HTMLButtonElement>('[data-car-prev]', car);
  const next = $<HTMLButtonElement>('[data-car-next]', car);
  const cur = $('[data-car-cur]', car);
  const bar = $('[data-car-bar]', car);
  let i = 0;
  const go = (n: number) => {
    i = (n + slides.length) % slides.length;
    slides.forEach((s, k) => (s.hidden = k !== i));
    if (cur) cur.textContent = pad(i + 1);
    bar?.style.setProperty('--p', String((i + 1) / slides.length));
  };
  if (prev && next && slides.length > 1) {
    prev.hidden = false; next.hidden = false;
    prev.addEventListener('click', () => go(i - 1));
    next.addEventListener('click', () => go(i + 1));
    let x0: number | null = null;
    car.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
    car.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) < 50) return;
      const rtl = document.documentElement.dir === 'rtl';
      go(i + ((dx > 0) === rtl ? 1 : -1));
    });
    go(0);
  }
}

/* ---------- Heavy motion, after first paint ---------- */
if (document.documentElement.classList.contains('mo')) {
  onIdle(() => { import('./motion.ts').then((m) => m.boot()).catch(() => document.documentElement.classList.remove('mo')); }, 900);
} else {
  onIdle(() => { import('./motion.ts').then((m) => m.bootLite()); }, 1500);
}
