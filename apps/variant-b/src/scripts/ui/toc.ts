/** Table of contents (components/page/Toc.astro): marks the link of the section being read. */
const toc = document.querySelector<HTMLElement>('[data-toc]');
if (toc && 'IntersectionObserver' in window) {
  const links = new Map<string, HTMLAnchorElement>();
  toc.querySelectorAll<HTMLAnchorElement>('[data-toc-link]').forEach((a) => links.set(a.dataset.tocLink!, a));
  const targets = [...links.keys()].map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
  const seen = new Set<string>();
  let on: HTMLAnchorElement | undefined;
  const set = (a?: HTMLAnchorElement) => {
    if (a === on) return;
    on?.classList.remove('is-on'); on?.removeAttribute('aria-current');
    on = a;
    a?.classList.add('is-on'); a?.setAttribute('aria-current', 'location');
  };
  // a section counts as "being read" while it crosses the upper third of the viewport
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id)));
    const first = targets.find((t) => seen.has(t.id));
    set(first ? links.get(first.id) : undefined);
  }, { rootMargin: '-30% 0px -60% 0px' });
  targets.forEach((t) => io.observe(t));
}

export {};
