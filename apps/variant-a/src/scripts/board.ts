import { gsap } from 'gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
gsap.registerPlugin(ScrambleTextPlugin);

const CHARS = 'אבגדהוזחטיכלמנסעפצקרשת';

/**
 * Departures board: titles "flip" like a split-flap display when a row enters.
 * The flip must not move anything: random letters are wider or narrower than the real ones, and
 * ScrambleText also fills the spaces, so a one-line title used to wrap to two lines mid-flip and push
 * the rows below down and back up (scroll-time layout shift). Each word now flips in its own tile,
 * held at the real word's width (like a real split-flap tile), so the spaces and line breaks stay where
 * they are, and the title's box is held at its real height until the flip is done.
 */
export function initBoard(board: HTMLElement) {
  const rows = [...board.querySelectorAll<HTMLElement>('[data-board-row]')];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const title = e.target.querySelector<HTMLElement>('[data-flap]');
      if (!title) return;
      const text = title.textContent ?? '';
      const box = title.getBoundingClientRect();
      title.setAttribute('aria-label', text);
      title.style.blockSize = `${box.height}px`;
      title.style.overflow = 'clip';
      const parts = text.split(/(\s+)/).filter(Boolean);
      title.textContent = '';
      const words = parts.map((p) => {
        if (/^\s+$/.test(p)) { title.append(p); return null; }
        const w = document.createElement('span');
        w.textContent = p;
        title.append(w);
        return w;
      }).filter((w): w is HTMLSpanElement => !!w);
      // Measure every word first, then fix each tile at that width (no reflow between the two passes).
      const widths = words.map((w) => w.getBoundingClientRect().width);
      words.forEach((w, i) => {
        Object.assign(w.style, { display: 'inline-block', inlineSize: `${widths[i]}px`, whiteSpace: 'nowrap', overflow: 'clip', verticalAlign: 'top' });
      });
      const tl = gsap.timeline({
        onComplete: () => {
          title.textContent = text;
          title.style.removeProperty('block-size');
          title.style.removeProperty('overflow');
          if (!title.getAttribute('style')) title.removeAttribute('style');
          title.removeAttribute('aria-label');
        },
      });
      words.forEach((w, i) => {
        tl.to(w, { duration: 1, scrambleText: { text: w.textContent ?? '', chars: CHARS, revealDelay: 0.25, speed: 0.7 } }, i * 0.08);
      });
      gsap.from(e.target.querySelector('.board__status'), { autoAlpha: 0, x: -16, duration: 0.6, delay: 0.7, ease: 'power3.out' });
    });
  }, { rootMargin: '0px 0px -15% 0px' });
  rows.forEach((r) => io.observe(r));
}
