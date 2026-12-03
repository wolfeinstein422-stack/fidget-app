import { registerModule } from '../../js/registry.js';
import { playClick, buzz, createWhir } from '../../js/feedback.js';
import { createOdometer } from '../../js/odometer.js';
import { addResetButton } from '../../js/reset-button.js';
import { SHAPES, SHAPE_NAMES, ARM_CHOICES, COLOURS, COLOUR_NAMES, FINISHES, FINISH_NAMES, colourVars, loadLook, saveLook, spinnerSvg }
  from './shapes.js';
import { createMotion } from './motion.js';
import { loadTurns, saveTurns, createSpin, fingerSpeed, angleDiff, turnsPerSecond, perMinute, feelFor, blurFor }
  from './spin.js';

// This module's own look.
if (typeof document !== 'undefined') {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./spinner.css', import.meta.url).href;
  document.head.append(link);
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
        <div class="sp-rotor"></div>
      </div>
      <button class="sp-shape-btn press" type="button" aria-expanded="false" aria-controls="sp-shape-panel">Style</button>
    </div>
    <div class="sp-panel" id="sp-shape-panel" role="dialog" aria-label="Spinner style" hidden>
      <h2>Shape</h2>
      <div class="sp-choices sp-shapes">${SHAPES.map((sh) => `<button type="button" class="press" data-shape="${sh}" aria-pressed="false">
        <span class="sp-pic"></span><span>${SHAPE_NAMES[sh]}</span></button>`).join('')}</div>
      <h2>Arms</h2>
      <div class="sp-choices sp-arms">${ARM_CHOICES.map((n) => `<button type="button" class="press" data-arms="${n}" aria-pressed="false"
        aria-label="${n} arms">${n}</button>`).join('')}</div>
      <h2>Colour</h2>
      <div class="sp-choices sp-colours">${Object.keys(COLOURS).map((c) => `<button type="button" class="sp-swatch press" data-colour="${c}"
        aria-pressed="false" aria-label="${COLOUR_NAMES[c]}" title="${COLOUR_NAMES[c]}" style="${colourVars(c)}">${c === 'match' ? 'App' : ''}</button>`).join('')}</div>
      <h2>Finish</h2>
      <div class="sp-choices sp-finishes">${FINISHES.map((f) => `<button type="button" class="press" data-finish="${f}" aria-pressed="false">
        <span class="sp-pic"></span><span>${FINISH_NAMES[f]}</span></button>`).join('')}</div>
      <h2>Motion</h2>
      <button type="button" class="sp-motion press" aria-pressed="false">
        <span class="sp-motion-dot" aria-hidden="true"></span><span class="sp-motion-text">Spin by moving the phone: Off</span></button>
      <p class="sp-motion-note" hidden></p>
      <button class="sp-done press" type="button">Done</button>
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

  // Shape and number of arms (F10), colour and finish (F11). Changing them swaps the picture without stopping the spin.
  let look = loadLook();
  const spin = createSpin(look.arms);
  const panel = body.querySelector('.sp-panel');
  const shapeBtn = body.querySelector('.sp-shape-btn');
  function showLook() {
    rotor.innerHTML = spinnerSvg(look);
    spin.setArms(look.arms);
    panel.querySelectorAll('[data-shape]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.shape === look.shape)));
    panel.querySelectorAll('[data-arms]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.arms) === look.arms)));
    panel.querySelectorAll('[data-colour]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.colour === look.colour)));
    panel.querySelectorAll('[data-finish]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.finish === look.finish)));
    // Small pictures in the panel show the spinner's own colour and finish
    panel.querySelectorAll('[data-shape] .sp-pic').forEach((el) => {
      el.innerHTML = spinnerSvg({ ...look, shape: el.parentElement.dataset.shape, arms: 3 }, 'sp-pick'); });
    panel.querySelectorAll('[data-finish] .sp-pic').forEach((el) => {
      el.innerHTML = spinnerSvg({ ...look, shape: 'disc', arms: 3, finish: el.parentElement.dataset.finish }, 'sp-pick'); });
    spinnerEl.setAttribute('style', colourVars(look.colour)); // the speed blur takes the spinner's colour
    stage.dataset.shape = look.shape;
    stage.dataset.arms = String(look.arms);
    stage.dataset.colour = look.colour;
    stage.dataset.finish = look.finish;
    stage.dataset.motion = String(look.motion);
    const mBtn = panel.querySelector('.sp-motion');
    mBtn.setAttribute('aria-pressed', String(look.motion));
    mBtn.querySelector('.sp-motion-text').textContent = `Spin by moving the phone: ${look.motion ? 'On' : 'Off'}`;
    setMotion(look.motion);
  }
  function setPanel(open) {
    panel.hidden = !open;
    shapeBtn.setAttribute('aria-expanded', String(open));
    if (open) panel.querySelector('[aria-pressed="true"]')?.focus();
  }
  shapeBtn.addEventListener('click', () => { buzz('tap'); setPanel(panel.hidden); });
  body.querySelector('.sp-done').addEventListener('click', () => { buzz('tick'); setPanel(false); shapeBtn.focus(); });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); setPanel(false); shapeBtn.focus(); } });
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); // (the small pictures inside carry data too, so look for the button)
    if (!b || !panel.contains(b) || b.classList.contains('sp-done')) return;
    if (b.classList.contains('sp-motion')) { switchMotion(); return; }
    const d = b.dataset;
    look = saveLook({ ...look, ...(d.shape && { shape: d.shape }), ...(d.arms && { arms: Number(d.arms) }),
      ...(d.colour && { colour: d.colour }), ...(d.finish && { finish: d.finish }) });
    showLook();
    playClick(1.05);
    buzz('tick');
  });
  // F13: spin by moving the phone. Listens only while Motion is on and this screen is open.
  const motion = createMotion(spin);
  const note = panel.querySelector('.sp-motion-note');
  let listening = false;
  let heard = false, quietTimer = 0;
  const onMove = (e) => {
    heard = true;
    if (document.hidden) return;
    if (motion.move(e.rotationRate, e.acceleration ?? null, performance.now())) wake();
  };
  const onTilt = (e) => {
    if (document.hidden || e.gamma == null) return;
    if (motion.tilt(e.gamma)) wake();
  };
  function setMotion(on) {
    if (on === listening) return;
    listening = on;
    if (on) { addEventListener('devicemotion', onMove); addEventListener('deviceorientation', onTilt); }
    else { removeEventListener('devicemotion', onMove); removeEventListener('deviceorientation', onTilt); motion.stop(); }
  }
  async function switchMotion() {
    const on = !look.motion;
    note.hidden = true;
    if (on) {
      // Some phones ask first (iPhones, newer Chrome).
      try {
        for (const E of [globalThis.DeviceMotionEvent, globalThis.DeviceOrientationEvent]) {
          // Only a clear "denied" stops it: some browsers answer "prompt" and still send readings.
          if (E && typeof E.requestPermission === 'function' && (await E.requestPermission()) === 'denied') throw new Error('refused');
        }
      } catch {
        note.textContent = "This phone didn't allow motion, so it stays off.";
        note.hidden = false;
        buzz('nudge');
        return;
      }
      if (!globalThis.DeviceMotionEvent && !globalThis.DeviceOrientationEvent) {
        note.textContent = "This device can't tell the app how it moves (computers usually can't).";
        note.hidden = false;
      }
    }
    look = saveLook({ ...look, motion: on });
    showLook();
    playClick(on ? 1.1 : 0.8);
    buzz('tap');
    if (on) {
      heard = false;
      clearTimeout(quietTimer);
      quietTimer = setTimeout(() => {
        if (look.motion && !heard && !document.hidden) {
          note.textContent = 'No movement readings yet. If moving the phone does nothing, check Chrome → Site settings → Motion sensors.';
          note.hidden = false;
        }
      }, 3000);
    }
  }
  showLook();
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
    const feel = feelFor(tps, look.arms);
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
    if (e.button > 0 || finger !== null || e.target.closest('button')) return;
    e.preventDefault();
    if (!panel.hidden) setPanel(false); // touching the spinner puts the panel away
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
    if (e.target !== stage) return; // keys on the Style button are for the button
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
  const onHide = () => { if (document.hidden) { whir.stop(); save(); motion.stop(); } };
  document.addEventListener('visibilitychange', onHide);

  render();
  return () => {
    cancelAnimationFrame(raf);
    raf = 0;
    whir.stop();
    save();
    document.removeEventListener('visibilitychange', onHide);
    setMotion(false);
    clearTimeout(quietTimer);
  };
}

registerModule({
  id: 'spinner',
  name: 'Fidget spinner',
  category: 'calm',
  preview: spinnerSvg(undefined, 'pv-spinner'),
  ready: true,
  open,
  resetCount: () => saveTurns(0),
});
