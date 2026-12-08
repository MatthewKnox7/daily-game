// Borderlines motion layer.
//
// Uses GSAP (and Lenis for wheel scrolling) when they have loaded and the
// player has not asked for reduced motion. Every helper returns a promise and
// resolves at once when motion is off, so the game never depends on animation.
//
// blurIn(), odometer() and spotlight() are adapted from React Bits
// (BlurText, CountUp and SpotlightCard) by David Haz, rewritten for plain DOM
// and GSAP. React Bits: https://github.com/DavidHDev/react-bits
// Copyright (c) 2026 David Haz. MIT + Commons Clause License Condition v1.0.

const gsap = () => window.gsap;
const done = Promise.resolve();

export const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const animated = () => Boolean(gsap()) && !reduceMotion();

let lenis = null;

export function initMotion() {
  document.documentElement.classList.toggle('motion', animated());
  if (!animated()) return;
  gsap().defaults({ duration: 0.45, ease: 'power3.out' });
  // Smooth wheel scrolling on desktop only; touch scrolling stays native.
  if (window.Lenis && window.matchMedia('(pointer: fine)').matches) {
    lenis = new window.Lenis({ autoRaf: true, lerp: 0.12, smoothWheel: true });
  }
}

export function pauseScroll(paused) {
  if (!lenis) return;
  if (paused) lenis.stop();
  else lenis.start();
}

/** Jump to the top of the page (through Lenis when it is running). */
export function toTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true });
  else window.scrollTo(0, 0);
}

/** Scroll an element into view, gently if we can. */
export function reveal(el, offset = -24) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (r.top >= 0 && r.bottom <= window.innerHeight) return;
  if (lenis) lenis.scrollTo(el, { offset, duration: 1.1 });
  else el.scrollIntoView({ behavior: animated() ? 'smooth' : 'auto', block: 'nearest' });
}

/* ---------- Page load ---------- */

export function intro({ boundary, brand, tiles }) {
  if (!animated()) return done;
  const tl = gsap().timeline();
  tl.from(boundary, { scaleX: 0, transformOrigin: '0 50%', duration: 1.1, ease: 'expo.inOut' }, 0)
    .from(brand, { opacity: 0, y: 6, duration: 0.6 }, 0.05)
    .from(tiles, { opacity: 0, y: 10, duration: 0.55, stagger: 0.022, clearProps: 'transform,opacity' }, 0.12);
  return tl.then();
}

/** A different day's puzzle settles onto the board. */
export function swap(els) {
  if (!animated() || !els.length) return done;
  return gsap().from(els, { opacity: 0, y: 8, duration: 0.45, stagger: 0.014, clearProps: 'transform,opacity' }).then();
}

/* ---------- Tiles ---------- */

/** A small spring when a tile is pressed. */
export function press(el) {
  if (!animated() || !el) return;
  gsap().fromTo(el, { scale: 0.94 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', clearProps: 'scale' });
}

/** The four tiles of a correct guess hop, one after another. */
export function hop(els) {
  if (!animated() || !els.length) return done;
  return gsap().timeline()
    .to(els, { y: -7, duration: 0.16, ease: 'power2.out', stagger: 0.06 })
    .to(els, { y: 0, duration: 0.3, ease: 'bounce.out', stagger: 0.06 }, 0.16)
    .then();
}

export function shake(els) {
  if (!animated() || !els.length) return done;
  return gsap().to(els, {
    keyframes: { x: [0, -7, 7, -5, 5, -2, 0] },
    duration: 0.42,
    ease: 'power1.inOut',
    clearProps: 'x',
  }).then();
}

/** Positions keyed by tile name, for FLIP animations. */
// Tiles are keyed by their name, anything else by its id.
const keyOf = (el) => el.dataset.tile ?? el.id;

export function positions(els) {
  const map = new Map();
  for (const el of els) map.set(keyOf(el), el.getBoundingClientRect());
  return map;
}

/**
 * FLIP: elements have just moved in the layout; play them from where they were.
 * `before` maps each element's key (see positions) to its old rect.
 */
export function flip(els, before, { duration = 0.55, ease = 'power3.inOut', stagger = 0 } = {}) {
  if (!animated()) return done;
  const moving = [];
  for (const el of els) {
    const a = before.get(keyOf(el));
    if (!a || !el.getClientRects().length) continue;
    const b = el.getBoundingClientRect();
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
    gsap().set(el, { x: dx, y: dy });
    moving.push(el);
  }
  if (!moving.length) return done;
  return gsap().to(moving, { x: 0, y: 0, duration, ease, stagger, clearProps: 'transform' }).then();
}

export function union(rects) {
  const left = Math.min(...rects.map((r) => r.left));
  const top = Math.min(...rects.map((r) => r.top));
  const right = Math.max(...rects.map((r) => r.right));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  return { left, top, width: right - left, height: bottom - top };
}

/**
 * A solved group's band grows out of the row its tiles formed, then its
 * words come into focus.
 */
export function morph(band, from) {
  if (!animated() || !band) return done;
  const to = band.getBoundingClientRect();
  if (!to.width || !to.height) return done;
  const parts = [...band.children];
  const title = band.querySelector('.band-title');
  gsap().set(parts, { opacity: 0 });
  const tl = gsap().timeline();
  tl.fromTo(band, {
    x: from.left - to.left,
    y: from.top - to.top,
    scaleX: from.width / to.width,
    scaleY: from.height / to.height,
    transformOrigin: '0 0',
    borderRadius: 10,
  }, {
    x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.62, ease: 'expo.inOut', clearProps: 'transform,borderRadius',
  });
  tl.to(parts.filter((p) => p !== title), { opacity: 1, duration: 0.35, stagger: 0.05, clearProps: 'opacity' }, '-=0.12');
  if (title) {
    tl.set(title, { opacity: 1, clearProps: 'opacity' }, '<');
    tl.add(blurIn(title), '<');
  }
  return tl.then();
}

/** Bands that appear without a source (after a loss): a soft rise, one by one. */
export function rise(els) {
  if (!animated() || !els.length) return done;
  els.forEach((el) => { const t = el.querySelector('.band-title'); if (t) blurIn(t, 0.25); });
  return gsap().from(els, { opacity: 0, y: 14, duration: 0.6, stagger: 0.12, clearProps: 'transform,opacity' }).then();
}

/* ---------- Text: BlurText (React Bits), words come into focus ---------- */

export function blurIn(el, delay = 0) {
  if (!animated() || !el) return done;
  if (!el.dataset.split) {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((w, i) => {
      const span = document.createElement('span');
      span.className = 'word';
      span.textContent = w;
      el.append(span);
      if (i < words.length - 1) el.append(' ');
    });
    el.dataset.split = '1';
  }
  const words = el.querySelectorAll('.word');
  return gsap().fromTo(words,
    { filter: 'blur(10px)', opacity: 0, y: -10 },
    {
      keyframes: {
        '50%': { filter: 'blur(5px)', opacity: 0.5, y: 1 },
        '100%': { filter: 'blur(0px)', opacity: 1, y: 0 },
      },
      duration: 0.7,
      ease: 'none',
      stagger: 0.08,
      delay,
      clearProps: 'filter,opacity,transform',
    });
}

/* ---------- Numbers: CountUp (React Bits), rolling digits ---------- */

// A critically damped spring with a small overshoot, as in React Bits' CountUp.
function makeSpring(overshoot) {
  const log = Math.log(Math.min(0.5, Math.max(0.001, overshoot)));
  const zeta = -log / Math.sqrt(Math.PI * Math.PI + log * log);
  const damped = Math.PI / 0.52;
  const natural = damped / Math.sqrt(1 - zeta * zeta);
  const raw = (t) => 1 - Math.exp(-zeta * natural * t) * (Math.cos(damped * t) + ((zeta * natural) / damped) * Math.sin(damped * t));
  const residual = 1 - raw(1);
  return (t) => (t >= 1 ? 1 : raw(t) + residual * t * t * t);
}
const spring = makeSpring(0.06);

/** Fill `el` with `value`, rolling each digit into place when motion is on. */
export function odometer(el, value, delay = 0) {
  const text = String(value);
  el.dataset.value = text;
  if (!animated()) { el.textContent = text; return; }
  el.textContent = '';
  const sr = document.createElement('span');
  sr.className = 'visually-hidden';
  sr.textContent = text;
  const roll = document.createElement('span');
  roll.className = 'odo';
  roll.setAttribute('aria-hidden', 'true');
  const columns = [];
  [...text].forEach((ch, i) => {
    if (!/\d/.test(ch)) { roll.append(ch); return; }
    const col = document.createElement('span');
    col.className = 'odo-col';
    const strip = document.createElement('span');
    strip.className = 'odo-strip';
    strip.textContent = '01234567890123456789'.split('').join('\n');
    col.append(strip);
    roll.append(col);
    // The last digit spins a full turn on its way; the others roll straight there.
    const rank = text.length - 1 - i;
    columns.push({ strip, cell: Number(ch) + (rank === 0 ? 10 : 0) });
  });
  el.append(sr, roll);
  columns.forEach(({ strip, cell }, i) => {
    gsap().fromTo(strip, { yPercent: 0 }, {
      yPercent: -(cell * 100) / 20,
      duration: 1.1,
      ease: spring,
      delay: delay + i * 0.07,
    });
  });
}

/** Distribution bars grow out from the left. */
export function growBars(bars) {
  if (!animated() || !bars.length) return;
  gsap().from(bars, { width: '2em', duration: 0.9, ease: 'expo.out', stagger: 0.05, delay: 0.15, clearProps: 'width' });
}

/* ---------- Toast ---------- */

export function toastIn(el) {
  if (!animated()) return;
  gsap().killTweensOf(el);
  gsap().fromTo(el, { opacity: 0, y: 6, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(2)' });
}
export function toastOut(el) {
  if (!animated()) return done;
  gsap().killTweensOf(el);
  return gsap().to(el, { opacity: 0, y: -4, duration: 0.22, ease: 'power2.in' }).then();
}

/* ---------- Dialogs ---------- */

const sheetFrom = () => (window.matchMedia('(max-width: 599px)').matches ? { yPercent: 100 } : { y: 18, scale: 0.98 });

export function dialogIn(dlg) {
  if (!animated()) return done;
  gsap().killTweensOf(dlg);
  return gsap().fromTo(dlg, { opacity: 0, ...sheetFrom() }, {
    opacity: 1, y: 0, yPercent: 0, scale: 1, duration: 0.5, ease: 'expo.out', clearProps: 'transform,opacity',
  }).then();
}
export function dialogOut(dlg) {
  if (!animated()) return done;
  gsap().killTweensOf(dlg);
  dlg.classList.add('closing');
  return gsap().to(dlg, { opacity: 0, ...sheetFrom(), duration: 0.24, ease: 'power2.in' })
    .then(() => { dlg.classList.remove('closing'); gsap().set(dlg, { clearProps: 'all' }); });
}

/* ---------- Result ---------- */

export function resultIn(section) {
  if (!animated() || !section) return done;
  const title = section.querySelector('.result-title');
  const rest = [...section.children].filter((c) => c !== title);
  if (title) blurIn(title);
  return gsap().from(rest, { opacity: 0, y: 12, duration: 0.6, stagger: 0.07, delay: 0.15, clearProps: 'transform,opacity' }).then();
}

/* ---------- Spotlight (React Bits SpotlightCard): a soft light that follows the pointer ---------- */

export function spotlight(grid) {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const pointer = { x: 0, y: 0, active: false };
  const state = { x: 0, y: 0, presence: 0 };
  const smoothing = 0.3;
  let raf = 0;
  let last = 0;

  const paint = () => {
    for (const tile of grid.children) {
      const r = tile.getBoundingClientRect();
      tile.style.setProperty('--sx', `${(state.x - r.left).toFixed(1)}px`);
      tile.style.setProperty('--sy', `${(state.y - r.top).toFixed(1)}px`);
    }
    grid.style.setProperty('--sp', state.presence.toFixed(3));
  };

  const tick = (now) => {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    const reduce = reduceMotion();
    const target = pointer.active ? 1 : 0;
    if (state.presence < 0.02 && target) { state.x = pointer.x; state.y = pointer.y; }
    const follow = reduce ? 1 : 1 - Math.exp(-dt / (0.015 + smoothing * 0.22));
    state.x += (pointer.x - state.x) * follow;
    state.y += (pointer.y - state.y) * follow;
    const fade = reduce ? 1 : 1 - Math.exp(-dt / (target > state.presence ? 0.1 : 0.32));
    state.presence += (target - state.presence) * fade;
    if (Math.abs(target - state.presence) < 0.002) state.presence = target;
    paint();
    const moving = Math.abs(pointer.x - state.x) > 0.1 || Math.abs(pointer.y - state.y) > 0.1;
    if (moving || state.presence !== target) raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  grid.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; wake();
  });
  grid.addEventListener('pointerleave', () => { pointer.active = false; wake(); });
  window.addEventListener('scroll', () => { if (state.presence > 0) wake(); }, { passive: true });
}
