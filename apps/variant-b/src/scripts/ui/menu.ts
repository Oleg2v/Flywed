/** Header: mobile menu panel (toggle, Escape, close on link). */
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);

const header = $('[data-header]');
let menuOpen = false;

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
  if (open) $<HTMLAnchorElement>('a', nav)?.focus();
}
toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
nav?.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-menu-link]')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuOpen) { setMenu(false); toggle?.focus(); }
});
header?.querySelector('.hd__logo')?.addEventListener('click', () => setMenu(false));

export {};
