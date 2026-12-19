/** Packages comparison (PackagesGrid.astro): segmented control on mobile, column selection on desktop. */
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

const pk = $('[data-pk]');
if (pk) {
  const cols = $$<HTMLElement>('[data-pk-col]', pk);
  const segs = $$<HTMLButtonElement>('[data-pk-pick]', pk);
  const frame = $('.pk__frame', pk);
  const legend = $('.pk__legend', pk);
  let sel = Math.max(0, cols.findIndex((c) => c.classList.contains('is-on')));
  const place = (i: number) => frame?.style.setProperty('--i', String(i));
  const measure = () => { if (legend) pk.style.setProperty('--lw', `${legend.getBoundingClientRect().width}px`); };
  const select = (i: number, opts: { focus?: boolean } = {}) => {
    sel = i;
    cols.forEach((c, k) => c.classList.toggle('is-on', k === i));
    segs.forEach((b, k) => { b.setAttribute('aria-checked', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    pk.style.setProperty('--sel', String(i));
    place(i);
    if (opts.focus) segs[i]?.focus();
  };
  segs.forEach((b, i) => {
    b.addEventListener('click', () => select(i));
    b.addEventListener('keydown', (e) => {
      const rtl = document.documentElement.dir === 'rtl';
      const step = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1, ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); select(e.key === 'Home' ? 0 : segs.length - 1, { focus: true }); return; }
      if (step === undefined) return;
      e.preventDefault();
      select((i + step + segs.length) % segs.length, { focus: true });
    });
  });
  cols.forEach((c, i) => {
    c.addEventListener('click', (e) => { if (!(e.target as Element).closest('a')) select(i); });
    c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') place(i); });
    c.addEventListener('focusin', () => place(i));
  });
  pk.addEventListener('pointerleave', () => place(sel));
  pk.addEventListener('focusout', () => place(sel));
  // The observer's first callback arrives after the first layout and before the first paint, so the
  // legend is read without forcing a synchronous reflow while the page is still loading.
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(pk);
  else measure();
  select(sel);
}

export {};
