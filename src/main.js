import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HERO, METER, SCREEN, SEATS, STEPS, TRY } from './content.js';
import { createMap } from './map.js';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const stillQuery = matchMedia('(prefers-reduced-motion: reduce)');
const moving = () => !stillQuery.matches;

/* ---------- Smooth scrolling, the weighted glide of a film reel (off for reduced motion) ---------- */
const lenis = moving() ? new Lenis({ duration: 1.15, anchors: { offset: -80 }, prevent: (node) => !!node.closest?.('iframe, .try__phone') }) : null;
if (lenis) {
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const glideTo = (target) => (lenis ? lenis.scrollTo(target, { offset: -80 }) : (typeof target === 'number' ? scrollTo(0, target) : document.querySelector(target)?.scrollIntoView()));

/* ---------- Splitting text into words (headings) and letters (the big wordmark) ---------- */
const splitWords = (el, words = el.textContent.trim().split(/\s+/)) => {
  el.setAttribute('aria-label', words.join(' '));
  el.innerHTML = words.map(w => `<span class="w" aria-hidden="true"><span class="w__in">${w}</span></span>`).join(' ');
  return $$('.w__in', el);
};
const title = $('[data-hero-title]');

/* ---------- The hero map ---------- */
const map = createMap($('[data-map]'), { still: () => !moving() });
/* Keep the map's meeting point in the gap between the hero text and the app card */
const alignMap = () => {
  if (innerWidth <= 960) return;
  const host = $('[data-map]').getBoundingClientRect();
  const card = $('.screen__card').getBoundingClientRect();
  const textRight = Math.max(...$$('.hero__copy > *').map((e) => e.getBoundingClientRect().right));
  map.align((textRight + card.left) / 2 - host.left);
};
addEventListener('resize', alignMap);
document.fonts?.ready.then(alignMap);
addEventListener('load', alignMap);
let heroSeen = true;
// The map runs only while the hero is on screen, and never under reduced motion
const syncMap = () => { heroSeen && moving() ? map.play() : map.pause(); };
ScrollTrigger.create({ trigger: '[data-hero]', start: 'top bottom', end: 'bottom top', onToggle: self => { heroSeen = self.isActive; syncMap(); } });

/* ---------- The seat pill slides under the chosen seat ---------- */
const seatsNav = $('.nav .seats');
const pill = document.createElement('span');
pill.className = 'seats__pill';
pill.setAttribute('aria-hidden', 'true');
seatsNav.prepend(pill);
const placePill = (animate) => {
  const a = $('[aria-current="page"]', seatsNav);
  if (!a) return;
  const to = { x: a.offsetLeft, width: a.offsetWidth };
  if (animate && moving()) gsap.to(pill, { ...to, duration: 0.45, ease: 'power3.out' });
  else gsap.set(pill, to);
};
addEventListener('resize', () => placePill(false));
document.fonts?.ready.then(() => { placePill(false); ScrollTrigger.refresh(); });

/* ---------- Render one seat into the page ---------- */
let rideBattery = STEPS.ride.battery;
function fill(seat) {
  const h = HERO[seat], s = SCREEN[seat], st = STEPS[seat];
  splitWords(title, h.words);
  $('[data-hero-line]').textContent = h.line;
  const p = $('[data-hero-primary]'), q = $('[data-hero-secondary]');
  [p.textContent, p.hash] = [h.primary[0], h.primary[1]];
  [q.textContent, q.hash] = [h.secondary[0], h.secondary[1]];

  $('[data-screen-status]').textContent = s.status;
  $('[data-screen-big]').textContent = s.big;
  $('[data-screen-rows]').innerHTML = s.rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('[data-screen-action]').textContent = s.action;
  const charge = $('[data-screen-charge]');
  charge.parentElement.hidden = s.charge == null;
  if (s.charge != null) {
    if (moving()) gsap.fromTo(charge, { '--level': 0 }, { '--level': s.charge, duration: 1.1, ease: 'power2.out', delay: 0.3 });
    else charge.style.setProperty('--level', s.charge);
  }

  $('[data-steps-head]').textContent = st.head;
  $('[data-steps-list]').innerHTML = st.items.map(([t, d], i) => `<li class="stop"><span class="stop__n">${i + 1}</span><h3>${t}</h3><p>${d}</p></li>`).join('');
  rideBattery = st.battery;
  paintBattery(rideProgress);

  map.show(seat);
  alignMap();
  setTry(seat);
  setMode(seat === 'drive' ? 'day' : 'trip', false);
  document.body.dataset.seat = seat;
  $$('[data-seat-link]').forEach(a => {
    if (a.dataset.seatLink === seat) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  $$('[data-door]').forEach(d => d.classList.toggle('is-open', d.dataset.door === seat));
}

/* The example battery reading carried across the sideways trip */
let rideProgress = 0;
function paintBattery(pr) {
  const [a, b] = rideBattery;
  $('[data-ride-battery]').textContent = `${Math.round(a + (b - a) * pr)}%`;
}

/* ---------- Switching seats: the words drop out, the new ones rise in ---------- */
let seat = null;
function go(next, { first = false } = {}) {
  if (!HERO[next] || next === seat) return;
  const prev = seat;
  seat = next;
  if (first || !prev || !moving()) { fill(next); placePill(false); return; }
  $$('[data-seat-link]').forEach(a => { if (a.dataset.seatLink === next) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  placePill(true);
  gsap.killTweensOf(['.hero .w__in', '.screen__card > *', '.stop', '.hero__line', '.hero__actions', '.door.is-open .door__body']);
  gsap.timeline()
    .to('.hero .w__in', { yPercent: -110, duration: 0.24, ease: 'power2.in', stagger: 0.015 })
    .to(['.screen__card > *', '.hero__line', '.hero__actions'], { opacity: 0, duration: 0.18, ease: 'power2.in' }, 0)
    .add(() => fill(next))
    .fromTo('.hero .w__in', { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'power3.out', stagger: 0.04 })
    .fromTo(['.hero__line', '.hero__actions'], { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out', stagger: 0.06 }, '<0.1')
    .fromTo('.screen__card > *', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out', stagger: 0.05 }, '<')
    .fromTo('.stop', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out', stagger: 0.06 }, '<')
    .fromTo('.door.is-open .door__body', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' }, '<');
}

const seatFromHash = () => {
  const h = location.hash.slice(1);
  return SEATS.some(s => s.id === h) ? h : null;
};
$$('[data-seat-link]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  history.replaceState(null, '', `#${a.dataset.seatLink}`);
  go(a.dataset.seatLink);
  if (a.closest('.foot')) glideTo(0);
}));
addEventListener('hashchange', () => { const s = seatFromHash(); if (s) go(s); });

/* ---------- The meter: one trip in energy, or a driver's day in naira ---------- */
const KWH_PER_KM = 0.17, LITRES_PER_KM = 0.08, CO2_PER_LITRE = 2.3;
const km = $('[data-km]'), kmOut = $('[data-km-out]');
const prices = { petrol: METER.petrol, electricity: METER.electricity };
const kept = { trip: METER.trip.value, day: METER.day.value };
let mode = 'trip';
const shown = { a: 0, b: 0, c: 0 };
const naira = (n) => `₦${(Math.round(n / 10) * 10).toLocaleString('en-NG')}`;
const FORMAT = {
  trip: { a: (v) => v.toFixed(1), b: (v) => v.toFixed(2), c: (v) => v.toFixed(1) },
  day: { a: naira, b: naira, c: naira }
};
const UNITS = { trip: ['\u00a0kWh', '\u00a0litres', '\u00a0kg'], day: ['', '', ''] };
const DESCS = {
  trip: ['from the car’s battery', 'of petrol a typical car would burn', 'of CO₂ that would leave its exhaust'],
  day: ['on petrol for the day, in a typical car', 'on electricity for the same kilometres', '']
};
const targetFor = (d) => {
  const litres = d * LITRES_PER_KM, kwh = d * KWH_PER_KM;
  if (mode === 'trip') return { a: kwh, b: litres, c: litres * CO2_PER_LITRE };
  const petrol = litres * prices.petrol, power = kwh * prices.electricity;
  return { a: petrol, b: power, c: Math.max(0, petrol - power) };
};
const paint = () => {
  ['a', 'b', 'c'].forEach((k) => { $(`[data-fig="${k}"]`).textContent = FORMAT[mode][k](shown[k]); });
  if (mode === 'day') $('[data-desc="c"]').textContent = `kept, every day. About ${naira(shown.c * METER.workDays)} a month.`;
};
function measure(animate) {
  const d = Number(km.value);
  kmOut.textContent = `${d} km`;
  km.style.setProperty('--fill', `${((d - km.min) / (km.max - km.min)) * 100}%`);
  if (!animate || !moving()) { Object.assign(shown, targetFor(d)); paint(); return; }
  gsap.to(shown, { ...targetFor(d), duration: 0.45, ease: 'power2.out', overwrite: true, onUpdate: paint });
}
/* A heading that changes its words: re-split it so the new words can rise in */
const setWords = (el, text, animate) => {
  if (el.querySelector('.w')) {
    const w = splitWords(el, text.split(' '));
    if (animate && moving()) gsap.from(w, { yPercent: 110, duration: 0.55, ease: 'power3.out', stagger: 0.04 });
  } else { el.textContent = text; el.removeAttribute('aria-label'); }
};
function setMode(next, animate = true) {
  kept[mode] = Number(km.value);
  mode = next;
  const cfg = METER[next];
  km.min = cfg.min; km.max = cfg.max; km.step = cfg.step; km.value = kept[next];
  $('[data-km-label]').textContent = cfg.label;
  setWords($('[data-trip-title]'), cfg.title, animate);
  $('[data-trip-line]').textContent = cfg.line;
  ['a', 'b', 'c'].forEach((k, i) => {
    $(`[data-unit="${k}"]`).textContent = UNITS[next][i];
    if (DESCS[next][i]) $(`[data-desc="${k}"]`).textContent = DESCS[next][i];
  });
  $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === next)));
  $$('[data-note]').forEach((n) => { n.hidden = n.dataset.note !== next; });
  Object.assign(shown, { a: 0, b: 0, c: 0 });
  measure(animate);
}
km.addEventListener('input', () => measure(true));
$$('[data-mode]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.mode !== mode) setMode(b.dataset.mode, true); }));
$$('[data-price]').forEach((input) => input.addEventListener('input', () => {
  const v = Number(input.value);
  if (Number.isFinite(v) && v > 0) { prices[input.dataset.price] = v; measure(true); }
}));

/* ---------- The app, working: the demo phone follows the seat ---------- */
const frame = $('[data-try-frame]');
const frameShown = () => frame && getComputedStyle(frame).display !== 'none';
const POSTER_ALT = {
  ride: 'The EVDrive app demo: choosing between EV Go, EV Comfort and EV XL on a map at night',
  drive: 'The EVDrive app demo: a new trip request with a 15-second countdown',
  teams: 'The EVDrive app demo: a team account with this month’s spending and its people'
};
function routeFrame(route) {
  try {
    const w = frame.contentWindow;
    if (w && w.location.pathname.endsWith('./demo.html')) { w.location.hash = route; return; }
  } catch (e) { /* not loaded yet: fall through */ }
  frame.src = `./demo.html?embed#${route}`;
}
/* The moments called out around the phone: half on each side, numbered like chapters */
const callout = ([title, line, route], i) => `<li><a class="callout" href="./demo.html#${route}" data-route="${route}"><span class="callout__n">${String(i + 1).padStart(2, '0')}</span><span class="callout__t">${title}</span><span class="callout__l">${line}</span></a></li>`;
function setTry(next) {
  const list = TRY[next], half = Math.ceil(list.length / 2);
  $('[data-try-left]').innerHTML = list.slice(0, half).map((c, i) => callout(c, i)).join('');
  $('[data-try-right]').innerHTML = list.slice(half).map((c, i) => callout(c, i + half)).join('');
  $('[data-try-poster]').href = `./demo.html#${list[0][2]}`;
  const img = $('[data-try-img]');
  img.src = `./img/demo-${next}.webp`;
  img.alt = POSTER_ALT[next];
  if (frame) routeFrame(next);
}
$('[data-try]').addEventListener('click', (e) => {
  const a = e.target.closest('[data-route]');
  if (!a || !frameShown()) return;
  e.preventDefault();
  routeFrame(a.dataset.route);
  $$('.callout').forEach((c) => c.toggleAttribute('aria-current', c === a));
});

/* ---------- The chapter counter: a small readout, like a film's, naming where you are ---------- */
const chapters = $$('[data-chapter]');
$('[data-hud-total]').textContent = String(chapters.length).padStart(2, '0');
chapters.forEach((el, i) => ScrollTrigger.create({
  trigger: el, start: 'top 55%', end: 'bottom 55%', refreshPriority: -1, // measured after the pinned sections
  onToggle: (self) => {
    if (!self.isActive) return;
    $('[data-hud-n]').textContent = String(i + 1).padStart(2, '0');
    $('[data-hud-t]').textContent = el.dataset.chapter;
  }
}));

/* ---------- First render ---------- */
go(seatFromHash() || 'ride', { first: true });
if (seatFromHash()) window.scrollTo(0, 0);
syncMap();

/* ---------- Scroll motion: everything below runs only when motion is welcome ---------- */
const mm = gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)', () => {
  // Hero on load: words rise, the screen floats in
  gsap.from('.hero .w__in', { yPercent: 110, duration: 0.8, ease: 'power3.out', stagger: 0.045, delay: 0.15 });
  gsap.from(['.hero__line', '.hero__actions'], { opacity: 0, y: 12, duration: 0.7, ease: 'power3.out', stagger: 0.08, delay: 0.5 });
  gsap.from('.screen__card', { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', delay: 0.45 });

  // The hero copy and screen drift apart slightly as you scroll away
  gsap.to('.hero__copy', { yPercent: -18, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.screen', { yPercent: -36, ease: 'none', scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom top', scrub: true } });

  // The band: two rows slide in opposite directions with your scroll, and lean with its speed
  const rows = $$('[data-band]');
  const travel = (row) => -Math.max(0, row.scrollWidth - row.clientWidth) * 0.8;
  const bandST = { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: 0.4, invalidateOnRefresh: true };
  gsap.fromTo(rows[0], { x: 0 }, { x: () => travel(rows[0]), ease: 'none', scrollTrigger: bandST });
  gsap.fromTo(rows[1], { x: () => travel(rows[1]) }, { x: 0, ease: 'none', scrollTrigger: { ...bandST } });

  // The band floods the whole screen green as you reach it, and hands over to the green trip below
  gsap.fromTo('.band', { '--flood': 0 }, { '--flood': 1, ease: 'none', scrollTrigger: { trigger: '.band', start: 'top 70%', end: 'center 45%', scrub: true } });

  // The photograph's line rises out of the dark
  gsap.from('.still__cap', { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.still', start: 'top 45%', once: true } });

  // Section heads rise word by word as they come into view
  $$('h2[data-split]').forEach(h => {
    const words = splitWords(h);
    gsap.from(words, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: h, start: 'top 85%', once: true } });
  });

  // The photograph opens up from a narrower frame and eases out of a zoom
  gsap.fromTo('.still', { clipPath: 'inset(10% 12% 10% 12% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '.still', start: 'top 90%', end: 'center 55%', scrub: true } });
  gsap.fromTo('[data-photo]', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.still', start: 'top bottom', end: 'bottom top', scrub: true } });

  // The trip figures count up from zero the first time they are seen
  ScrollTrigger.create({
    trigger: '[data-figures]', start: 'top 80%', once: true,
    onEnter: () => {
      Object.assign(shown, { a: 0, b: 0, c: 0 });
      gsap.to(shown, { ...targetFor(Number(km.value)), duration: 1.3, ease: 'power2.out', onUpdate: paint });
      gsap.from('.figures > div', { opacity: 0, y: 20, duration: 0.6, ease: 'power3.out', stagger: 0.1 });
    }
  });

  // The battery's road: the line draws, then each stop arrives
  gsap.fromTo('.after__line', { '--drawn': 0 }, { '--drawn': 1, ease: 'none', scrollTrigger: { trigger: '.after__line', start: 'top 80%', end: 'bottom 60%', scrub: true } });
  gsap.from('.after__line li', { opacity: 0, y: 18, duration: 0.6, ease: 'power3.out', stagger: 0.15, scrollTrigger: { trigger: '.after__line', start: 'top 75%', once: true } });

  // The doors come up one after another
  gsap.from('.door', { opacity: 0, y: 24, duration: 0.6, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: '.doors', start: 'top 85%', once: true } });

  // The footer wordmark rises letter by letter
  const mark = $('[data-mark]');
  mark.innerHTML = [...mark.textContent].map(c => `<span class="ch">${c}</span>`).join('');
  gsap.from('.foot__giant .ch', { yPercent: 100, duration: 1, ease: 'power4.out', stagger: 0.06, scrollTrigger: { trigger: '.foot', start: 'top 85%', once: true } });

});

/* ---------- One trip, sideways: pinned on wide screens ---------- */
mm.add('(prefers-reduced-motion: no-preference) and (min-width: 60.01rem)', () => {
  const track = $('[data-ride-track]');
  const distance = () => track.scrollWidth - document.documentElement.clientWidth;
  const road = $('.ride__road'), car = $('[data-ride-car]');
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.ride', pin: '.ride__pin', start: 'top top', end: () => `+=${distance() + innerHeight * 0.4}`, scrub: 0.5, invalidateOnRefresh: true,
      onUpdate: self => { rideProgress = self.progress; paintBattery(self.progress); }
    }
  })
    .to(track, { x: () => -distance() }, 0)
    .to(car, { x: () => road.clientWidth - car.offsetWidth }, 0);
});

addEventListener('load', () => ScrollTrigger.refresh());

/* ---------- Forms: nothing is wired yet, so they say so and never pretend to send ---------- */
$$('form[data-endpoint]').forEach(form => {
  const help = $('.form__help', form);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const fields = $$('input, select', form);
    fields.forEach(f => f.toggleAttribute('aria-invalid', !f.checkValidity()));
    const bad = fields.find(f => !f.checkValidity());
    if (bad) { help.textContent = `${$(`label[for="${bad.id}"]`, form).textContent} is missing or incomplete.`; bad.focus(); return; }
    if (!form.dataset.endpoint) { help.textContent = 'Nothing was sent: this form is not connected yet.'; return; }
    fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form) })
      .then(r => { help.textContent = r.ok ? 'Received. We will be in touch.' : 'That did not go through. Try again in a minute.'; })
      .catch(() => { help.textContent = 'That did not go through. Try again in a minute.'; });
  });
});
