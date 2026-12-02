import { registerModule } from '../../js/registry.js';
import { playClick, buzz, createWhir } from '../../js/feedback.js';
import { createOdometer } from '../../js/odometer.js';
import { addResetButton } from '../../js/reset-button.js';
import { ARMS, loadTurns, saveTurns, createSpin, fingerSpeed, angleDiff, turnsPerSecond, perMinute, feelFor, blurFor }
  from './spin.js';

// This module's own look.
if (typeof document !== 'undefined') {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./spinner.css', import.meta.url).href;
  document.head.append(link);
}

// The spinner picture: arms in the accent colour, metal bearings. Drawn on a 320 x 320 grid
// centred on the middle. Each picture gets its own ids, so two on one page don't mix.
let pictures = 0;
export function spinnerSvg(arms = ARMS, className = '') {
  const id = `sp${++pictures}`;
  const angles = Array.from({ length: arms }, (_, i) => (360 / arms) * i);
  const lobe = (w, r) => angles.map((a) =>
    `<g transform="rotate(${a})"><rect x="${-w}" y="-98" width="${w * 2}" height="98"/><circle cy="-98" r="${r}"/></g>`).join('');
  const bearings = angles.map((a) => `<circle transform="rotate(${a})" cy="-98" r="26"/>`).join('');
  return `<svg class="${className}" viewBox="-160 -160 320 320" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style="stop-color:var(--accent-2)"/><stop offset="1" style="stop-color:var(--accent-1)"/></linearGradient>
      <radialGradient id="${id}s" cx="35%" cy="25%" r="75%">
        <stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}m" cx="35%" cy="30%">
        <stop offset="0" stop-color="#fafafa"/><stop offset=".6" stop-color="#a9a9a9"/><stop offset="1" stop-color="#5d5d5d"/></radialGradient>
    </defs>
    <g style="fill:var(--accent-edge)">${lobe(26, 45)}<circle r="55"/></g>
    <g fill="url(#${id}a)">${lobe(22, 41)}<circle r="51"/></g>
    <g fill="url(#${id}s)">${lobe(22, 41)}<circle r="51"/></g>
    <g fill="url(#${id}m)" stroke="#444" stroke-width="2">${bearings}<circle r="34"/></g>
    <circle r="16" fill="#d8d8d8" stroke="#777" stroke-width="2"/>
    <circle r="5" cx="-5" cy="-5" fill="#fff" opacity=".7"/>
  </svg>`;
}

function open({ body }) {
  body.innerHTML = `
    <div class="sp-tools">
      <span class="sp-count"><span class="sp-ctr"><small>Turns</small> <span class="sp-odo"></span></span></span>
      <span class="sp-speed" aria-live="off"><small>Speed</small> <b class="sp-rpm">0</b> <small>per min</small></span>
    </div>
    <div class="sp-stage" tabindex="0" role="group"
      aria-label="Spinner. Drag and let go to spin. Space or right arrow spins it, left arrow spins it the other way, Escape stops it.">
      <div class="sp-spinner">
        <div class="sp-blur"></div>
        <div class="sp-rotor">${spinnerSvg()}</div>
      </div>
    </div>
    <p class="sp-hint">Flick it to spin · press and hold to slow it down</p>`;
  const stage = body.querySelector('.sp-stage');
  const spinnerEl = body.querySelector('.sp-spinner');
  const rotor = body.querySelector('.sp-rotor');
  const blurEl = body.querySelector('.sp-blur');
  const rpm = body.querySelector('.sp-rpm');
  const odo = createOdometer(body.querySelector('.sp-odo'), 7);
  let total = loadTurns();
  odo.set(total);
  addResetButton(body.querySelector('.sp-count'), {
    host: body, name: 'Fidget spinner',
    onReset: () => { total = 0; unsaved = 0; saveTurns(0); odo.set(0); },
  });

  const spin = createSpin();
  const whir = createWhir();
  let unsaved = 0;
  const save = () => { if (unsaved) { saveTurns(total); unsaved = 0; } };

  function render() {
    const b = blurFor(turnsPerSecond(spin.speed));
    rotor.style.transform = `rotate(${spin.angle}rad)`;
    rotor.style.opacity = String(1 - 0.55 * b);
    blurEl.style.opacity = String(b);
  }

  // One step per screen refresh, only while it moves or a finger is on it.
  let raf = 0, last = 0, lastShown = 0;
  function frame(now) {
    if (finger) spin.drag(fingerSpeed(samples, performance.now()));
    const { turns, passes } = spin.step((now - last) / 1000);
    last = now;
    if (turns) { total += turns; unsaved += turns; odo.set(total); }
    const tps = turnsPerSecond(spin.speed);
    const feel = feelFor(tps);
    if (passes) {
      if (feel.click) playClick(0.8 + tps * 0.1 + Math.random() * 0.06, 0.45);
      if (feel.tick) buzz('tick');
    }
    whir.set(feel.whir, 0.8 + tps / 10);
    render();
    if (now - lastShown > 200) { rpm.textContent = String(perMinute(spin.speed)); lastShown = now; save(); }
    if (spin.moving) { raf = requestAnimationFrame(frame); return; }
    raf = 0;
    whir.set(0);
    rpm.textContent = '0';
    save();
  }
  function wake() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  // Touch and mouse: the finger's angle around the middle turns the spinner.
  let finger = null;   // the one finger (or mouse) in control
  let samples = [];    // recent finger angles, for measuring a flick
  let lastAngle = 0, turned = 0;
  function polar(e) {
    const r = spinnerEl.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    return { a: Math.atan2(y, x), near: Math.hypot(x, y) < r.width * 0.12 };
  }
  stage.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || finger !== null) return;
    e.preventDefault();
    try { stage.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    finger = e.pointerId;
    lastAngle = polar(e).a;
    turned = 0;
    samples = [{ t: performance.now(), a: 0 }];
    if (turnsPerSecond(spin.speed) > 0.5) buzz('tick'); // you feel it catch your finger
    spin.hold();
    wake();
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger) return;
    const p = polar(e);
    if (!p.near) turned += angleDiff(p.a, lastAngle); // right at the middle the angle jumps about
    lastAngle = p.a;
    const t = performance.now();
    samples.push({ t, a: turned });
    while (samples.length > 2 && t - samples[0].t > 200) samples.shift();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stage.addEventListener(type, (e) => {
      if (e.pointerId !== finger) return;
      finger = null;
      spin.letGo(type === 'pointerup' ? fingerSpeed(samples, performance.now()) : 0);
      samples = [];
      wake();
    });
  }

  // Keyboard: Space or right arrow spins it on (one turn a second more), left arrow the other way.
  stage.addEventListener('keydown', (e) => {
    const pushes = { ' ': 1, ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
    if (e.key in pushes) {
      e.preventDefault();
      spin.push(pushes[e.key] * Math.PI * 2);
      buzz('tap');
      wake();
    } else if (e.key === 'Escape') {
      spin.stop();
      buzz('thud');
      wake();
    }
  });

  // App hidden (phone locked, other app): go quiet and save. It carries on when you come back.
  const onHide = () => { if (document.hidden) { whir.stop(); save(); } };
  document.addEventListener('visibilitychange', onHide);

  render();
  return () => {
    cancelAnimationFrame(raf);
    raf = 0;
    whir.stop();
    save();
    document.removeEventListener('visibilitychange', onHide);
  };
}

registerModule({
  id: 'spinner',
  name: 'Fidget spinner',
  category: 'calm',
  preview: spinnerSvg(ARMS, 'pv-spinner'),
  ready: true,
  open,
  resetCount: () => saveTurns(0),
});
