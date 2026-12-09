/**
 * Variant A entry. Tiny and dependency-free: header state, mobile menu,
 * names on the boarding pass, reveals, packages fares. Heavy motion (GSAP,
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

/* Packages: route tabs (WAI-ARIA tabs, automatic activation) over one boarding pass per fare.
   All fares share one grid cell, so switching never moves the page. Only text that differs between
   the two fares animates: stamps land on newly included lines, dropped lines are voided, a changed
   value flips, changed fine print fades in, and the price runs to the new fare. Reduced motion: instant switch. */
$$('[data-tabs]').forEach((root) => {
  const tabs = $$<HTMLButtonElement>('[role="tab"]', root);
  const panels = $$('[role="tabpanel"]', root);
  const deck = $('[data-deck]', root);
  const calm = env.reducedMotion();
  const fmt = new Intl.NumberFormat(document.documentElement.lang || 'he', { maximumFractionDigits: 0 });
  /* name: how a line's state changed; flags: which of its parts changed text (dv: value, df: fine print). */
  const stop = (el: HTMLElement) => ['data-anim', 'data-dv', 'data-df'].forEach((a) => el.removeAttribute(a));
  const play = (el: Element | null, name: string, delay = 0, flags: string[] = []) => {
    if (!(el instanceof HTMLElement)) return;
    stop(el);
    void el.offsetWidth; // restart the CSS animation
    el.style.setProperty('--d', `${delay}ms`);
    flags.forEach((f) => el.setAttribute(`data-${f}`, ''));
    el.dataset.anim = name;
  };
  const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  let run = 0;
  const count = (el: HTMLElement | null, from: number, to: number) => {
    if (!el || from === to) return;
    const id = String(++run);
    el.dataset.run = id;
    const t0 = performance.now();
    const step = (now: number) => {
      if (el.dataset.run !== id) return;
      const k = Math.min(1, (now - t0) / 700);
      const v = from + (to - from) * (1 - Math.pow(1 - k, 3));
      el.textContent = fmt.format(k < 1 ? Math.round(v / 10) * 10 : to);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const rows = (p: Element) => $$('[data-row]', p);
  const compare = (from: Element, to: Element) => {
    const a = rows(from);
    let k = 0;
    rows(to).forEach((li, r) => {
      const was = a[r];
      const flags = !was ? [] : ([['dv', '.pk__feat-val'], ['df', '.pk__feat-fine']] as const)
        .filter(([, sel]) => text($(sel, was)) !== text($(sel, li))).map(([f]) => f);
      const flipped = !!was && was.dataset.state !== li.dataset.state;
      if (!flipped && !flags.length) { stop(li); return; }
      play(li, !flipped ? 'swap' : li.dataset.state === 'on' ? 'in' : 'out', 70 * k++, flags);
    });
    /* Head: venue, fare number, name and tagline, each only if its text differs. */
    const was = $$('[data-diff]', from);
    let h = 0;
    $$('[data-diff]', to).forEach((el, n) => {
      if (text(was[n]) === text(el)) el.removeAttribute('data-anim');
      else play(el, 'swap', 50 * h++);
    });
    play($('[data-code]', to), 'swap');
    const pf = $('[data-price]', from);
    const pt = $('[data-price]', to);
    if (pf && pt) count(pt, Number(pf.dataset.price), Number(pt.dataset.price));
  };
  /* The route is sticky at every width: compact it and give it a backdrop only while it is stuck
     (CSS applies that state instantly). A scroll check (one rect read) runs only while the section is on screen. */
  const list = $('[data-tablist]', root);
  if (list && 'IntersectionObserver' in window) {
    let sticky = false, top = 0, live = false;
    const measure = () => { const cs = getComputedStyle(list); sticky = cs.position === 'sticky'; top = parseFloat(cs.top) || 0; };
    /* Checked in the scroll event itself (it fires once per frame, before paint), so the class lands in the same frame. */
    const onScroll = () => list.classList.toggle('is-stuck', sticky && list.getBoundingClientRect().top <= top + 0.5);
    measure();
    window.addEventListener('resize', () => { measure(); onScroll(); }, { passive: true });
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting === live) return;
      live = e.isIntersecting;
      if (live) { window.addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
      else { window.removeEventListener('scroll', onScroll); list.classList.remove('is-stuck'); }
    }).observe(root);
  }
  const show = (i: number) => panels.forEach((p, k) => { p.hidden = k !== i; p.toggleAttribute('data-current', k === i); });
  const current = () => Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'));
  show(current());

  /* First view: stamp the included lines of the fare on show, one by one. */
  if (deck && !calm && 'IntersectionObserver' in window) {
    deck.dataset.armed = '';
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      if (!deck.hasAttribute('data-armed')) return;
      rows(panels[current()]).filter((li) => li.dataset.state === 'on').forEach((li, k) => play(li, 'in', 90 * k, ['dv', 'df']));
      deck.removeAttribute('data-armed');
    }, { rootMargin: '0px 0px -18% 0px' });
    $$('.pk__feats', deck).forEach((ul) => io.observe(ul));
  }

  /* Every fare spaces its lines evenly in the same list height, so a line can sit a little higher or lower
     than in the previous fare: it glides there from where it was instead of jumping (FLIP, transform only). */
  const glide = (panel: Element, from: number[]) => rows(panel).forEach((li, r) => {
    const dy = (from[r] ?? 0) - li.getBoundingClientRect().top;
    if (Math.abs(dy) < 1) return;
    li.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  });
  const select = (i: number, focus = false) => {
    const prev = current();
    const from = prev === i || calm ? [] : rows(panels[prev]).map((li) => li.getBoundingClientRect().top);
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    show(i);
    root.style.setProperty('--pos', tabs[i].dataset.pos ?? '0');
    root.style.setProperty('--idx', String(i));
    if (focus) tabs[i].focus({ preventScroll: true });
    if (prev === i || calm) return;
    deck?.removeAttribute('data-armed');
    compare(panels[prev], panels[i]);
    glide(panels[i], from);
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

/* Heavy motion, after first paint */
onIdle(() => { import('./motion.ts').then((m) => m.boot()); }, 1500);
const story = $('[data-story]');
if (story) whenNear(story, () => { import('./story.ts').then((m) => m.initStory(story)); }, '100% 0px');
const board = $('[data-board]');
if (board && !env.reducedMotion()) whenNear(board, () => { import('./board.ts').then((m) => m.initBoard(board)); }, '20% 0px');
