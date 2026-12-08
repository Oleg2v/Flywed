/**
 * Variant B entry. Small and dependency-free: mobile menu, dock, reveals,
 * the documents builder, packages selection, reviews carousel and the
 * "why" photo stack. GSAP/Lenis motion loads lazily after first paint.
 */
import { env, onIdle } from '@flywed/core/motion/env';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const pad = (n: number) => String(n).padStart(2, '0');
const io = (cb: IntersectionObserverCallback, opts?: IntersectionObserverInit) => new IntersectionObserver(cb, opts);

/* ---------- Header menu + dock ---------- */
const header = $('[data-header]');
const hero = $('[data-hero]');
const dock = $('[data-dock]');
let menuOpen = false;
let pastHero = false;
let atEnd = false;
const syncDock = () => dock?.classList.toggle('is-on', pastHero && !atEnd && !menuOpen);

if ('IntersectionObserver' in window) {
  /* The dock appears once the section after the hero is on screen (or scrolled past) */
  const after = hero?.nextElementSibling;
  if (after) io(([e]) => { pastHero = e.isIntersecting || e.boundingClientRect.top < 0; syncDock(); }).observe(after);
  const seen = new Set<Element>();
  const endIO = io((es) => {
    es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    atEnd = seen.size > 0; syncDock();
  });
  $$('[data-dock-hide]').forEach((el) => endIO.observe(el));
} else dock?.classList.add('is-on');

const toggle = $<HTMLButtonElement>('[data-menu-toggle]');
const nav = $('[data-mobile-nav]');
const label = $('[data-menu-label]');
function setMenu(open: boolean) {
  if (!toggle || !nav) return;
  menuOpen = open;
  toggle.setAttribute('aria-expanded', String(open));
  nav.hidden = !open;
  if (label) label.textContent = open ? label.dataset.close! : label.dataset.open!;
  document.documentElement.classList.toggle('menu-open', open);
  syncDock();
  if (open) $<HTMLAnchorElement>('a', nav)?.focus();
}
toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
nav?.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-menu-link]')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuOpen) { setMenu(false); toggle?.focus(); }
});
header?.querySelector('.hd__logo')?.addEventListener('click', () => setMenu(false));

/* ---------- Reveals + marker ---------- */
const reveals = $$('[data-reveal], [data-mark]');
if ('IntersectionObserver' in window && !env.reducedMotion()) {
  const rio = io((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  reveals.forEach((el) => rio.observe(el));
} else reveals.forEach((el) => el.classList.add('is-in'));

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
      if (changed === p && live) live.textContent = `${names[p] ?? ''}: ${n} מסמכים ברשימה`;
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

/* ---------- Packages: segmented control (mobile) + column selection (desktop) ---------- */
const pk = $('[data-pk]');
if (pk) {
  const cols = $$<HTMLElement>('[data-pk-col]', pk);
  const segs = $$<HTMLButtonElement>('[data-pk-pick]', pk);
  const frame = $('.pk__frame', pk);
  const legend = $('.pk__legend', pk);
  let sel = Math.max(0, cols.findIndex((c) => c.classList.contains('is-on')));
  const place = (i: number) => frame?.style.setProperty('--i', String(i));
  const measure = () => { if (legend) pk.style.setProperty('--lw', `${legend.getBoundingClientRect().width}px`); };
  const select = (i: number, opts: { focus?: boolean; user?: boolean } = {}) => {
    sel = i;
    cols.forEach((c, k) => c.classList.toggle('is-on', k === i));
    segs.forEach((b, k) => { b.setAttribute('aria-checked', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    pk.style.setProperty('--sel', String(i));
    place(i);
    if (opts.focus) segs[i]?.focus();
    if (opts.user) updateDock(cols[i]);
  };
  segs.forEach((b, i) => {
    b.addEventListener('click', () => select(i, { user: true }));
    b.addEventListener('keydown', (e) => {
      const rtl = document.documentElement.dir === 'rtl';
      const step = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1, ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); select(e.key === 'Home' ? 0 : segs.length - 1, { focus: true, user: true }); return; }
      if (step === undefined) return;
      e.preventDefault();
      select((i + step + segs.length) % segs.length, { focus: true, user: true });
    });
  });
  cols.forEach((c, i) => {
    c.addEventListener('click', (e) => { if (!(e.target as Element).closest('a')) select(i, { user: true }); });
    c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') place(i); });
    c.addEventListener('focusin', () => place(i));
  });
  pk.addEventListener('pointerleave', () => place(sel));
  pk.addEventListener('focusout', () => place(sel));
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(pk);
  select(sel);
}

/* Dock follows the chosen package */
function updateDock(col?: HTMLElement) {
  if (!dock || !col) return;
  const name = $('.pk__name', col)?.textContent ?? '';
  // "1,200 €" with a no-break space: in the RTL dock it reads like the other prices (€ on the visual left)
  const amount = $('.pk__price .num', col)?.textContent?.trim() ?? '';
  const cur = $('.pk__cur', col)?.textContent?.trim() ?? '';
  const price = amount ? `${amount} ${cur}`.trim() : '';
  const wa = $<HTMLAnchorElement>('.pk__cta a', col)?.href;
  const n = $('[data-dock-name]', dock);
  const p = $('[data-dock-price]', dock);
  const w = $<HTMLAnchorElement>('[data-dock-wa]', dock);
  if (n) n.textContent = name;
  if (p) p.textContent = price;
  if (w && wa) w.href = wa;
  const link = $<HTMLAnchorElement>('[data-dock-pk]', dock);
  if (link && col.id) link.setAttribute('href', `#${col.id}`);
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
