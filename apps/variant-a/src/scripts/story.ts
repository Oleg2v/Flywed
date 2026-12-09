/**
 * The illustrated story: one sticky stage, eight scenes. Each chapter (real
 * HTML text) activates its scene; the scene's "scrub" timeline follows the
 * reader's scroll through the chapter. Reduced motion: scenes switch
 * instantly and show their final state.
 */
import { gsap, ScrollTrigger, env } from '@flywed/core/motion';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin, DrawSVGPlugin);

type Scene = 'prep' | 'takeoff' | 'flight' | 'landing' | 'townhall' | 'sea' | 'apostille' | 'married';
interface Built { enter: gsap.core.Timeline; scrub: gsap.core.Timeline }

function build(name: Scene, svg: SVGSVGElement, timerEl: HTMLElement | null, reduced: boolean): Built {
  const q = (s: string) => svg.querySelectorAll(s);
  const one = (s: string) => svg.querySelector(s)!;
  const enter = gsap.timeline({ paused: true, defaults: { ease: 'power3.out', duration: 0.9 } });
  const scrub = gsap.timeline({ paused: true, defaults: { ease: 'none', duration: 1 } });
  // Reduced motion only ever shows a scrub's end state (progress(1)). Lines drawn with drawSVG and elements
  // brought in with from() end in their authored state, so they get no tween there: these are the tweens that
  // read computed styles when they start, and Safari can return stale values when they start in the same task
  // as the jump to the end (the checklist ticks stayed undrawn). Everything else is set explicitly.
  const motion = !reduced;
  const draw = (target: Element | NodeListOf<Element>, vars: gsap.TweenVars, position: gsap.Position) => {
    if (motion) scrub.fromTo(target, { drawSVG: '0%' }, { drawSVG: '100%', ...vars }, position);
  };

  switch (name) {
    case 'prep':
      enter.from(q('.pr-folder'), { y: 70, rotate: -14, autoAlpha: 0, transformOrigin: '50% 100%' })
        .from(q('.pr-passport'), { y: 90, rotate: 30, autoAlpha: 0, transformOrigin: '50% 50%' }, '<0.1')
        .from(q('.pr-phone'), { y: 90, autoAlpha: 0 }, '<0.1')
        .from(q('.pr-check'), { y: 60, autoAlpha: 0 }, '<0.1');
      if (motion) {
        scrub.from(q('.pr-bubble'), { autoAlpha: 0, scale: 0.7, y: 10, transformOrigin: '100% 0%', stagger: 0.5, duration: 0.4 })
          .from(q('.pr-doc'), { y: 40, duration: 1.2 }, 0);
      }
      draw(q('.pr-tick'), { stagger: 0.5, duration: 0.4 }, 0.2);
      break;
    case 'takeoff':
      enter.from(q('.to-sun, .to-sun-core'), { y: 80, duration: 1.6 })
        .from(q('.to-clouds'), { x: 60, autoAlpha: 0, duration: 1.4 }, 0);
      gsap.set(one('.to-plane'), { scale: 1.25, transformOrigin: '50% 50%' });
      scrub.to(one('.to-plane'), { motionPath: { path: one('.to-path') as SVGPathElement, align: one('.to-path') as SVGPathElement, alignOrigin: [0.5, 0.5], autoRotate: 180 }, scale: 0.42 })
        .to(q('.to-sun, .to-sun-core'), { y: -40 }, 0)
        .to(q('.to-lights circle'), { opacity: 0.25, stagger: 0.02, duration: 0.3 }, 0);
      draw(one('.to-trail'), {}, 0);
      break;
    case 'flight': {
      enter.from(q('.fl-pin--tlv'), { scale: 0, transformOrigin: '50% 50%', duration: 0.6 })
        .fromTo(one('.fl-route-ghost'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.2 }, 0.1)
        .from(q('.fl-pin--pfo'), { scale: 0, transformOrigin: '50% 50%', duration: 0.6 }, 0.9);
      const path = one('.fl-path') as SVGPathElement;
      const t = { m: 0 };
      scrub.to(one('.fl-plane'), { motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: true } })
        .to(t, { m: 60, onUpdate: () => { if (timerEl) timerEl.textContent = `00:${String(Math.round(t.m)).padStart(2, '0')}`.replace('00:60', '01:00'); } }, 0);
      draw(one('.fl-route'), {}, 0);
      break;
    }
    case 'landing': {
      enter.from(q('.la-island'), { scale: 0.9, autoAlpha: 0, transformOrigin: '50% 50%', duration: 1.1 })
        .from(q('.la-pin'), { scale: 0, autoAlpha: 0, transformOrigin: '50% 50%', stagger: 0.08, duration: 0.5, ease: 'back.out(2)' }, 0.4);
      const path = one('.la-path') as SVGPathElement;
      gsap.set(one('.la-plane'), { scale: 1.3, transformOrigin: '50% 50%' });
      // With motion the plane fades out once it has landed. The reduced-motion still keeps it on stage, on final
      // approach between Limassol and Paphos (the end of the path would put it over the Paphos label).
      scrub.to(one('.la-plane'), { motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: true, end: motion ? 1 : 0.82 }, scale: 0.55 });
      if (motion) scrub.to(one('.la-plane'), { autoAlpha: 0, duration: 0.08 }, 0.96);
      draw(one('.la-approach'), {}, 0);
      break;
    }
    case 'townhall':
      enter.from(q('.th-building'), { y: 40, autoAlpha: 0, duration: 1.1 })
        .from(q('.th-book'), { y: 60, autoAlpha: 0 }, 0.2);
      draw(one('.th-sign--1'), { duration: 0.3 }, 0);
      draw(one('.th-sign--2'), { duration: 0.3 }, 0.3);
      scrub.fromTo(one('.th-stamp'), { y: -620 }, { y: 0, duration: 0.14, ease: 'power2.in', immediateRender: true }, 0.62)
        .fromTo(one('.th-imprint'), { opacity: 0, scale: 1.25, transformOrigin: '50% 50%' }, { opacity: 0.92, scale: 1, duration: 0.06 }, 0.76)
        .to(one('.th-stamp'), { y: -620, rotate: 8, duration: 0.2, ease: 'power2.in' }, 0.8);
      break;
    case 'sea':
      enter.from(q('.se-sun, .se-sun-glow'), { y: -50, duration: 1.4 })
        .from(q('.se-arch'), { y: 40, autoAlpha: 0, duration: 1 }, 0.1);
      scrub.fromTo(one('.se-ring--a'), { x: -260, y: 40, rotate: -40 }, { x: -36, y: 0, rotate: 0 }, 0)
        .fromTo(one('.se-ring--b'), { x: 260, y: -30, rotate: 40 }, { x: 36, y: 0, rotate: 0 }, 0)
        .to(q('.se-sun, .se-sun-glow'), { y: 46 }, 0)
        .fromTo(one('.se-spark'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 2.4, opacity: 0, duration: 0.2 }, 0.85);
      break;
    case 'apostille': {
      enter.from(q('.ap-cert'), { x: -80, rotate: -16, autoAlpha: 0, transformOrigin: '50% 50%', duration: 1 })
        .from(q('.ap-form'), { x: 80, rotate: 16, autoAlpha: 0, transformOrigin: '50% 50%', duration: 1 }, 0.15)
        .from(q('.ap-seal'), { scale: 1.8, autoAlpha: 0, transformOrigin: '50% 50%', duration: 0.5, ease: 'back.out(2)' }, 0.8);
      const path = one('.ap-path') as SVGPathElement;
      scrub.to(one('.ap-plane'), { motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: true } });
      draw(one('.ap-route'), {}, 0);
      break;
    }
    case 'married':
      enter.from(q('.ma-cert'), { scale: 0.88, y: 30, autoAlpha: 0, transformOrigin: '50% 50%', duration: 1.1 })
        .from(q('.ma-confetti rect'), { y: -320, autoAlpha: 0, stagger: { each: 0.012, from: 'random' }, duration: 1.4, ease: 'power2.out' }, 0.1)
        .from(q('.ma-confetti-side rect'), { y: -320, autoAlpha: 0, stagger: { each: 0.012, from: 'random' }, duration: 1.4, ease: 'power2.out' }, 0.1);
      scrub.to(q('.ma-confetti, .ma-confetti-side'), { y: 60 }).to(q('.ma-mark'), { rotate: 8, transformOrigin: '50% 50%' }, 0);
      break;
  }
  return { enter, scrub };
}

// Give the browser a turn between scene builds, so a tap or a scroll frame never waits for all eight.
const yieldToMain = () =>
  new Promise<void>((resolve) => {
    const sch = (window as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
    if (sch && sch.yield) sch.yield().then(resolve);
    else setTimeout(resolve, 0);
  });

export async function initStory(root: HTMLElement) {
  const reduced = env.reducedMotion();
  const stage = root.querySelector<HTMLElement>('[data-stage]')!;
  const scenes = new Map<string, SVGSVGElement>();
  stage.querySelectorAll<SVGSVGElement>('.scene').forEach((s) => scenes.set(s.dataset.scene!, s));
  const timer = stage.querySelector<HTMLElement>('[data-timer]');
  const timerValue = stage.querySelector<HTMLElement>('[data-timer-value]');
  const clockTime = stage.querySelector<HTMLElement>('[data-clock-time]');
  const clockLabel = stage.querySelector<HTMLElement>('[data-clock-label]');
  const dots = [...stage.querySelectorAll<HTMLElement>('[data-rail-dot]')];
  const chapters = [...root.querySelectorAll<HTMLElement>('[data-chapter]')];
  const built = new Map<string, Built>();
  for (const [name, svg] of scenes) {
    built.set(name, build(name as Scene, svg, timerValue, reduced));
    await yieldToMain();
  }
  // Reduced motion has no entrances: revert them at once, so every element keeps its
  // natural (final) state with no inline styles left. Jumping them to the end instead
  // (progress(1)) is not safe: Safari can report a stale computed opacity of 0 for
  // elements of a scene that was hidden a moment ago, and a from() tween then "ends"
  // at that 0, leaving the scene's main subject invisible.
  if (reduced) built.forEach((b) => b.enter.revert());

  let current = '';
  const activate = (i: number) => {
    const ch = chapters[i];
    const name = ch.dataset.scene!;
    dots.forEach((d, k) => { d.classList.toggle('is-active', k === i); d.classList.toggle('is-done', k < i); });
    if (clockTime) clockTime.textContent = ch.dataset.time ?? '';
    if (clockLabel) clockLabel.textContent = ch.dataset.rail ?? '';
    timer?.classList.toggle('is-on', name === 'flight');
    if (name === current) return;
    const prev = current ? scenes.get(current) : null;
    const next = scenes.get(name)!;
    current = name;
    scenes.forEach((s) => s !== next && s !== prev && s.classList.remove('is-active'));
    next.classList.add('is-active');
    const b = built.get(name)!;
    if (reduced) {
      // instant switch; clear the inline autoAlpha:0 set at init, or the scene stays invisible
      gsap.set(next, { autoAlpha: 1 });
      if (prev) gsap.set(prev, { autoAlpha: 0 });
      prev?.classList.remove('is-active');
      b.scrub.progress(1);
      return;
    }
    gsap.fromTo(next, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power2.out', overwrite: true });
    if (prev) gsap.to(prev, { autoAlpha: 0, duration: 0.6, ease: 'power2.out', overwrite: true, onComplete: () => prev.classList.remove('is-active') });
    b.enter.restart();
  };

  // Initial state: the first scene is visible in the HTML; play its entrance.
  // Set it before the triggers exist: when this module loads with the page already
  // inside the story, a trigger is active on creation and activates its scene at once,
  // which must not be undone (hidden again, `current` reset) afterwards.
  scenes.forEach((s, name) => { if (name !== 'prep') gsap.set(s, { autoAlpha: 0 }); });
  current = 'prep';
  dots[0]?.classList.add('is-active');
  if (reduced) built.get('prep')!.scrub.progress(1);
  else built.get('prep')!.enter.play(0);

  // The current chapter is the last one whose start line has been crossed, read from the
  // scroll position rather than from enter/leave toggles: a jump that skips a whole chapter
  // (anchor link, scroll restoration, a big flick over a short final chapter) fires no
  // onToggle for it, which used to leave the previous scene on stage.
  let shown = 0;
  let ready = false;
  const triggers: ScrollTrigger[] = [];
  const sync = () => {
    if (!ready) return;
    let idx = 0;
    triggers.forEach((t, i) => { if (t.scroll() >= t.start) idx = i; });
    if (idx !== shown) { shown = idx; activate(idx); }
  };

  chapters.forEach((ch, i) => {
    const b = built.get(ch.dataset.scene!)!;
    triggers.push(ScrollTrigger.create({
      trigger: ch,
      start: 'top 62%',
      end: 'bottom 62%',
      onUpdate: (self) => {
        sync();
        if (reduced) return;
        gsap.to(b.scrub, { progress: self.progress, duration: 0.5, ease: 'power2.out', overwrite: true });
      },
    }));
  });

  ready = true;
  ScrollTrigger.addEventListener('refresh', sync);
  ScrollTrigger.refresh();
  sync();
}
