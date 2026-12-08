/**
 * Variant A entry. Tiny and dependency-free: header state, mobile menu,
 * names on the boarding pass, reveals, packages tabs. Heavy motion (GSAP,
 * Lenis, story scenes) loads lazily after first paint.
 */
import { env, onIdle, whenNear } from '@flywed/core/motion/env';

/* Smooth CSS anchor scrolling waits for load, so a deep link lands on its target (see global.css) */
const loaded = () => requestAnimationFrame(() => document.documentElement.classList.add('is-loaded'));
if (document.readyState === 'complete') loaded(); else window.addEventListener('load', loaded, { once: true });

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/* Header: solid after the hero */
const header = $('[data-header]');
const hero = $('[data-hero]');
const dock = $('[data-dock]');
let pastHero = false;
let atEnd = false;
const syncDock = () => dock?.classList.toggle('is-on', pastHero && !atEnd && !menuOpen);
if (header) {
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
if (header && hero && 'IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; header.classList.toggle('is-solid', pastHero || menuOpen); syncDock(); }, {
    rootMargin: `-${header.offsetHeight}px 0px 0px 0px`,
  }).observe(hero);
  /* The dock steps aside where the final CTA already offers the same buttons */
  const seen = new Set<Element>();
  const endIO = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    atEnd = seen.size > 0; syncDock();
  });
  $$('[data-dock-hide]').forEach((el) => endIO.observe(el));
} else dock?.classList.add('is-on');

/* Mobile menu */
const toggle = $<HTMLButtonElement>('[data-menu-toggle]');
const nav = $('[data-mobile-nav]');
const label = $('[data-menu-label]');
let menuOpen = false;
function setMenu(open: boolean) {
  if (!toggle || !nav) return;
  menuOpen = open;
  toggle.setAttribute('aria-expanded', String(open));
  nav.hidden = !open;
  header?.classList.toggle('is-solid', open || pastHero);
  if (label) label.textContent = open ? label.dataset.close! : label.dataset.open!;
  document.documentElement.classList.toggle('menu-open', open);
  syncDock();
  if (open) $<HTMLAnchorElement>('a', nav)?.focus();
}
toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
nav?.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-menu-link]')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
});

/* Names: boarding pass -> certificate + WhatsApp message */
const KEY = 'flywed:names';
const inputs = $$<HTMLInputElement>('[data-name-input]');
const waLinks = $$<HTMLAnchorElement>('a[data-wa]');
const baseHref = new Map(waLinks.map((a) => [a, a.href]));
function applyNames(n1: string, n2: string) {
  $$('[data-name="1"]').forEach((el) => (el.textContent = n1 || inputs[0]?.placeholder || ''));
  $$('[data-name="2"]').forEach((el) => (el.textContent = n2 || inputs[1]?.placeholder || ''));
  waLinks.forEach((a) => {
    const base = baseHref.get(a)!;
    if (!n1 && !n2) { a.href = base; return; }
    const url = new URL(base);
    const who = [n1, n2].filter(Boolean).join(' ו');
    const msg = url.searchParams.get('text') ?? '';
    url.searchParams.set('text', msg.replace('היי FlyWed,', `היי FlyWed, כאן ${who}.`));
    a.href = url.toString();
  });
}
try {
  const saved = JSON.parse(sessionStorage.getItem(KEY) || '[]') as string[];
  if (saved.length) { inputs.forEach((i, k) => (i.value = saved[k] ?? '')); applyNames(saved[0] ?? '', saved[1] ?? ''); }
} catch { /* storage unavailable */ }
inputs.forEach((i) => i.addEventListener('input', () => {
  const v = inputs.map((x) => x.value.trim());
  applyNames(v[0] ?? '', v[1] ?? '');
  try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ }
}));

/* Reveal on enter */
const reveals = $$('[data-reveal]');
if ('IntersectionObserver' in window && !env.reducedMotion()) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  reveals.forEach((el) => io.observe(el));
} else reveals.forEach((el) => el.classList.add('is-in'));

/* Packages: route tabs (WAI-ARIA tabs, automatic activation) */
$$('[data-tabs]').forEach((root) => {
  const tabs = $$<HTMLButtonElement>('[role="tab"]', root);
  const panels = $$('[role="tabpanel"]', root);
  const list = $('[data-tablist]', root);
  /* On phones the tabs are a horizontal chip scroller: keep the active chip in view.
     Scrolls only the scroller (never the page), so it causes no vertical jump or layout shift. */
  const reveal = (i: number, smooth: boolean) => {
    if (!list || list.scrollWidth <= list.clientWidth + 1) return;
    const s = list.getBoundingClientRect();
    const r = tabs[i].getBoundingClientRect();
    const delta = r.left + r.width / 2 - (s.left + s.width / 2);
    if (Math.abs(delta) < 2) return;
    list.scrollTo({ left: list.scrollLeft + delta, behavior: smooth && !env.reducedMotion() ? 'smooth' : 'auto' });
  };
  const current = () => Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'));
  reveal(current(), false);
  document.fonts?.ready.then(() => reveal(current(), false));
  const select = (i: number, focus = false) => {
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panels[k].hidden = !on;
    });
    root.style.setProperty('--pos', tabs[i].dataset.pos ?? '0');
    if (focus) tabs[i].focus({ preventScroll: true });
    reveal(i, true);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      const rtl = document.documentElement.dir === 'rtl';
      const next = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1, Home: -Infinity, End: Infinity }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      const n = Number.isFinite(next) ? (i + next + tabs.length) % tabs.length : next > 0 ? tabs.length - 1 : 0;
      select(n, true);
    });
  });
});

/* Horizontal scrollers (packages comparison on phones): fade the edge only while more content follows */
$$('[data-scroll-box]').forEach((box) => {
  const sc = $('[data-scroll]', box);
  if (!sc) return;
  const update = () => {
    const max = sc.scrollWidth - sc.clientWidth;
    const x = Math.abs(sc.scrollLeft); // RTL scrollLeft runs negative
    box.classList.toggle('can-scroll', max > 1);
    box.classList.toggle('at-end', max > 1 && x >= max - 2);
  };
  sc.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
  box.classList.add('is-ready');
});

/* Heavy motion, after first paint */
onIdle(() => { import('./motion.ts').then((m) => m.boot()); }, 1500);
const story = $('[data-story]');
if (story) whenNear(story, () => { import('./story.ts').then((m) => m.initStory(story)); }, '100% 0px');
const board = $('[data-board]');
if (board && !env.reducedMotion()) whenNear(board, () => { import('./board.ts').then((m) => m.initBoard(board)); }, '20% 0px');
