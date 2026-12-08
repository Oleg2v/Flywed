import { gsap } from 'gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
gsap.registerPlugin(ScrambleTextPlugin);

/** Departures board: titles "flip" like a split-flap display when a row enters. */
export function initBoard(board: HTMLElement) {
  const rows = [...board.querySelectorAll<HTMLElement>('[data-board-row]')];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const title = e.target.querySelector<HTMLElement>('[data-flap]');
      if (!title) return;
      const text = title.textContent ?? '';
      title.setAttribute('aria-label', text);
      gsap.to(title, {
        duration: 1.2,
        scrambleText: { text, chars: 'אבגדהוזחטיכלמנסעפצקרשת', revealDelay: 0.25, speed: 0.7 },
        onComplete: () => title.removeAttribute('aria-label'),
      });
      gsap.from(e.target.querySelector('.board__status'), { autoAlpha: 0, x: -16, duration: 0.6, delay: 0.7, ease: 'power3.out' });
    });
  }, { rootMargin: '0px 0px -15% 0px' });
  rows.forEach((r) => io.observe(r));
}
